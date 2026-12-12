import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { Miniflare } from "miniflare";

// IRON ROOM FINAL 1.0.0 functional acceptance (API level, local Miniflare + D1
// built from database/schema.sql like tools/coach.test.mjs).
// Accounts: coaches X/Y, athletes A/B/E (adults), minor M (birth_year 2016 via D1).
const root = new URL("../", import.meta.url);
const base = "https://iron-force-recovery.invalid";
const mail = [];
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30",
  modules: true,
  scriptPath: fileURLToPath(new URL("server/worker.mjs", root)),
  d1Databases: ["DB"],
  bindings: {
    IRON_REQUIRE_VERIFIED_EMAIL: "1",
    IRON_AGE_POLICY: "1",
    IRON_PUBLIC_ORIGIN: base,
  },
  serviceBindings: {
    IRON_MAIL: async (request) => {
      if (new URL(request.url).pathname === "/ready") return new Response(null, { status: 204 });
      mail.push(await request.json());
      return new Response(null, { status: 204 });
    },
  },
});

async function api(path, expected, { data, cookie, method } = {}) {
  const headers = {};
  const verb = method ?? (data ? "POST" : "GET");
  if (data) headers["Content-Type"] = "application/json";
  if (!["GET", "HEAD"].includes(verb)) headers.Origin = base;
  if (cookie) headers.Cookie = cookie;
  const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
    method: verb, headers, body: data ? JSON.stringify(data) : undefined,
  });
  const value = await result.json();
  assert.equal(result.status, expected, path + ": " + (value.error || value.status || result.status));
  return { value, cookie: result.headers.get("Set-Cookie")?.split(";")[0] };
}
async function apiStatus(path, { data, cookie, method } = {}) {
  const headers = {};
  const verb = method ?? (data ? "POST" : "GET");
  if (data) headers["Content-Type"] = "application/json";
  if (!["GET", "HEAD"].includes(verb)) headers.Origin = base;
  if (cookie) headers.Cookie = cookie;
  const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
    method: verb, headers, body: data ? JSON.stringify(data) : undefined,
  });
  return { status: result.status, value: await result.json() };
}
async function mailToken(email) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const message = mail.findLast((m) => m.to[0] === email && m.text.includes("#account-verify="));
    const link = message?.text.match(/https:\/\/[^\s]+#account-verify=[a-f0-9]{64}/)?.[0];
    if (link) return new URL(link).hash.split("=")[1];
    await delay(25);
  }
  assert.fail("Local transport did not receive verify mail for " + email);
}
const today = new Date().toISOString().slice(0, 10);
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const inTwoDays = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
const workoutItem = (title, plannedMinutes = 60) => ({
  title, goal: "Strength", plannedMinutes, circuit: false,
  warmup: [{ exercise: "march", sets: 1, reps: 10 }],
  main: [
    { exercise: "squat", sets: 3, reps: 8, weightKg: 20, restSec: 90, intensity: "medium", alternative: "wall-sit" },
    { exercise: "row", sets: 3, reps: 10, restSec: 60 },
  ],
  cooldown: [{ exercise: "bird-dog", sets: 1, reps: 6 }],
  notes: "Braces on",
});

