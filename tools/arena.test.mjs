import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { Miniflare } from "miniflare";

// IRON ARENA 1.0.0 functional acceptance (API level, local Miniflare + D1
// built from database/schema.sql like tools/social.test.mjs).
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
  const A = await makeAccount("arena-a@recovery.invalid", "Arena Athlete A", "athlete");
  const B = await makeAccount("arena-b@recovery.invalid", "Arena Athlete B", "athlete");
  const C = await makeAccount("arena-c@recovery.invalid", "Arena Coach C", "coach");
  const D = await makeAccount("arena-d@recovery.invalid", "Arena Athlete D", "athlete");
  console.log("accounts: A,B,D athletes, C coach organizer");

  const evBody = (over = {}) => ({
    title: "Arena Test Event", description: "Test event", rules: "Play fair",
    discipline: "strength", format: "competition", difficulty: "all", unit: "reps",
    winnerCriteria: "high", startsOn: "2026-12-01", endsOn: "2026-12-31",
    regOpensOn: "2026-11-01", regClosesOn: "2026-11-30", maxParticipants: null,
    targetValue: null, teamMode: false, roomId: null, invitedUserId: null, ...over,
  });
  const createEvent = async (who, over) => (await api("arena/events", 201, { cookie: who.cookie, data: evBody(over) })).value.eventId;
  const transition = async (who, id, status, expected = 200) =>
    (await api(`arena/events/${id}/transition`, expected, { cookie: who.cookie, data: { status } })).value;
  const enter = async (who, id, expected = 201, teamId = null) =>
    api(`arena/events/${id}/entry`, expected, { cookie: who.cookie, data: teamId ? { teamId } : {} });
  const submit = async (who, id, data, expected = 201) =>
    (await api(`arena/events/${id}/result`, expected, { cookie: who.cookie, method: "PUT", data })).value;
  const review = async (who, id, userId, data, expected = 200) =>
    api(`arena/events/${id}/results/${userId}/review`, expected, { cookie: who.cookie, data });

  // 1. Unauthenticated + role rules for creation
  await api("arena/overview", 401, {});
  await api("arena/events", 400, { cookie: A.cookie, data: evBody({ format: "competition" }) });
  const challengeByAthlete = await createEvent(A, { format: "challenge", invitedUserId: B.id, title: "Private KG Duel", unit: "kg" });
  assert.ok(challengeByAthlete);
  await api("arena/events", 400, { cookie: C.cookie, data: evBody({ startsOn: "2026-12-31", endsOn: "2026-12-01" }) });
  console.log("1 unauthenticated + athlete-only-challenge + date validation passed");

  // 2. Coach competition lifecycle + transition guards
  const comp = await createEvent(C, { title: "Winter Reps Cup" });
  await transition(B, comp, "registration", 404);
  await transition(C, comp, "active", 409);
  await transition(C, comp, "registration");
  console.log("2 owner-only transitions + invalid jump rejection passed");

  // 3. Minor gate (birth_year fixture on D) and invited-only challenge
  await db.prepare("INSERT INTO ai_profiles (user_id,goal,level,inventory,birth_year,updated_at) VALUES (?,?,?,?,?,?)")
    .bind(D.id, "fitness", "beginner", "[]", new Date().getUTCFullYear() - 15, Date.now()).run();
  await enter(D, comp, 403);
  await db.prepare("DELETE FROM ai_profiles WHERE user_id=?").bind(D.id).run();
  await transition(A, challengeByAthlete, "registration");
  await enter(D, challengeByAthlete, 404);
  await enter(B, challengeByAthlete);
  await enter(A, challengeByAthlete);
  console.log("3 minor gate + invited-only privacy passed");

  // 4. Capacity limit
  const small = await createEvent(C, { title: "Tiny Cup", maxParticipants: 2 });
  await transition(C, small, "registration");
  await enter(A, small); await enter(B, small); await enter(D, small, 409);
  console.log("4 capacity limit passed");

  // 5. Entries, first_entry achievement, owner-event notification
  await enter(A, comp); await enter(B, comp); await enter(D, comp);
  assert.ok((await api("arena/achievements/mine", 200, { cookie: A.cookie })).value.achievements.some((a) => a.kind === "first_entry" && a.eventId === comp));
  assert.ok((await api("social/notifications", 200, { cookie: C.cookie })).value.notifications.some((n) => n.type === "event" && n.targetType === "arena_event"));
  await enter(A, comp, 409);
  console.log("5 entries + first_entry + notification + duplicate entry rejection passed");

  // 6. Result submission requires active status and entry
  await submit(A, comp, { source: "manual", value: 90 }, 409);
  await transition(C, comp, "reg_closed");
  await transition(C, comp, "active");
  await submit(C, comp, { source: "manual", value: 10 }, 404);
  console.log("6 result timing/membership guards passed");

  // 7. Workout-sourced value computed server-side (client value ignored)
  const workout = (await api("workouts", 201, { cookie: A.cookie, data: { title: "Rep test", minutes: 40, date: "2026-12-10" } })).value.workout;
  await db.batch([
    db.prepare("INSERT INTO workout_sets (id,workout_id,exercise_id,reps,weight_grams,created_at) VALUES (?,?,?,?,?,?)").bind(randomUUID(), workout.id, "push-up", 10, 0, Date.now()),
    db.prepare("INSERT INTO workout_sets (id,workout_id,exercise_id,reps,weight_grams,created_at) VALUES (?,?,?,?,?,?)").bind(randomUUID(), workout.id, "push-up", 15, 0, Date.now()),
  ]);
  await transition(C, small, "reg_closed"); await transition(C, small, "active");
  const fromWorkout = await submit(A, small, { source: "workout", workoutId: workout.id, value: 99999 });
  assert.equal(fromWorkout.value, 25);
  await submit(B, small, { source: "workout", workoutId: workout.id }, 400);
  await review(C, small, A.id, { decision: "verify" });
  console.log("7 workout-sourced server computation + foreign workout rejection passed");

  // 8. Manual results, verify, ranking with 1224 ties
  await submit(A, comp, { source: "manual", value: 90 });
  await submit(B, comp, { source: "manual", value: 90 });
  await submit(D, comp, { source: "manual", value: 100 });
  await submit(A, comp, { source: "manual", value: 999999999 }, 400);
  await review(C, comp, A.id, { decision: "verify" });
  await review(C, comp, B.id, { decision: "verify" });
  await review(C, comp, D.id, { decision: "verify" });
  const ranking = (await api(`arena/events/${comp}/ranking`, 200, { cookie: B.cookie })).value.rankings;
  assert.deepEqual(ranking.map((r) => [r.userId, r.place]), [[D.id, 1], [A.id, 2], [B.id, 2]]);
  assert.ok((await api("arena/achievements/mine", 200, { cookie: A.cookie })).value.achievements.some((a) => a.kind === "personal_record"));
  console.log("8 manual verify + 1224 ties + personal_record passed");

  // 9. Hidden from rankings via prefs
  await api("arena/prefs", 200, { cookie: D.cookie, method: "PUT", data: { showInRankings: false } });
  assert.equal((await api("arena/prefs", 200, { cookie: D.cookie })).value.prefs.showInRankings, 0);
  const ranking2 = (await api(`arena/events/${comp}/ranking`, 200, { cookie: B.cookie })).value.rankings;
  assert.deepEqual(ranking2.map((r) => r.userId).sort(), [A.id, B.id].sort());
  await api("arena/prefs", 200, { cookie: D.cookie, method: "PUT", data: { showInRankings: true } });
  console.log("9 ranking visibility prefs passed");

  // 10. Finish awards first_finish/first_win/podium; pending blocks finish
  await submit(B, small, { source: "manual", value: 30 });
  await transition(C, small, "reviewing");
  await transition(C, small, "finished", 409);
  await review(C, small, B.id, { decision: "verify" });
  await transition(C, small, "finished");
  const aAch = (await api("arena/achievements/mine", 200, { cookie: A.cookie })).value.achievements;
  assert.ok(aAch.some((a) => a.kind === "first_finish" && a.eventId === small));
  console.log("10 finish gating + finish achievements passed");

  // 11. Marathon: tasks, minutes from workout, reject -> dispute once -> final, resubmit
  const marathon = await createEvent(C, { title: "December Minutes Marathon", format: "marathon", unit: "minutes", discipline: "endurance" });
  await transition(C, marathon, "registration");
  await enter(B, marathon);
  const task1 = (await api(`arena/events/${marathon}/tasks`, 403, { cookie: B.cookie, data: { dayOffset: 0, title: "Day 1 run" } })).value.error;
  assert.equal(task1, "role");
  await api(`arena/events/${marathon}/tasks`, 201, { cookie: C.cookie, data: { dayOffset: 0, title: "Day 1 run", description: "Easy" } });
  await api(`arena/events/${marathon}/tasks`, 201, { cookie: C.cookie, data: { dayOffset: 1, title: "Day 2 run", description: "" } });
  await api(`arena/events/${marathon}/tasks`, 409, { cookie: C.cookie, data: { dayOffset: 0, title: "Duplicate day" } });
  await transition(C, marathon, "reg_closed"); await transition(C, marathon, "active");
  const bWorkout = (await api("workouts", 201, { cookie: B.cookie, data: { title: "Long run", minutes: 45, date: "2026-12-11" } })).value.workout;
  const minutes = await submit(B, marathon, { source: "workout", workoutId: bWorkout.id });
  assert.equal(minutes.value, 45);
  await review(C, marathon, B.id, { decision: "reject" }, 400);
  await review(C, marathon, B.id, { decision: "reject", reason: "No proof" });
  await api(`arena/events/${marathon}/result/dispute`, 200, { cookie: B.cookie, data: { note: "GPS attached" } });
  await api(`arena/events/${marathon}/result/dispute`, 409, { cookie: B.cookie, data: { note: "again" } });
  await submit(B, marathon, { source: "manual", value: 50 }, 409);
  await review(C, marathon, B.id, { decision: "reject", reason: "Still not convinced" });
  await submit(B, marathon, { source: "manual", value: 50 });
  await review(C, marathon, B.id, { decision: "verify" });
  const tasks = (await api(`arena/events/${marathon}/tasks`, 200, { cookie: B.cookie })).value.tasks;
  assert.equal(tasks.length, 2);
  for (const task of tasks) await api(`arena/events/${marathon}/tasks/${task.id}/done`, 200, { cookie: B.cookie, data: {} });
  assert.ok((await api("arena/achievements/mine", 200, { cookie: B.cookie })).value.achievements.some((a) => a.kind === "marathon_done" && a.eventId === marathon));
  console.log("11 marathon tasks + workout minutes + reject/dispute-once/final path passed");

  // 12. KG challenge: grams storage, owner cannot review own result
  await transition(A, challengeByAthlete, "reg_closed"); await transition(A, challengeByAthlete, "active");
  const kg = await submit(B, challengeByAthlete, { source: "manual", value: 82.5 });
  assert.equal(kg.value, 82500);
  await submit(B, challengeByAthlete, { source: "manual", value: 5000 }, 400);
  await review(A, challengeByAthlete, B.id, { decision: "verify" });
  await submit(A, challengeByAthlete, { source: "manual", value: 80 });
  await review(A, challengeByAthlete, A.id, { decision: "verify" }, 409);
  console.log("12 manual kg stored in grams + absurd limit + owner-self-review 409 passed");

  // 13. Teams: create, invite/decide, request/decide, leave rules, remove
  const team = (await api("arena/teams", 201, { cookie: B.cookie, data: { name: "Iron Wolves", emblem: "W", description: "Pack" } })).value;
  const wolves = team.teamId;
  await api(`arena/teams/${wolves}/invite`, 201, { cookie: B.cookie, data: { userId: D.id } });
  const dInvite = (await api("arena/teams/requests/mine", 200, { cookie: D.cookie })).value.requests.find((r) => r.teamId === wolves);
  await api(`arena/teams/${wolves}/requests/${dInvite.id}/decide`, 403, { cookie: B.cookie, data: { decision: "accept" } });
  await api(`arena/teams/${wolves}/requests/${dInvite.id}/decide`, 200, { cookie: D.cookie, data: { decision: "accept" } });
  await api(`arena/teams/${wolves}/request`, 201, { cookie: A.cookie, data: {} });
  const aRequest = (await api(`arena/teams/${wolves}/requests`, 200, { cookie: B.cookie })).value.requests.find((r) => r.userId === A.id);
  await api(`arena/teams/${wolves}/requests/${aRequest.id}/decide`, 200, { cookie: B.cookie, data: { decision: "accept" } });
  assert.equal((await api(`arena/teams/${wolves}`, 200, { cookie: A.cookie })).value.members.length, 3);
  await api(`arena/teams/${wolves}/members/me`, 409, { cookie: B.cookie, method: "DELETE" });
  await api(`arena/teams/${wolves}/members/${A.id}`, 200, { cookie: B.cookie, method: "DELETE" });
  assert.equal((await api(`arena/teams/${wolves}`, 200, { cookie: B.cookie })).value.members.length, 2);
  console.log("13 teams invite/request/decide/leave/remove passed");

  // 14. Team_mode event + team ranking
  const teamEvent = await createEvent(C, { title: "Team Points Clash", unit: "points", teamMode: true, discipline: "team" });
  await transition(C, teamEvent, "registration");
  await enter(B, teamEvent, 201, wolves); await enter(D, teamEvent, 201, wolves); await enter(A, teamEvent);
  await transition(C, teamEvent, "reg_closed"); await transition(C, teamEvent, "active");
  await submit(B, teamEvent, { source: "manual", value: 20 });
  await submit(D, teamEvent, { source: "manual", value: 30 });
  await review(C, teamEvent, B.id, { decision: "verify" });
  await review(C, teamEvent, D.id, { decision: "verify" });
  const teamRanking = (await api(`arena/events/${teamEvent}/team-ranking`, 200, { cookie: A.cookie })).value.rankings;
  assert.equal(teamRanking[0].teamId, wolves);
  assert.equal(teamRanking[0].value, 50);
  console.log("14 team entries + team ranking passed");

  // 15. Publish achievement to IRON SOCIAL feed once
  const firstEntry = (await api("arena/achievements/mine", 200, { cookie: A.cookie })).value.achievements.find((a) => a.kind === "first_entry" && a.eventId === comp);
  await api(`arena/achievements/${firstEntry.id}/publish`, 201, { cookie: A.cookie, data: {} });
  await api(`arena/achievements/${firstEntry.id}/publish`, 409, { cookie: A.cookie, data: {} });
  const feed = (await api("social/feed?mode=global&limit=5", 200, { cookie: B.cookie })).value.posts;
  assert.ok(feed.some((p) => p.kind === "achievement" && p.authorId === A.id));
  console.log("15 achievement publish to SOCIAL (once) passed");

  // 16. Overview + finish competition awards (D visible again)
  const overview = (await api("arena/overview", 200, { cookie: A.cookie })).value;
  assert.ok(overview.counts.myEntries >= 3 && overview.counts.achievements >= 3);
  await transition(C, comp, "reviewing"); await transition(C, comp, "finished");
  const dAch = (await api("arena/achievements/mine", 200, { cookie: D.cookie })).value.achievements;
  assert.ok(dAch.some((a) => a.kind === "first_win" && a.eventId === comp));
  assert.ok(dAch.some((a) => a.kind === "podium" && a.eventId === comp));
  const bAch = (await api("arena/achievements/mine", 200, { cookie: B.cookie })).value.achievements;
  assert.ok(bAch.some((a) => a.kind === "podium" && a.eventId === comp));
  console.log("16 overview + first_win/podium on finish passed");

  console.log("IRON ARENA API acceptance passed: roles, transitions, minor/invite/capacity gates, workout computation, reviews/disputes, rankings, marathon tasks, kg grams, teams, team ranking, achievements, publish, prefs, notifications.");
} finally {
  await runtime.dispose();
}
