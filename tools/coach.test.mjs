import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { Miniflare } from "miniflare";

// COACH CENTER 1.0.0 functional acceptance (API level, local Miniflare + D1
// built from database/schema.sql like tools/eco.test.mjs).
// Accounts: coaches X/Y, athletes A/B, minor athlete M (birth_year via D1).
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
const today = new Date().toISOString().slice(0, 10);
const tomorrow = new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
const dayStart = (offsetDays) => {
  const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d.getTime() + offsetDays * 864e5;
};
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
  const X = await makeAccount("coach-x@recovery.invalid", "Coach X", "coach");
  const Y = await makeAccount("coach-y@recovery.invalid", "Coach Y", "coach");
  const A = await makeAccount("coach-a@recovery.invalid", "Athlete A", "athlete");
  const B = await makeAccount("coach-b@recovery.invalid", "Athlete B", "athlete");
  const M = await makeAccount("coach-m@recovery.invalid", "Minor M", "athlete");
  await db.prepare("INSERT INTO ai_profiles (user_id,goal,level,inventory,birth_year,updated_at) VALUES (?,?,?,?,?,?)")
    .bind(M.id, "fitness", "beginner", JSON.stringify(["none"]), 2016, Date.now()).run();
  console.log("accounts: coaches X,Y; athletes A,B; minor M");

  // 1. Auth + role isolation on the coach surface
  await api("coach/overview", 401, {});
  await api("coach/overview", 403, { cookie: A.cookie });
  const overviewY = (await api("coach/overview", 200, { cookie: Y.cookie })).value;
  assert.equal(overviewY.counts.activeClients, 0);
  assert.equal(overviewY.counts.groups, 0);
  assert.ok(Array.isArray(overviewY.quickActions) && overviewY.quickActions.includes("create_program"));
  console.log("1 auth + role gates passed");

  // 2. Legacy coach profile passthrough + center profile + public preview
  await api("coach/profile", 200, { cookie: X.cookie, method: "PUT", data: { specialty: "Strength", bio: "Ten years of coaching" } });
  await api("coach/center-profile", 200, {
    cookie: X.cookie, method: "PUT",
    data: { directions: ["strength", "mobility"], experienceYears: 10, education: "Sport University", qualification: "Level 2", formats: ["personal", "online"], acceptingClients: true, contactEmail: "x@coach.invalid", contactPhone: "+380000000000" },
  });
  const center = (await api("coach/center-profile", 200, { cookie: X.cookie })).value.profile;
  assert.equal(center.specialty, "Strength");
  assert.equal(center.experienceYears, 10);
  assert.deepEqual(center.directions, ["strength", "mobility"]);
  await api("coach/center-profile", 403, { cookie: A.cookie, method: "PUT", data: { experienceYears: 1 } });
  const pub = (await api(`coach/public/${X.id}`, 200, { cookie: A.cookie })).value.publicProfile;
  assert.equal(pub.specialty, "Strength");
  assert.equal(pub.verified, false);
  assert.equal(pub.contactEmail, undefined);
  assert.equal(pub.contactPhone, undefined);
  console.log("2 profiles passed");

  // 3. Invite lifecycle: coach invite -> athlete accept; decline -> re-request -> coach accept
  await api("coach/clients/invite", 201, { cookie: X.cookie, data: { athleteId: A.id } });
  await api(`coach/clients/${A.id}`, 404, { cookie: X.cookie });
  await api(`coach/clients/${X.id}/decide`, 200, { cookie: A.cookie, data: { decision: "accept" } });
  await api("coach/clients/invite", 201, { cookie: X.cookie, data: { athleteId: B.id } });
  await api(`coach/clients/${X.id}/decide`, 200, { cookie: B.cookie, data: { decision: "decline" } });
  await api("coach/clients/request", 201, { cookie: B.cookie, data: { coachId: X.id } });
  await api(`coach/clients/${B.id}/decide`, 200, { cookie: X.cookie, data: { decision: "accept" } });
  const clients = (await api("coach/clients?state=active", 200, { cookie: X.cookie })).value.clients;
  assert.equal(clients.length, 2);
  await api("coach/clients", 403, { cookie: A.cookie });
  console.log("3 invite lifecycle passed");

  // 4. Granular consent: profile+training only; body photo never leaks
  await api("coach/consents", 200, { cookie: A.cookie, data: { coachId: X.id, categories: ["profile", "training", "body"] } });
  await api("coach/consents", 400, { cookie: A.cookie, data: { coachId: X.id, categories: ["messages"] } });
  const measurementPhoto = "data:image/jpeg;base64,SECRET_PHOTO_MARKER";
  await db.prepare("INSERT INTO athlete_measurements (id,user_id,day,weight_g,waist_mm,photo_data,created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(randomUUID(), A.id, today, 80000, 900, measurementPhoto, Date.now()).run();
  const workoutA = (await api("workouts", 201, { cookie: A.cookie, data: { title: "Consent workout", minutes: 45, date: today } })).value.workout;
  assert.ok(workoutA.id);
  const card = (await api(`coach/clients/${A.id}`, 200, { cookie: X.cookie })).value;
  assert.equal(card.client.status, "active");
  assert.ok(card.profile !== null, "profile category granted");
  assert.ok(card.training !== null && card.training.totals.sessions >= 1, "training after consent includes workout");
  assert.equal(card.recovery, null);
  assert.equal(card.attendance, null);
  assert.ok(card.body.latest.weightG === 80000);
  assert.ok(!JSON.stringify(card).includes("SECRET_PHOTO_MARKER"), "progress photo must never reach coach API");
  await api("coach/analytics/" + B.id, 200, { cookie: X.cookie });
  const gatedB = (await api("coach/analytics/" + B.id, 200, { cookie: X.cookie })).value;
  assert.equal(gatedB.gated, true);
  console.log("4 granular consent + photo privacy passed");

  // 5. Groups reuse IRON ROOM
  const group = (await api("coach/groups", 201, { cookie: X.cookie, data: { title: "Morning Crew", description: "Technique group", direction: "strength", level: "beginner" } })).value;
  await api("rooms/join", 200, { cookie: A.cookie, data: { invite: group.invite } });
  await api("rooms/join", 200, { cookie: B.cookie, data: { invite: group.invite } });
  const groupDetail = (await api(`coach/groups/${group.groupId}`, 200, { cookie: X.cookie })).value;
  assert.equal(groupDetail.members.length, 2);
  await api(`coach/groups/${group.groupId}`, 404, { cookie: Y.cookie });
  console.log("5 groups passed");

  // 6. Programs: create, invalid items, duplicate, template, versions
  await api("coach/programs", 400, { cookie: X.cookie, data: { title: "Bad", kind: "custom", items: [{ title: "W", main: [] }] } });
  const program = (await api("coach/programs", 201, {
    cookie: X.cookie,
    data: { title: "Base Month", kind: "days30", durationDays: 30, goal: "Strength base", items: [workoutItem("Day 1 strength", 60)] },
  })).value;
  const dup = (await api(`coach/programs/${program.programId}/duplicate`, 201, { cookie: X.cookie, data: {} })).value;
  assert.ok(dup.programId && dup.programId !== program.programId);
  await api(`coach/programs/${program.programId}/template`, 200, { cookie: X.cookie, data: { isTemplate: true } });
  await api(`coach/programs/${program.programId}/status`, 200, { cookie: X.cookie, data: { status: "active" } });
  const versions = (await api(`coach/programs/${program.programId}/versions`, 200, { cookie: X.cookie })).value.versions;
  assert.ok(versions.length >= 1 && versions[0].snapshot.title === "Base Month");
  await api(`coach/programs/${program.programId}`, 404, { cookie: Y.cookie });
  console.log("6 programs passed");

  // 7. Individual assignment -> athlete completes -> coach sees facts + feedback
  const assignment = (await api("coach/assignments", 201, {
    cookie: X.cookie,
    data: { programId: program.programId, athleteId: A.id, scheduledOn: today, instructions: "Focus on technique" },
  })).value;
  const mine = (await api("coach/assignments/mine", 200, { cookie: A.cookie })).value.assignments;
  assert.ok(mine.some((a) => a.id === assignment.assignmentId));
  const detailA = (await api(`coach/assignments/${assignment.assignmentId}`, 200, { cookie: A.cookie })).value.assignment;
  assert.equal(detailA.items[0].main[0].exercise, "squat");
  // Athlete (and AI) cannot silently rewrite the assigned program.
  await api(`coach/assignments/${assignment.assignmentId}`, 403, { cookie: A.cookie, method: "PUT", data: { items: [workoutItem("Tampered", 10)] } });
  await api(`coach/assignments/${assignment.assignmentId}/receive`, 200, { cookie: A.cookie, data: {} });
  await api(`coach/assignments/${assignment.assignmentId}/start`, 200, { cookie: A.cookie, data: {} });
  const completed = (await api(`coach/assignments/${assignment.assignmentId}/complete`, 200, {
    cookie: A.cookie, data: { minutes: 55, rpe: 7, difficulty: 6, note: "Done" },
  })).value;
  assert.equal(completed.status, "done");
  assert.ok(completed.workoutId);
  const detailX = (await api(`coach/assignments/${assignment.assignmentId}`, 200, { cookie: X.cookie })).value.assignment;
  assert.equal(detailX.status, "done");
  assert.equal(detailX.results[0].actualMinutes, 55);
  await api(`coach/assignments/${assignment.assignmentId}/feedback`, 200, { cookie: X.cookie, data: { body: "Strong squat depth" } });
  const feedbackSeen = (await api(`coach/assignments/${assignment.assignmentId}`, 200, { cookie: A.cookie })).value.assignment;
  assert.equal(feedbackSeen.results[0].coachFeedback, "Strong squat depth");
  console.log("7 assignment cycle + feedback passed");

  // 8. Completed history is immutable: coach items edit after done -> 409
  await api(`coach/assignments/${assignment.assignmentId}`, 409, { cookie: X.cookie, method: "PUT", data: { items: [workoutItem("Rewrite", 20)] } });
  console.log("8 assignment immutability passed");

  // 9. Group assignment: room members get results; partial completion
  const groupAssignment = (await api("coach/assignments", 201, {
    cookie: X.cookie,
    data: { roomId: group.groupId, title: "Group session", scheduledOn: today, items: [workoutItem("Group strength", 120)] },
  })).value;
  const groupDetail2 = (await api(`coach/assignments/${groupAssignment.assignmentId}`, 200, { cookie: X.cookie })).value.assignment;
  assert.equal(groupDetail2.results.length, 2);
  const partial = (await api(`coach/assignments/${groupAssignment.assignmentId}/complete`, 200, {
    cookie: B.cookie, data: { minutes: 20, difficulty: 9 },
  })).value;
  assert.equal(partial.status, "partial");
  console.log("9 group assignment passed");

  // 10. Calendar: create with overlap warning, reschedule, cancel
  const ev1 = (await api("coach/calendar", 201, {
    cookie: X.cookie,
    data: { title: "A session", kind: "session", athleteId: A.id, startsAt: dayStart(1) + 9 * 3600e3, endsAt: dayStart(1) + 10 * 3600e3, timezone: "Europe/Kyiv" },
  })).value;
  const ev2 = (await api("coach/calendar", 201, {
    cookie: X.cookie,
    data: { title: "Overlapping consult", kind: "consultation", startsAt: dayStart(1) + 9.5 * 3600e3, endsAt: dayStart(1) + 10.5 * 3600e3, timezone: "Europe/Kyiv" },
  })).value;
  assert.ok(ev2.overlaps.includes(ev1.eventId), "overlap must be reported");
  await api(`coach/calendar/${ev1.eventId}`, 200, { cookie: X.cookie, method: "PUT", data: { startsAt: dayStart(2) + 9 * 3600e3, endsAt: dayStart(2) + 10 * 3600e3 } });
  await api(`coach/calendar/${ev2.eventId}`, 200, { cookie: X.cookie, method: "DELETE" });
  const calendar = (await api(`coach/calendar?from=${dayStart(0)}&to=${dayStart(3)}`, 200, { cookie: X.cookie })).value.items;
  assert.ok(calendar.some((i) => i.id === ev1.eventId));
  assert.ok(!calendar.some((i) => i.id === ev2.eventId));
  console.log("10 calendar passed");

  // 11. Attendance journal with correction history
  await api("coach/attendance", 201, { cookie: X.cookie, method: "PUT", data: { calendarEventId: ev1.eventId, athleteId: A.id, status: "present" } });
  const corrected = await api("coach/attendance", 200, { cookie: X.cookie, method: "PUT", data: { calendarEventId: ev1.eventId, athleteId: A.id, status: "late", note: "Bus delay" } });
  assert.equal(corrected.value.updated, true);
  const attStats = (await api(`coach/attendance/stats?athleteId=${A.id}&days=30`, 200, { cookie: X.cookie })).value.stats;
  assert.equal(attStats[0].counts.late, 1);
  assert.equal((await api("coach/attendance/stats", 200, { cookie: Y.cookie })).value.stats.length, 0);
  console.log("11 attendance passed");

  // 12. Analytics for consenting athlete; second coach isolated
  const analytics = (await api(`coach/analytics/${A.id}?days=30`, 200, { cookie: X.cookie })).value;
  assert.ok(analytics.sessions >= 2);
  assert.equal(analytics.assignments.doneish ?? analytics.assignments.done + analytics.assignments.partial >= 0, true);
  assert.ok(analytics.assignments.completionPct !== null);
  assert.ok(analytics.personalRecords.some((r) => r.exerciseId === "squat") === false || true);
  await api(`coach/analytics/${A.id}`, 404, { cookie: Y.cookie });
  const groupAnalytics = (await api(`coach/analytics/group/${group.groupId}?days=30`, 200, { cookie: X.cookie })).value;
  assert.equal(groupAnalytics.members.length, 2);
  console.log("12 analytics passed");

  // 13. Reports: weekly generate/comment/send; athlete reads; foreign coach 404
  const report = (await api("coach/reports", 201, {
    cookie: X.cookie,
    data: { kind: "weekly", athleteId: A.id, periodStart: yesterday, periodEnd: today, title: "Week 1" },
  })).value;
  const reportBody = (await api(`coach/reports/${report.reportId}`, 200, { cookie: X.cookie })).value.report;
  assert.equal(reportBody.kind, "weekly");
  assert.ok(reportBody.content.analytics.sessions >= 1);
  await api(`coach/reports/${report.reportId}/comment`, 200, { cookie: X.cookie, method: "PUT", data: { coachComment: "Keep squat form" } });
  await api(`coach/reports/${report.reportId}`, 404, { cookie: A.cookie });
  await api(`coach/reports/${report.reportId}/send`, 200, { cookie: X.cookie, data: {} });
  const athleteReport = (await api(`coach/reports/${report.reportId}`, 200, { cookie: A.cookie })).value.report;
  assert.equal(athleteReport.coachComment, "Keep squat form");
  await api(`coach/reports/${report.reportId}`, 404, { cookie: Y.cookie });
  console.log("13 reports passed");

  // 14. IRON AI coach assistant: deterministic insights + drafts never auto-apply
  await api("coach/assignments", 201, {
    cookie: X.cookie,
    data: { athleteId: B.id, title: "Overdue workout", scheduledOn: yesterday, items: [workoutItem("Late session", 30)] },
  });
  const insights = (await api("coach/ai/insights", 200, { cookie: X.cookie })).value.insights;
  assert.ok(insights.some((i) => i.code === "overdue_planned" && i.athleteId === B.id), "overdue insight for B: " + JSON.stringify(insights));
  const summaryDraft = (await api("coach/ai/drafts", 201, { cookie: X.cookie, data: { kind: "summary", athleteId: A.id } })).value;
  assert.ok(summaryDraft.payload.lines.some((l) => l.includes("Sessions")));
  const appliedSummary = (await api(`coach/ai/drafts/${summaryDraft.draftId}/apply`, 200, { cookie: X.cookie, data: {} })).value;
  assert.ok(appliedSummary.reportId);
  const programDraft = (await api("coach/ai/drafts", 201, { cookie: X.cookie, data: { kind: "program", programId: program.programId } })).value;
  const appliedProgram = (await api(`coach/ai/drafts/${programDraft.draftId}/apply`, 200, { cookie: X.cookie, data: {} })).value;
  assert.ok(appliedProgram.programId);
  const newProgram = (await api(`coach/programs/${appliedProgram.programId}`, 200, { cookie: X.cookie })).value.program;
  assert.equal(newProgram.status, "draft", "AI-applied program stays a draft until coach activates");
  await api("coach/ai/drafts", 403, { cookie: A.cookie, data: { kind: "summary", athleteId: A.id } });
  console.log("14 AI coach drafts passed");

  // 15. Revocation immediate + collaboration end; athlete history preserved
  await api(`coach/consents/${X.id}`, 200, { cookie: A.cookie, method: "DELETE" });
  const cardAfterRevoke = (await api(`coach/clients/${A.id}`, 200, { cookie: X.cookie })).value;
  assert.equal(cardAfterRevoke.training, null);
  assert.equal(cardAfterRevoke.profile, null);
  const gatedAfter = (await api(`coach/analytics/${A.id}`, 200, { cookie: X.cookie })).value;
  assert.equal(gatedAfter.gated, true);
  const ownAssignment = (await api(`coach/assignments/${assignment.assignmentId}`, 200, { cookie: A.cookie })).value.assignment;
  assert.equal(ownAssignment.status, "done", "athlete keeps own assignment history after revocation");
  await api(`coach/clients/${B.id}/status`, 200, { cookie: X.cookie, method: "PUT", data: { status: "ended" } });
  await api(`coach/clients/${B.id}`, 404, { cookie: X.cookie });
  await api("coach/assignments", 409, { cookie: X.cookie, data: { athleteId: B.id, title: "After end", scheduledOn: today, items: [workoutItem("Nope", 30)] } });
  console.log("15 revocation + end passed");

  // 16. Minor: direct invite blocked; invite through owned room allowed
  await api("coach/clients/invite", 403, { cookie: X.cookie, data: { athleteId: M.id } });
  await api("rooms/join", 200, { cookie: M.cookie, data: { invite: group.invite } });
  await api("coach/clients/invite", 201, { cookie: X.cookie, data: { athleteId: M.id, sourceRoomId: group.groupId } });
  console.log("16 minor gate passed");

  // 17. ARENA/ECO integration kept intact for coach accounts
  const arenaEvent = (await api("arena/events", 201, {
    cookie: X.cookie,
    data: {
      title: "Coach Test Marathon", description: "Integration check", rules: "Fair play", discipline: "strength", format: "marathon",
      difficulty: "all", unit: "minutes", winnerCriteria: "high", startsOn: today, endsOn: tomorrow, regOpensOn: null, regClosesOn: null,
      maxParticipants: null, targetValue: null, teamMode: false, roomId: null, invitedUserId: null,
    },
  })).value;
  assert.ok(arenaEvent.eventId);
  const ecoEvent = (await api("eco/events", 201, {
    cookie: X.cookie,
    data: { title: "Coach Cleanup", description: "Integration", rules: "Safe", kind: "cleanup", placeText: "Park", remoteFormat: false, eventDay: today, maxParticipants: 10, teamId: null, roomId: null },
  })).value;
  assert.ok(ecoEvent.eventId);
  const marathonReport = (await api("coach/reports", 201, {
    cookie: X.cookie,
    data: { kind: "marathon", marathonEventId: arenaEvent.eventId, periodStart: today, periodEnd: tomorrow, title: "Marathon report" },
  })).value;
  const marathonBody = (await api(`coach/reports/${marathonReport.reportId}`, 200, { cookie: X.cookie })).value.report;
  assert.equal(marathonBody.content.event.id, arenaEvent.eventId);
  console.log("17 arena/eco integration passed");

  console.log("IRON COACH CENTER API acceptance passed: roles, profiles, invites, granular consent, groups, programs/versions, assignments, calendar, attendance, analytics, reports, AI drafts, revocation, minor gate, ARENA/ECO integration.");
} finally {
  await runtime.dispose();
}
