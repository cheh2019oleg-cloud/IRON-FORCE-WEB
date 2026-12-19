import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { Miniflare } from "miniflare";

// IRON ECO 1.0.0 functional acceptance (API level, local Miniflare + D1
// built from database/schema.sql like tools/arena.test.mjs).
// Accounts: athlete A, athlete B, coach C (organizer), athlete D (fixtures).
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
async function mailToken(email) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const message = mail.findLast((m) => m.to[0] === email && m.text.includes("#account-verify="));
    const link = message?.text.match(/https:\/\/[^\s]+#account-verify=[a-f0-9]{64}/)?.[0];
    if (link) return new URL(link).hash.split("=")[1];
    await delay(25);
  }
  assert.fail("Local transport did not receive verify mail for " + email);
}
const JPEG_1PX = "data:image/jpeg;base64," + Buffer.alloc(3000, 7).toString("base64");
const today = new Date().toISOString().slice(0, 10);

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
  async function makeAccount(email, name, role) {
    const input = { email, name, role, password, birthDate: "1994-05-01" };
    await api("register", 201, { data: input });
    await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(email) } });
    const login = await api("login", 200, { data: input });
    return { ...input, id: login.value.account.id, cookie: login.cookie };
  }
  const A = await makeAccount("eco-a@recovery.invalid", "Eco Athlete A", "athlete");
  const B = await makeAccount("eco-b@recovery.invalid", "Eco Athlete B", "athlete");
  const C = await makeAccount("eco-c@recovery.invalid", "Eco Coach C", "coach");
  const D = await makeAccount("eco-d@recovery.invalid", "Eco Athlete D", "athlete");
  console.log("accounts: A,B,D athletes, C coach organizer");

  const rec = (who, over = {}, expected = 201) => api("eco/records", expected, {
    cookie: who.cookie,
    data: { category: "eco_walk", title: "Park walk", date: today, minutes: 30, unit: "minutes", ...over },
  });
  const recBody = (over = {}) => ({ category: "eco_walk", title: "Park walk", date: today, minutes: 30, unit: "minutes", ...over });

  // 1. Unauthenticated + basic record create + legacy mirror + dedupe
  await api("eco/overview", 401, {});
  const r1 = (await rec(A, { clientId: "client-1" })).value.record;
  assert.equal(r1.confirmState, "declared");
  assert.ok(r1.legacyId, "walk category must mirror legacy eco_activities");
  const legacyRows = await db.prepare("SELECT activity,minutes FROM eco_activities WHERE id=?").bind(r1.legacyId).first();
  assert.equal(legacyRows.activity, "walk");
  const dup = (await rec(A, { clientId: "client-1" }, 200)).value;
  assert.equal(dup.deduped, true);
  assert.equal(dup.record.id, r1.id);
  const legacyList = (await api("community/eco-activities", 200, { cookie: A.cookie })).value.activities;
  assert.ok(legacyList.some((x) => x.id === r1.legacyId));
  console.log("1 record create + legacy mirror + client dedupe passed");

  // 2. Validation: future date, minutes bounds, kg grams, absurd quantity, bad photo
  await rec(A, { date: "2999-01-01" }, 400);
  await rec(A, { minutes: 601 }, 400);
  const kgRec = (await rec(A, { category: "cleanup_area", title: "Yard cleanup", unit: "kg", quantity: 2.5, minutes: 60 })).value.record;
  assert.equal(kgRec.quantity, 2500);
  await rec(A, { unit: "kg", quantity: 999999 }, 400);
  await rec(A, { photoData: "data:text/html;base64,PHNjcmlwdD4=" }, 400);
  const photoRec = (await rec(A, { title: "Documented walk", photoData: JPEG_1PX })).value.record;
  assert.equal(photoRec.confirmState, "documented");
  console.log("2 validation + kg grams + photo state passed");

  // 3. Ownership isolation: foreign record invisible, edit/delete rejected
  await api(`eco/records/${r1.id}`, 404, { cookie: B.cookie });
  await api(`eco/records/${r1.id}`, 404, { cookie: B.cookie, method: "PUT", data: recBody({ title: "Hijack" }) });
  await api(`eco/records/${r1.id}`, 404, { cookie: B.cookie, method: "DELETE" });
  // edit own + history
  const edited = (await api(`eco/records/${r1.id}`, 200, { cookie: A.cookie, method: "PUT", data: recBody({ minutes: 45 }) })).value.record;
  assert.equal(edited.minutes, 45);
  const hist = (await api(`eco/records/${r1.id}/history`, 200, { cookie: A.cookie })).value.history;
  assert.ok(hist.some((h) => h.action === "created") && hist.some((h) => h.action === "updated"));
  console.log("3 isolation + edit + history passed");

  // 4. Tasks: start, complete requires own activity, invalid id, first_step
  await api("eco/tasks/eco-task-99/start", 400, { cookie: A.cookie, data: {} });
  await api("eco/tasks/eco-task-06/start", 201, { cookie: A.cookie, data: {} });
  await api("eco/tasks/eco-task-06/complete", 404, { cookie: B.cookie, data: { recordId: r1.id } });
  await api("eco/tasks/eco-task-06/complete", 200, { cookie: A.cookie, data: { recordId: r1.id } });
  const prog = (await api("eco/tasks/progress", 200, { cookie: A.cookie })).value.progress;
  assert.ok(prog.some((p) => p.taskId === "eco-task-06" && p.state === "done"));
  assert.ok((await api("eco/achievements/mine", 200, { cookie: A.cookie })).value.achievements.some((a) => a.kind === "first_step"));
  console.log("4 task start/complete + ownership + first_step passed");

  // 5. Workout attach (ATHLETE integration): server copies own workout facts
  const workout = (await api("workouts", 201, { cookie: A.cookie, data: { title: "Elm walk", minutes: 50, date: today } })).value.workout;
  const fromWorkout = (await rec(A, { title: "", category: "", workoutId: workout.id, date: undefined, minutes: undefined })).value;
  assert.equal(fromWorkout.record.minutes, 50);
  assert.equal(fromWorkout.record.title, "Elm walk");
  await rec(B, { title: "", category: "", workoutId: workout.id }, 404);
  console.log("5 workout attach + foreign workout rejection passed");

  // 6. Challenge lifecycle: create, team-less entry, result, verify, ranking
  const challengeId = (await api("eco/challenges", 201, {
    cookie: C.cookie,
    data: { title: "7 days without bags", description: "Reusable bag week", rules: "Daily", category: "plastic_less", unit: "sessions", targetValue: 7, startsOn: "2026-12-01", endsOn: "2026-12-31", teamId: null, roomId: null },
  })).value.challengeId;
  await api(`eco/challenges/${challengeId}/entry`, 201, { cookie: A.cookie, data: {} });
  await api(`eco/challenges/${challengeId}/entry`, 201, { cookie: B.cookie, data: {} });
  await api(`eco/challenges/${challengeId}/result`, 409, { cookie: D.cookie, method: "PUT", data: { value: 7 } });
  await api(`eco/challenges/${challengeId}/result`, 201, { cookie: A.cookie, method: "PUT", data: { value: 7 } });
  await api(`eco/challenges/${challengeId}/result`, 201, { cookie: B.cookie, method: "PUT", data: { value: 5 } });
  await api(`eco/challenges/${challengeId}/results/${A.id}/review`, 200, { cookie: C.cookie, data: { decision: "verify" } });
  await api(`eco/challenges/${challengeId}/results/${B.id}/review`, 400, { cookie: C.cookie, data: { decision: "reject" } });
  await api(`eco/challenges/${challengeId}/results/${B.id}/review`, 200, { cookie: C.cookie, data: { decision: "reject", reason: "No proof" } });
  const chRanking = (await api(`eco/challenges/${challengeId}/ranking`, 200, { cookie: A.cookie })).value.rankings;
  assert.deepEqual(chRanking.map((r) => [r.userId, r.place]), [[A.id, 1]]);
  console.log("6 challenge lifecycle + review rules + ranking passed");

  // 7. Event lifecycle: draft privacy, registration, capacity/minor, linked record verify
  const eventId = (await api("eco/events", 201, {
    cookie: C.cookie,
    data: { title: "Community Cleanup Day", description: "Safe cleanup", rules: "Gloves on", kind: "cleanup", placeText: "Central park (main alley)", remoteFormat: false, eventDay: today, maxParticipants: 2, teamId: null, roomId: null },
  })).value.eventId;
  await api(`eco/events/${eventId}`, 404, { cookie: A.cookie });
  await api(`eco/events/${eventId}/transition`, 200, { cookie: C.cookie, data: { status: "registration" } });
  await db.prepare("INSERT INTO ai_profiles (user_id,goal,level,inventory,birth_year,updated_at) VALUES (?,?,?,?,?,?)")
    .bind(D.id, "fitness", "beginner", "[]", new Date().getUTCFullYear() - 15, Date.now()).run();
  await api(`eco/events/${eventId}/entry`, 403, { cookie: D.cookie, data: {} });
  await db.prepare("DELETE FROM ai_profiles WHERE user_id=?").bind(D.id).run();
  await api(`eco/events/${eventId}/entry`, 201, { cookie: A.cookie, data: {} });
  await api(`eco/events/${eventId}/entry`, 201, { cookie: B.cookie, data: {} });
  await api(`eco/events/${eventId}/entry`, 409, { cookie: D.cookie, data: {} });
  const linked = (await rec(A, { title: "Cleanup with team", category: "cleanup_area", eventId, unit: "kg", quantity: 4, minutes: 90 })).value.record;
  assert.equal(linked.confirmState, "declared");
  await api(`eco/records/${linked.id}/review`, 403, { cookie: B.cookie, data: { decision: "verify" } });
  await api(`eco/records/${linked.id}/review`, 400, { cookie: C.cookie, data: { decision: "reject" } });
  await api(`eco/records/${linked.id}/review`, 200, { cookie: C.cookie, data: { decision: "reject", reason: "Wrong day" } });
  assert.equal((await api(`eco/records/${linked.id}`, 200, { cookie: A.cookie })).value.record.confirmState, "rejected");
  await api(`eco/records/${linked.id}`, 200, { cookie: A.cookie, method: "PUT", data: recBody({ title: "Cleanup redo", category: "cleanup_area", minutes: 90, unit: "kg", quantity: 4 }) });
  await api(`eco/records/${linked.id}/review`, 200, { cookie: C.cookie, data: { decision: "verify" } });
  const linkedAfter = (await api(`eco/records/${linked.id}`, 200, { cookie: A.cookie })).value.record;
  assert.equal(linkedAfter.confirmState, "verified");
  await api(`eco/records/${linked.id}`, 409, { cookie: A.cookie, method: "PUT", data: recBody({ title: "Too late" }) });
  const queue = (await api(`eco/events/${eventId}/records?state=verified`, 200, { cookie: C.cookie })).value.records;
  assert.ok(queue.some((r) => r.id === linked.id));
  console.log("7 event lifecycle + minor/capacity + organizer verify/reject passed");

  // 8. Team reuse (ARENA teams): create via arena API, team challenge + team_power
  const teamId = (await api("arena/teams", 201, { cookie: B.cookie, data: { name: "Eco Wolves", emblem: "W", description: "Green pack" } })).value.teamId;
  await api(`arena/teams/${teamId}/invite`, 201, { cookie: B.cookie, data: { userId: A.id } });
  const invite = (await api("arena/teams/requests/mine", 200, { cookie: A.cookie })).value.requests.find((r) => r.teamId === teamId);
  await api(`arena/teams/${teamId}/requests/${invite.id}/decide`, 200, { cookie: A.cookie, data: { decision: "accept" } });
  const teamChallengeId = (await api("eco/challenges", 201, {
    cookie: B.cookie,
    data: { title: "Team Sorting Month", description: "Team", rules: "Sort weekly", category: "sorting", unit: "kg", targetValue: 5, startsOn: "2026-12-01", endsOn: "2026-12-31", teamId, roomId: null },
  })).value.challengeId;
  await api(`eco/challenges/${teamChallengeId}/entry`, 403, { cookie: D.cookie, data: {} });
  await api(`eco/challenges/${teamChallengeId}/entry`, 201, { cookie: A.cookie, data: {} });
  await api(`eco/challenges/${teamChallengeId}/result`, 201, { cookie: A.cookie, method: "PUT", data: { value: 6 } });
  await api(`eco/challenges/${teamChallengeId}/results/${A.id}/review`, 200, { cookie: B.cookie, data: { decision: "verify" } });
  assert.ok((await api("eco/achievements/mine", 200, { cookie: A.cookie })).value.achievements.some((a) => a.kind === "team_power"));
  const teamsEco = (await api("eco/teams", 200, { cookie: A.cookie })).value.teams;
  assert.ok(teamsEco.some((t) => t.id === teamId && t.challenges.some((c) => c.id === teamChallengeId)));
  console.log("8 ARENA team reuse + team challenge + team_power passed");

  // 9. Statistics & contribution (separate units, no invented metrics)
  const statsAll = (await api("eco/stats?range=all", 200, { cookie: A.cookie })).value;
  assert.ok(statsAll.contribution.tasksDone >= 1);
  assert.ok(statsAll.contribution.wasteGrams >= 6500, "cleanup kg grams summed: " + statsAll.contribution.wasteGrams);
  assert.ok(statsAll.daily.length >= 1);
  const stats7 = (await api("eco/stats?range=7", 200, { cookie: A.cookie })).value;
  assert.ok(stats7.contribution.activities >= 1);
  await api("eco/stats?range=13", 400, { cookie: A.cookie });
  console.log("9 stats ranges + contribution separation passed");

  // 10. Achievements from facts: defender needs 10 records — seed via db+API mix
  for (let i = 0; i < 8; i++) await rec(A, { title: "Filler walk " + i, date: daysAgo(i) });
  function daysAgo(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); }
  const achAfter = (await api("eco/achievements/mine", 200, { cookie: A.cookie })).value.achievements;
  assert.ok(achAfter.some((a) => a.kind === "defender"), "defender at 10 activities");
  assert.ok(achAfter.some((a) => a.kind === "eco_athlete"));
  console.log("10 defender/eco_athlete achievements passed");

  // 11. Publish record to SOCIAL once; legacy eco snapshot still works
  await api(`eco/records/${r1.id}/publish`, 201, { cookie: A.cookie, data: {} });
  await api(`eco/records/${r1.id}/publish`, 409, { cookie: A.cookie, data: {} });
  const feed = (await api("social/feed?mode=global&limit=5", 200, { cookie: B.cookie })).value.posts;
  assert.ok(feed.some((p) => p.kind === "result" && p.source === "eco" && p.authorId === A.id));
  console.log("11 publish to SOCIAL once passed");

  // 12. Finish event with report + notifications; public stats privacy
  await api(`eco/events/${eventId}/transition`, 200, { cookie: C.cookie, data: { status: "active" } });
  await api(`eco/events/${eventId}/transition`, 200, { cookie: C.cookie, data: { status: "finished", report: "Collected 4 kg, area clean." } });
  const evAfter = (await api(`eco/events/${eventId}`, 200, { cookie: A.cookie })).value.event;
  assert.equal(evAfter.report.includes("Collected"), true);
  assert.ok((await api("social/notifications", 200, { cookie: A.cookie })).value.notifications.some((n) => n.type === "event" && n.targetType === "eco_event"));
  await api("eco/prefs", 200, { cookie: A.cookie, method: "PUT", data: { showInStats: false } });
  assert.equal((await api(`eco/profiles/${A.id}/stats`, 200, { cookie: B.cookie })).value.hidden, true);
  await api("eco/prefs", 200, { cookie: A.cookie, method: "PUT", data: { showInStats: true } });
  assert.ok((await api(`eco/profiles/${A.id}/stats`, 200, { cookie: B.cookie })).value.stats);
  console.log("12 finish+report + notifications + stats privacy passed");

  // 13. Recommendations by profile level + overview shape
  const recs = (await api("eco/recommendations", 200, { cookie: A.cookie })).value;
  assert.ok(Array.isArray(recs.taskIds) && recs.taskIds.length >= 10);
  const ov = (await api("eco/overview", 200, { cookie: A.cookie })).value;
  assert.ok(ov.contribution.activities >= 10 && ov.recentAchievements.length >= 1);
  console.log("13 recommendations + overview passed");

  // 14. Delete own record removes legacy mirror
  const temp = (await rec(A, { title: "Delete me walk" })).value.record;
  assert.ok(temp.legacyId);
  await api(`eco/records/${temp.id}`, 200, { cookie: A.cookie, method: "DELETE" });
  assert.equal((await db.prepare("SELECT COUNT(*) n FROM eco_activities WHERE id=?").bind(temp.legacyId).first()).n, 0);
  console.log("14 delete cleanup passed");

  console.log("IRON ECO API acceptance passed: records, photos, dedupe, legacy mirror, tasks, workout attach, challenges, events, teams reuse, stats, achievements, publish, privacy, notifications.");
} finally {
  await runtime.dispose();
}