try {
  const python = process.platform === "win32" ? "python" : "python3";
  const statements = JSON.parse(execFileSync(python, ["-c", `
from pathlib import Path
import sqlite3, json, sys
sql = ''
statements = []
for path in sys.argv[1:]:
    for line in Path(path).read_text().splitlines(keepends=True):
        sql += line
        if sqlite3.complete_statement(sql):
            statements.append(sql.strip())
            sql = ''
print(json.dumps(statements))
`, fileURLToPath(new URL("database/schema.sql", root))], { encoding: "utf8" }));
  const db = await runtime.getD1Database("DB");
  await db.batch(statements.map((sql) => db.prepare(sql)));

  const password = randomUUID();
  async function makeAccount(email, name, role, birthDate = "1994-05-01") {
    const input = { email, name, role, password, birthDate };
    await api("register", 201, { data: input });
    await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(email) } });
    const login = await api("login", 200, { data: input });
    return { ...input, id: login.value.account.id, cookie: login.cookie };
  }
  const X = await makeAccount("room-x@recovery.invalid", "Coach X", "coach");
  const Y = await makeAccount("room-y@recovery.invalid", "Coach Y", "coach");
  const A = await makeAccount("room-a@recovery.invalid", "Athlete A", "athlete");
  const B = await makeAccount("room-b@recovery.invalid", "Athlete B", "athlete");
  const E = await makeAccount("room-e@recovery.invalid", "Athlete E", "athlete");
  const M = await makeAccount("room-m@recovery.invalid", "Minor M", "athlete");
  for (const [acc, year] of [[X, 1985], [Y, 1988], [A, 1994], [B, 1994], [E, 1994], [M, 2016]]) {
    await db.prepare("INSERT INTO ai_profiles (user_id,goal,level,inventory,birth_year,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET birth_year=excluded.birth_year")
      .bind(acc.id, "fitness", "beginner", JSON.stringify(["none"]), year, Date.now()).run();
  }
  console.log("accounts: coaches X,Y; athletes A,B,E; minor M");

  const RC = "room-center";

  // 1. Auth + role gates on the room-center surface
  await api(`${RC}/rooms`, 401, {});
  await api(`${RC}/rooms`, 403, { cookie: A.cookie, data: { title: "Athlete Club" } });
  await api(`${RC}/discover`, 200, { cookie: M.cookie });
  const minorDiscover = (await api(`${RC}/discover`, 200, { cookie: M.cookie })).value;
  assert.deepEqual(minorDiscover.rooms, [], "minor must not browse discoverable rooms");
  console.log("1 auth + role gates passed");

  // 2. Create private room: slug rules, legacy invite, presentation token
  await api(`${RC}/rooms`, 400, { cookie: X.cookie, data: { title: "Bad slug", slug: "AB" } });
  const created = (await api(`${RC}/rooms`, 201, {
    cookie: X.cookie,
    data: {
      title: "Iron Club Main", description: "Strength club", direction: "strength", level: "beginner",
      rules: "Be kind", welcomeMessage: "Welcome!", contacts: "club@iron.invalid",
      slug: "iron-club-main", accessMode: "private", accent: "orange",
    },
  })).value;
  const room = created.room;
  assert.ok(room.id && created.legacyInvite, "legacy invite returned once at creation");
  assert.equal(room.slug, "iron-club-main");
  assert.equal(room.accessMode, "private");
  await api(`${RC}/rooms`, 409, { cookie: X.cookie, data: { title: "Clone", slug: "iron-club-main" } });
  const pubToken = (await api(`${RC}/public/token/${created.legacyInvite}`, 200, {})).value;
  assert.equal(pubToken.room.title, "Iron Club Main");
  assert.equal(pubToken.room.slug, "iron-club-main");
  assert.equal(pubToken.room.legacyInvite, undefined, "public presentation must not leak invite");
  await api(`${RC}/public/token/${"0".repeat(32)}`, 404, {});
  await api(`${RC}/public/slug/iron-club-main`, 404, {}, "private room is not public by slug");
  const detailX = (await api(`${RC}/rooms/${room.id}`, 200, { cookie: X.cookie })).value;
  assert.equal(detailX.room.myRole, "owner");
  assert.equal(detailX.legacyInvite, created.legacyInvite);
  console.log("2 create + slug + public token passed");

  // 3. Legacy join + center join into private room; outsider isolation
  const joinA = (await api(`${RC}/join`, 200, { cookie: A.cookie, data: { code: created.legacyInvite } })).value;
  assert.equal(joinA.status, "member");
  await api("rooms/join", 200, { cookie: B.cookie, data: { invite: created.legacyInvite } });
  await api(`${RC}/rooms/${room.id}`, 404, { cookie: Y.cookie });
  await api(`${RC}/rooms/${room.id}`, 404, { cookie: E.cookie });
  await api(`${RC}/rooms/${room.id}/feed`, 404, { cookie: Y.cookie });
  const roomsA = (await api(`${RC}/rooms`, 200, { cookie: A.cookie })).value.rooms;
  assert.ok(roomsA.some((r) => r.id === room.id && r.slug === "iron-club-main"));
  console.log("3 private join (center + legacy) + isolation passed");

  // 4. Hashed invite links: unlimited, one-time, expired, revoked
  const linkAll = (await api(`${RC}/rooms/${room.id}/invites`, 201, { cookie: X.cookie, data: { label: "Open invite" } })).value;
  assert.ok(/^[a-f0-9]{32}$/.test(linkAll.code) && linkAll.code !== created.legacyInvite);
  const joinE = (await api(`${RC}/join`, 200, { cookie: E.cookie, data: { code: linkAll.code } })).value;
  assert.equal(joinE.status, "member");
  const linkOnce = (await api(`${RC}/rooms/${room.id}/invites`, 201, { cookie: X.cookie, data: { label: "Once", oneTime: true } })).value;
  assert.equal(linkOnce.invite.maxUses, 1);
  await api(`${RC}/join`, 200, { cookie: M.cookie, data: { code: linkOnce.code } });
  const exhausted = await apiStatus(`${RC}/join`, { cookie: M.cookie, data: { code: linkOnce.code } });
  assert.equal(exhausted.status, 404, "exhausted one-time invite must be 404");
  const linkExpired = (await api(`${RC}/rooms/${room.id}/invites`, 201, { cookie: X.cookie, data: { label: "Expired", expiresInDays: 0 } })).value;
  const expiredJoin = await apiStatus(`${RC}/join`, { cookie: A.cookie, data: { code: linkExpired.code } });
  assert.equal(expiredJoin.status, 410, "expired invite must be 410");
  assert.equal(expiredJoin.value.error, "expired");
  const linkRevoke = (await api(`${RC}/rooms/${room.id}/invites`, 201, { cookie: X.cookie, data: { label: "Revoke me" } })).value;
  await api(`${RC}/invites/${linkRevoke.invite.id}/revoke`, 200, { cookie: X.cookie, data: {} });
  const revokedJoin = await apiStatus(`${RC}/join`, { cookie: M.cookie, data: { code: linkRevoke.code } });
  assert.equal(revokedJoin.status, 404, "revoked invite must be 404");
  await api(`${RC}/rooms/${room.id}/invites`, 403, { cookie: A.cookie });
  const invitesList = (await api(`${RC}/rooms/${room.id}/invites`, 200, { cookie: X.cookie })).value;
  assert.ok(invitesList.invites.some((i) => i.id === linkAll.invite.id && i.usedCount >= 1));
  assert.ok(!JSON.stringify(invitesList).includes(linkAll.code), "stored invite list must never contain plaintext codes");
  console.log("4 hashed invite lifecycle passed");

  // 5. Approval room: request via invite, reject, re-request, accept; legacy bypass blocked
  const approvalRoom = (await api(`${RC}/rooms`, 201, {
    cookie: X.cookie,
    data: { title: "Approval Club", slug: "approval-club", accessMode: "approval", rules: "Rules" },
  })).value;
  const apprLink = (await api(`${RC}/rooms/${approvalRoom.room.id}/invites`, 201, { cookie: X.cookie, data: { label: "Approval link" } })).value;
  const legacyBypass = await apiStatus("rooms/join", { cookie: B.cookie, data: { invite: approvalRoom.legacyInvite } });
  assert.equal(legacyBypass.status, 404, "legacy join must not bypass approval mode");
  const pending1 = (await api(`${RC}/join`, 200, { cookie: B.cookie, data: { code: apprLink.code } })).value;
  assert.equal(pending1.status, "pending");
  await api(`${RC}/rooms/${approvalRoom.room.id}`, 404, { cookie: B.cookie });
  const requests = (await api(`${RC}/rooms/${approvalRoom.room.id}/requests?status=pending`, 200, { cookie: X.cookie })).value.requests;
  assert.equal(requests.length, 1);
  await api(`${RC}/rooms/${approvalRoom.room.id}/requests/${pending1.requestId}/decide`, 200, { cookie: X.cookie, data: { accept: false } });
  const pending2 = (await api(`${RC}/join`, 200, { cookie: B.cookie, data: { code: apprLink.code } })).value;
  assert.equal(pending2.status, "pending");
  assert.notEqual(pending2.requestId, pending1.requestId);
  const foreignDecide = await apiStatus(`${RC}/rooms/${approvalRoom.room.id}/requests/${pending2.requestId}/decide`, { cookie: A.cookie, data: { accept: true } });
  assert.equal(foreignDecide.status, 404, "non-member cannot decide join requests");
  const accepted = (await api(`${RC}/rooms/${approvalRoom.room.id}/requests/${pending2.requestId}/decide`, 200, { cookie: X.cookie, data: { accept: true } })).value;
  assert.equal(accepted.status, "approved");
  await api(`${RC}/rooms/${approvalRoom.room.id}`, 200, { cookie: B.cookie });
  console.log("5 approval flow passed");

  // 6. Discoverable room: public slug, adult request, minor denied
  const discRoom = (await api(`${RC}/rooms`, 201, {
    cookie: X.cookie,
    data: { title: "Open Strength Club", slug: "open-strength-club", accessMode: "discoverable", description: "Public presentation", rules: "Train safe" },
  })).value;
  const pubSlug = (await api(`${RC}/public/slug/open-strength-club`, 200, {})).value;
  assert.equal(pubSlug.room.title, "Open Strength Club");
  const discovered = (await api(`${RC}/discover?q=strength`, 200, { cookie: A.cookie })).value.rooms;
  assert.ok(discovered.some((r) => r.slug === "open-strength-club"), "adult sees discoverable room in search");
  assert.ok(!discovered.some((r) => r.slug === "iron-club-main"), "private room never discoverable");
  const minorRequest = await apiStatus(`${RC}/rooms/${discRoom.room.id}/request`, { cookie: M.cookie, data: { note: "hi" } });
  assert.equal(minorRequest.status, 403, "minor cannot request discoverable room");
  assert.equal(minorRequest.value.error, "minor");
  const discReq = (await api(`${RC}/rooms/${discRoom.room.id}/request`, 200, { cookie: A.cookie, data: { note: "I want in" } })).value;
  assert.equal(discReq.status, "pending");
  await api(`${RC}/rooms/${discRoom.room.id}/requests/${discReq.requestId}/decide`, 200, { cookie: X.cookie, data: { accept: true } });
  await api(`${RC}/rooms/${discRoom.room.id}`, 200, { cookie: A.cookie });
  console.log("6 discoverable room + minor gate passed");

  // 7. Member privacy: consent-gated training/body for owner; assistant sees less; athlete sees names only
  await api("coach/consents", 200, { cookie: A.cookie, data: { coachId: X.id, categories: ["training", "body"] } });
  await api("workouts", 201, { cookie: A.cookie, data: { title: "Room consent workout", minutes: 40, date: today } });
  await db.prepare("INSERT INTO athlete_measurements (id,user_id,day,weight_g,waist_mm,photo_data,created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(randomUUID(), A.id, today, 81000, 910, "data:image/jpeg;base64,SECRET_ROOM_PHOTO", Date.now()).run();
  const membersX = (await api(`${RC}/rooms/${room.id}/members`, 200, { cookie: X.cookie })).value.members;
  const memberA = membersX.find((m) => m.id === A.id);
  assert.ok(memberA.training30 && memberA.training30.sessions >= 1, "owner sees training30 after consent");
  assert.ok(memberA.bodyLatest && memberA.bodyLatest.weightG === 81000, "owner sees bodyLatest after consent");
  assert.ok(!JSON.stringify(membersX).includes("SECRET_ROOM_PHOTO"), "measurement photo must never leak");
  const memberB = membersX.find((m) => m.id === B.id);
  assert.equal(memberB.training30, undefined, "no consent -> no training30 for B");
  const membersB = (await api(`${RC}/rooms/${room.id}/members`, 200, { cookie: B.cookie })).value.members;
  const seenByB = membersB.find((m) => m.id === A.id);
  assert.equal(seenByB.training30, undefined, "athlete must not see another athlete training data");
  assert.equal(seenByB.accountRole, undefined);
  console.log("7 member privacy + consent gating passed");

  // 8. Roles: assistant powers inside room only; role change owner-only; owner untouchable
  await api(`${RC}/rooms/${room.id}/members/${B.id}/role`, 200, { cookie: X.cookie, data: { role: "assistant" } });
  await api(`${RC}/rooms/${room.id}/members/${A.id}/role`, 403, { cookie: B.cookie, data: { role: "coach" } });
  await api(`${RC}/rooms/${room.id}/members/${X.id}/block`, 403, { cookie: B.cookie, data: { reason: "nope" } });
  await api(`${RC}/rooms/${room.id}/members/${X.id}/remove`, 403, { cookie: X.cookie, data: {} });
  const membersAsst = (await api(`${RC}/rooms/${room.id}/members`, 200, { cookie: B.cookie })).value.members;
  const seenByAsst = membersAsst.find((m) => m.id === A.id);
  assert.equal(seenByAsst.training30, undefined, "assistant must not see consent-gated data of others");
  await api(`${RC}/rooms/${room.id}/members/${B.id}/role`, 200, { cookie: X.cookie, data: { role: "athlete" } });
  console.log("8 room roles passed");

  // 9. Feed: announce pinning, post, comment, reaction, edit, hide, social isolation
  await api(`${RC}/rooms/${room.id}/feed`, 403, { cookie: A.cookie, data: { body: "Fake announce", announce: true } });
  const announce = (await api(`${RC}/rooms/${room.id}/feed`, 201, { cookie: X.cookie, data: { body: "Club announcement SECRET_ROOM_POST", announce: true } })).value;
  const postA = (await api(`${RC}/rooms/${room.id}/feed`, 201, { cookie: A.cookie, data: { body: "A first post" } })).value;
  const feed1 = (await api(`${RC}/rooms/${room.id}/feed`, 200, { cookie: B.cookie })).value.posts;
  assert.equal(feed1[0].id, announce.postId, "pinned announcement sorts first");
  assert.equal(feed1[0].pinned, 1);
  await api(`community/posts/${postA.postId}/reaction`, 200, { cookie: B.cookie, method: "PUT" });
  await api(`community/posts/${postA.postId}/comments`, 201, { cookie: B.cookie, data: { body: "Nice work" } });
  const comments = (await api(`community/posts/${postA.postId}/comments`, 200, { cookie: A.cookie })).value.comments;
  assert.equal(comments.length, 1);
  const feed2 = (await api(`${RC}/rooms/${room.id}/feed`, 200, { cookie: A.cookie })).value.posts;
  const seenPost = feed2.find((p) => p.id === postA.postId);
  assert.equal(seenPost.reactions, 1);
  assert.equal(seenPost.comments, 1);
  await api(`${RC}/rooms/${room.id}/feed/${postA.postId}`, 403, { cookie: B.cookie, method: "PUT", data: { body: "Tampered" } });
  await api(`${RC}/rooms/${room.id}/feed/${postA.postId}`, 200, { cookie: A.cookie, method: "PUT", data: { body: "A edited post" } });
  await api(`${RC}/rooms/${room.id}/feed/${postA.postId}/pin`, 200, { cookie: X.cookie, data: { pinned: false } });
  await api(`${RC}/rooms/${room.id}/feed/${postA.postId}/comments/${comments[0].id}`, 200, { cookie: X.cookie, method: "DELETE" });
  const globalFeed = (await api("social/feed?mode=global", 200, { cookie: A.cookie })).value;
  assert.ok(!JSON.stringify(globalFeed).includes("SECRET_ROOM_POST"), "private room feed must not enter SOCIAL global feed");
  const postHide = (await api(`${RC}/rooms/${room.id}/feed`, 201, { cookie: A.cookie, data: { body: "Hide me please" } })).value;
  await api(`${RC}/rooms/${room.id}/feed/${postHide.postId}`, 200, { cookie: X.cookie, method: "DELETE" });
  const feed3 = (await api(`${RC}/rooms/${room.id}/feed`, 200, { cookie: B.cookie })).value.posts;
  assert.ok(!feed3.some((p) => p.id === postHide.postId), "moderator-hidden post disappears");
  const legacyFeed404 = await apiStatus(`community/rooms/${room.id}/posts`, { cookie: Y.cookie });
  assert.equal(legacyFeed404.status, 404, "outsider cannot read legacy room feed");
  console.log("9 feed + reactions + moderation + social isolation passed");

  // 10. Materials library incl. program ownership, archive/restore
  const program = (await api("coach/programs", 201, {
    cookie: X.cookie,
    data: { title: "Room Program Base", kind: "days30", durationDays: 30, goal: "Strength base", items: [workoutItem("Day 1 strength", 60)] },
  })).value;
  const foreignProgram = (await api("coach/programs", 201, {
    cookie: Y.cookie,
    data: { title: "Foreign Program", kind: "days30", durationDays: 30, goal: "Other coach", items: [workoutItem("Other day", 30)] },
  })).value;
  await api(`${RC}/rooms/${room.id}/materials`, 400, { cookie: X.cookie, data: { kind: "program", title: "Foreign link", programId: foreignProgram.programId } });
  await api(`${RC}/rooms/${room.id}/materials`, 400, { cookie: X.cookie, data: { kind: "link", title: "Bad link", url: "javascript:alert(1)" } });
  await api(`${RC}/rooms/${room.id}/materials`, 403, { cookie: A.cookie, data: { kind: "guide", title: "Athlete material" } });
  const mat = (await api(`${RC}/rooms/${room.id}/materials`, 201, {
    cookie: X.cookie,
    data: { kind: "program", title: "Base month plan", body: "Follow the program", category: "plans", programId: program.programId, pinned: true },
  })).value;
  const matGuide = (await api(`${RC}/rooms/${room.id}/materials`, 201, {
    cookie: X.cookie,
    data: { kind: "guide", title: "Squat guide", body: "Knees out", category: "technique", exerciseId: "squat" },
  })).value;
  const matsA = (await api(`${RC}/rooms/${room.id}/materials?q=squat`, 200, { cookie: A.cookie })).value.materials;
  assert.ok(matsA.some((m) => m.id === matGuide.materialId));
  const matsPinned = (await api(`${RC}/rooms/${room.id}/materials`, 200, { cookie: A.cookie })).value.materials;
  assert.equal(matsPinned[0].id, mat.materialId, "pinned material first");
  await api(`${RC}/rooms/${room.id}/materials/${matGuide.materialId}`, 200, { cookie: X.cookie, method: "PUT", data: { title: "Squat guide v2" } });
  await api(`${RC}/rooms/${room.id}/materials/${matGuide.materialId}/archive`, 200, { cookie: X.cookie, data: { archived: true } });
  const matsAfterArchive = (await api(`${RC}/rooms/${room.id}/materials`, 200, { cookie: A.cookie })).value.materials;
  assert.ok(!matsAfterArchive.some((m) => m.id === matGuide.materialId), "archived material hidden for athlete");
  await api(`${RC}/rooms/${room.id}/materials/${matGuide.materialId}/archive`, 200, { cookie: X.cookie, data: { archived: false } });
  console.log("10 materials library passed");

  // 11. Room-linked assignment completion + achievements; sessions + calendar + arena/eco room events
  const groupAssignment = (await api("coach/assignments", 201, {
    cookie: X.cookie,
    data: { roomId: room.id, title: "Room group session", scheduledOn: today, items: [workoutItem("Room strength", 120)] },
  })).value;
  const partial = (await api(`coach/assignments/${groupAssignment.assignmentId}/complete`, 200, {
    cookie: B.cookie, data: { minutes: 25, difficulty: 5 },
  })).value;
  assert.equal(partial.status, "partial");
  const achievements = (await api(`${RC}/rooms/${room.id}/achievements`, 200, { cookie: A.cookie })).value;
  assert.equal(achievements.totals.completedAssignments, 1);
  assert.equal(achievements.mine.completedAssignments, 0);
  const session = (await api(`${RC}/rooms/${room.id}/sessions`, 201, {
    cookie: X.cookie,
    data: { title: "Morning training", startsAt: Date.now() + 3600e3, durationMinutes: 60 },
  })).value;
  await api(`${RC}/rooms/${room.id}/sessions`, 403, { cookie: A.cookie, data: { title: "Nope", startsAt: Date.now() + 3600e3, durationMinutes: 60 } });
  const arenaEvent = (await api("arena/events", 201, {
    cookie: X.cookie,
    data: {
      title: "Room Marathon", description: "Closed room marathon", rules: "Fair play", discipline: "strength", format: "marathon",
      difficulty: "all", unit: "minutes", winnerCriteria: "high", startsOn: today, endsOn: tomorrow, regOpensOn: null, regClosesOn: null,
      maxParticipants: null, targetValue: null, teamMode: false, roomId: room.id, invitedUserId: null,
    },
  })).value;
  assert.ok(arenaEvent.eventId);
  const ecoEvent = (await api("eco/events", 201, {
    cookie: X.cookie,
    data: { title: "Room Cleanup", description: "Closed eco action", rules: "Safe", kind: "cleanup", placeText: "Park", remoteFormat: false, eventDay: today, maxParticipants: 10, teamId: null, roomId: room.id },
  })).value;
  assert.ok(ecoEvent.eventId);
  const calX = (await api(`${RC}/rooms/${room.id}/calendar?from=${today}&to=${tomorrow}`, 200, { cookie: X.cookie })).value.items;
  assert.ok(calX.sessions.some((s) => s.id === session.sessionId), "coach calendar includes room session");
  assert.ok(calX.assignments.some((a) => a.id === groupAssignment.assignmentId), "coach calendar includes room assignment");
  assert.ok(calX.arena.some((e) => e.id === arenaEvent.eventId), "coach calendar includes room arena event");
  assert.ok(calX.eco.some((e) => e.id === ecoEvent.eventId), "coach calendar includes room eco event");
  const calA = (await api(`${RC}/rooms/${room.id}/calendar?from=${today}&to=${tomorrow}`, 200, { cookie: A.cookie })).value.items;
  assert.ok(calA.sessions.some((s) => s.id === session.sessionId), "athlete sees session");
  await api(`${RC}/rooms/${room.id}/sessions/${session.sessionId}/cancel`, 200, { cookie: X.cookie, data: {} });
  const calAfterCancel = (await api(`${RC}/rooms/${room.id}/calendar?from=${today}&to=${tomorrow}`, 200, { cookie: A.cookie })).value.items;
  assert.ok(!calAfterCancel.sessions.some((s) => s.id === session.sessionId), "athlete does not see cancelled session");
  const calCoachAfterCancel = (await api(`${RC}/rooms/${room.id}/calendar?from=${today}&to=${tomorrow}`, 200, { cookie: X.cookie })).value.items;
  assert.ok(calCoachAfterCancel.sessions.some((s) => s.id === session.sessionId && s.cancelledAt !== null), "coach still sees cancelled session marked");
  await api(`${RC}/rooms/${room.id}/calendar?from=${inTwoDays}&to=${today}`, 400, { cookie: X.cookie });
  console.log("11 assignments + achievements + sessions + calendar passed");

  // 12. Block/unblock, leave, archive gate, audit owner-only, outsider isolation, rate limit
  await api(`${RC}/rooms/${room.id}/members/${E.id}/block`, 200, { cookie: X.cookie, data: { reason: "Spam" } });
  const blockedJoin = await apiStatus(`${RC}/join`, { cookie: E.cookie, data: { code: linkAll.code } });
  assert.equal(blockedJoin.status, 403, "blocked user cannot rejoin via center invite");
  const blockedLegacy = await apiStatus("rooms/join", { cookie: E.cookie, data: { invite: created.legacyInvite } });
  assert.equal(blockedLegacy.status, 404, "blocked user cannot rejoin via legacy invite");
  await api(`${RC}/rooms/${room.id}/members/${E.id}/unblock`, 200, { cookie: X.cookie, data: {} });
  await api(`${RC}/rooms/${room.id}/members/${M.id}/remove`, 200, { cookie: X.cookie, data: {} });
  const removedDetail = await apiStatus(`${RC}/rooms/${room.id}`, { cookie: M.cookie });
  assert.equal(removedDetail.status, 404, "removed member loses room access immediately");
  const journalAfterRemove = (await api("workouts", 200, { cookie: M.cookie })).value;
  assert.ok(Array.isArray(journalAfterRemove.workouts ?? journalAfterRemove.items ?? []), "own journal stays readable after removal");
  await api(`${RC}/rooms/${room.id}/leave`, 200, { cookie: B.cookie, data: {} });
  await api(`${RC}/rooms/${room.id}`, 404, { cookie: B.cookie });
  const auditY = await apiStatus(`${RC}/rooms/${room.id}/audit`, { cookie: Y.cookie });
  assert.equal(auditY.status, 404);
  const auditA = await apiStatus(`${RC}/rooms/${room.id}/audit`, { cookie: A.cookie });
  assert.equal(auditA.status, 403, "audit is owner-only");
  const audit = (await api(`${RC}/rooms/${room.id}/audit`, 200, { cookie: X.cookie })).value.audit;
  assert.ok(audit.some((a) => a.action === "room_created") && audit.some((a) => a.action === "member_blocked"));
  await api(`${RC}/rooms/${room.id}/archive`, 200, { cookie: X.cookie, data: { archived: true } });
  await api(`${RC}/rooms/${room.id}/feed`, 403, { cookie: A.cookie, data: { body: "While archived" } });
  await api(`${RC}/rooms/${room.id}/materials`, 403, { cookie: X.cookie, data: { kind: "tip", title: "Archived tip" } });
  await api(`${RC}/rooms/${room.id}/archive`, 200, { cookie: X.cookie, data: { archived: false } });
  await api(`${RC}/rooms/${room.id}/feed`, 201, { cookie: A.cookie, data: { body: "Back online post" } });
  // Rate limit: 20 center joins per minute bucket; 21st+ must be 429.
  const statuses = [];
  for (let i = 0; i < 22; i++) {
    const r = await apiStatus(`${RC}/join`, { cookie: Y.cookie, data: { code: "f".repeat(32) } });
    statuses.push(r.status);
  }
  assert.ok(statuses.slice(0, 20).every((s) => s === 404), "first 20 join attempts pass validation: " + statuses.join(","));
  assert.equal(statuses[20], 429, "21st join attempt hits rate limit");
  console.log("12 block/leave/archive/audit/rate-limit passed");

  console.log("IRON ROOM API acceptance passed: auth gates, create/slug, private+legacy join, blurred invite lifecycle, approval flow, discoverable+minor gate, consent privacy, roles, feed+social isolation, materials, assignments+achievements, calendar, block/leave/archive/audit, rate limiting.");
} finally {
  await runtime.dispose();
}
