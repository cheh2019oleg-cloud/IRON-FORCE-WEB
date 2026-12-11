// COACH CENTER 1.0.0 sidecar. Mounted at /api/v1/coach/* before the legacy
// handlers; the legacy GET/PUT /api/v1/coach/profile (specialty/bio with
// Sync V2) passes through untouched. Existing IRON ROOM tables
// (rooms, room_members, room_sessions, room_attendance,
// room_coach_consents), legacy training_plans/plan_assignments and
// training/guidance (IRON AI coach mode) are reused, not replaced.
// Server rules: professional coach functions require role=coach; athlete
// consent is granular (profile|training|body|recovery|attendance), granted
// and revoked by the athlete and enforced on every read; ended collaborations
// lose coach access (404); athlete progress photos
// (athlete_measurements.photo_data) are never selected; assignments are
// snapshots — athletes and IRON AI cannot edit items, coach edits after
// completion never rewrite recorded results; IRON AI drafts are always
// drafts until the coach explicitly applies them; minors (from
// ai_profiles.birth_year) can only be invited into a coach relationship
// through a coach-owned room they belong to; unknown birth year is flagged
// (ageUnknown) instead of silently assumed adult for junior contexts.
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const consentCategories = ["profile", "training", "body", "recovery", "attendance"];
const clientStatuses = ["invited", "requested", "active", "paused", "archived", "ended"];
const programKinds = ["single", "weekly", "days30", "days60", "days90", "custom", "recovery", "bodyweight", "zero_equipment"];
const programKindDays = { single: 1, weekly: 7, days30: 30, days60: 60, days90: 90, recovery: 30, bodyweight: 30, zero_equipment: 30 };
const programStatuses = ["draft", "active", "paused", "finished", "archived"];
const assignmentStatuses = ["planned", "received", "started", "done", "partial", "missed", "rescheduled", "cancelled"];
const resultStatuses = ["received", "started", "done", "partial", "missed", "rescheduled", "cancelled"];
const attendanceStatuses = ["present", "absent", "late", "rescheduled", "cancelled", "self_done"];
const calendarKinds = ["session", "group", "online", "consultation", "client_training", "marathon", "sport_event", "eco_event", "personal"];
const reportKinds = ["workout", "weekly", "monthly", "program", "athlete", "group", "marathon", "attendance"];
const exercisePattern = /^[a-z0-9][a-z0-9-]{1,59}$/;
const photoPattern = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
}
function fail(error, status) { return json({ error }, status); }
function text(value) { return typeof value === "string" ? value.trim() : ""; }
function isUuid(v) { return typeof v === "string" && uuidPattern.test(v); }
function whole(value, min, max) { return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max; }
function dayOk(value) { return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value; }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function daysAgoStr(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); }
function dayPlusStr(n) { return daysAgoStr(-n); }
function dayTs(day) { return Date.parse(day + "T00:00:00Z"); }
function pageLimit(url) {
  const raw = Number(url.searchParams.get("limit"));
  if (!Number.isFinite(raw) || raw <= 0) return 20;
  return Math.min(50, Math.max(1, Math.floor(raw)));
}
async function limited(db, user, action, max) {
  const now = Date.now();
  const row = await db.prepare(`INSERT INTO coach_limits VALUES (?,1,?) ON CONFLICT(bucket)
    DO UPDATE SET n=CASE WHEN reset_at<=? THEN 1 ELSE n+1 END,
    reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING n`)
    .bind(`${user}:${action}`, now + 60000, now, now, now + 60000).first();
  return !!row && row.n <= max;
}
async function notify(db, recipient, actor, type, targetType, targetId) {
  if (!recipient || recipient === actor) return;
  const pref = await db.prepare("SELECT notify_results FROM coach_center_profiles WHERE user_id=?").bind(recipient).first();
  if (pref && pref.notify_results === 0) return;
  await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
    .bind(crypto.randomUUID(), recipient, actor, type, targetType, targetId, Date.now()).run();
}
async function isSuspended(db, userId) {
  const row = await db.prepare("SELECT 1 FROM account_suspensions WHERE user_id=?").bind(userId).first();
  return !!row;
}
async function ageInfo(db, userId) {
  const row = await db.prepare("SELECT birth_year FROM ai_profiles WHERE user_id=?").bind(userId).first();
  const birthYear = row?.birth_year ?? null;
  if (!birthYear) return { birthYear: null, ageGroup: "unknown", isMinor: false, ageUnknown: true };
  const age = new Date().getUTCFullYear() - birthYear;
  return { birthYear, ageGroup: age < 18 ? "minor" : "adult", isMinor: age < 18, ageUnknown: false };
}
function parseJsonArray(raw) {
  try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
function cleanStringList(input, maxItems, maxLen) {
  if (!Array.isArray(input) || input.length > maxItems) return null;
  const out = input.map((v) => text(v).slice(0, maxLen));
  if (out.some((v) => !v)) return null;
  return out;
}
async function consentRow(db, coachId, athleteId) {
  return await db.prepare("SELECT categories,granted_at,revoked_at FROM coach_client_consents WHERE coach_id=? AND athlete_id=?")
    .bind(coachId, athleteId).first();
}
async function consentCategoriesFor(db, coachId, athleteId) {
  const row = await consentRow(db, coachId, athleteId);
  if (!row || row.revoked_at) return { categories: [], grantedAt: null };
  return { categories: parseJsonArray(row.categories).filter((c) => consentCategories.includes(c)), grantedAt: row.granted_at };
}
async function clientRow(db, coachId, athleteId) {
  return await db.prepare(`SELECT c.coach_id coachId,c.athlete_id athleteId,c.status,c.source_room_id sourceRoomId,c.notes,
    c.created_at createdAt,c.updated_at updatedAt,u.name,u.role FROM coach_clients c JOIN users u ON u.id=c.athlete_id
    WHERE c.coach_id=? AND c.athlete_id=?`).bind(coachId, athleteId).first();
}
function coachCanSeeClient(row) {
  return !!row && ["active", "paused", "archived"].includes(row.status);
}
async function roomMember(db, roomId, userId) {
  if (!roomId) return false;
  const row = await db.prepare("SELECT 1 FROM room_members WHERE room_id=? AND user_id=?").bind(roomId, userId).first();
  return !!row;
}
async function ownsRoom(db, roomId, coachId) {
  if (!roomId) return false;
  const row = await db.prepare("SELECT 1 FROM rooms WHERE id=? AND owner_id=?").bind(roomId, coachId).first();
  return !!row;
}
async function athleteInCoachRoom(db, coachId, athleteId) {
  const row = await db.prepare(`SELECT r.id FROM rooms r JOIN room_members m ON m.room_id=r.id
    WHERE r.owner_id=? AND m.user_id=? LIMIT 1`).bind(coachId, athleteId).first();
  return row?.id ?? null;
}
function exerciseEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const exercise = text(raw.exercise);
  if (!exercisePattern.test(exercise)) return null;
  const sets = raw.sets === undefined ? 1 : raw.sets;
  const reps = raw.reps === undefined ? 0 : raw.reps;
  const durationSec = raw.durationSec === undefined ? 0 : raw.durationSec;
  if (!whole(sets, 1, 20) || !whole(reps, 0, 500) || !whole(durationSec, 0, 7200)) return null;
  let weightGrams = 0;
  if (raw.weightGrams !== undefined) {
    if (!whole(raw.weightGrams, 0, 1000000)) return null;
    weightGrams = raw.weightGrams;
  } else if (raw.weightKg !== undefined) {
    if (typeof raw.weightKg !== "number" || !Number.isFinite(raw.weightKg) || raw.weightKg < 0 || raw.weightKg > 1000) return null;
    weightGrams = Math.round(raw.weightKg * 1000);
  }
  const restSec = raw.restSec === undefined ? 60 : raw.restSec;
  if (!whole(restSec, 0, 1800)) return null;
  const intensity = text(raw.intensity) || "medium";
  if (!["low", "medium", "high"].includes(intensity)) return null;
  const alternative = raw.alternative === undefined || raw.alternative === null || raw.alternative === "" ? null : text(raw.alternative);
  if (alternative !== null && !exercisePattern.test(alternative)) return null;
  return {
    exercise, sets, reps, weightGrams, durationSec, restSec, intensity,
    order: whole(raw.order, 0, 10000) ? raw.order : 0,
    circuit: raw.circuit === true,
    alternative,
    notes: text(raw.notes).slice(0, 200),
    warnings: text(raw.warnings).slice(0, 200),
  };
}
function exerciseList(raw, max) {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > max) return null;
  const out = [];
  for (const item of raw) { const e = exerciseEntry(item); if (!e) return null; out.push(e); }
  return out;
}
function parseItems(raw) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 30) return null;
  const out = [];
  for (const w of raw) {
    if (!w || typeof w !== "object") return null;
    const title = text(w.title);
    if (title.length < 2 || title.length > 120 || text(w.goal).length > 200 || text(w.notes).length > 500) return null;
    const warmup = exerciseList(w.warmup, 10);
    const main = exerciseList(w.main, 50);
    const cooldown = exerciseList(w.cooldown, 10);
    if (warmup === null || !main || main.length < 1 || cooldown === null) return null;
    let plannedMinutes = 30;
    if (w.plannedMinutes !== undefined) {
      if (!whole(w.plannedMinutes, 1, 600)) return null;
      plannedMinutes = w.plannedMinutes;
    } else {
      const secs = main.reduce((s, e) => s + (e.durationSec > 0 ? e.durationSec * e.sets : e.sets * (e.reps * 3 + e.restSec)), 0);
      plannedMinutes = Math.max(5, Math.min(600, Math.round(secs / 60) || 30));
    }
    out.push({
      title, goal: text(w.goal), warmup, main, cooldown,
      circuit: w.circuit === true, plannedMinutes, notes: text(w.notes),
    });
  }
  return out;
}
function plannedMinutesOf(items) {
  return parseJsonArray(JSON.stringify(items)).reduce((s, w) => s + (w.plannedMinutes ?? 30), 0);
}
function serializeItems(items) { return JSON.stringify(items); }
function withItems(row) {
  if (!row) return row;
  return { ...row, items: parseJsonArray(row.items) };
}
async function snapshotProgram(db, program, now) {
  const snapshot = {
    title: program.title, kind: program.kind, durationDays: program.duration_days ?? program.durationDays,
    goal: program.goal ?? "", items: typeof program.items === "string" ? parseJsonArray(program.items) : program.items,
    status: program.status,
  };
  await db.prepare("INSERT INTO coach_program_versions (id,program_id,version,snapshot,created_at) VALUES (?,?,?,?,?) ON CONFLICT(program_id,version) DO NOTHING")
    .bind(crypto.randomUUID(), program.id, program.version, JSON.stringify(snapshot), now).run();
}
async function recomputeAssignmentStatus(db, assignmentId) {
  const assignment = await db.prepare("SELECT status FROM coach_assignments WHERE id=?").bind(assignmentId).first();
  if (!assignment || assignment.status === "cancelled") return;
  const { results } = await db.prepare("SELECT status FROM coach_assignment_results WHERE assignment_id=?").bind(assignmentId).all();
  if (!results.length) return;
  let status = "planned";
  if (results.every((r) => r.status === "done")) status = "done";
  else if (results.every((r) => ["done", "partial", "missed", "cancelled"].includes(r.status)) && results.some((r) => ["done", "partial"].includes(r.status))) status = "partial";
  else if (results.some((r) => r.status === "started")) status = "started";
  else if (results.some((r) => r.status === "received" || r.status === "rescheduled")) status = "received";
  else if (results.every((r) => r.status === "missed")) status = "missed";
  await db.prepare("UPDATE coach_assignments SET status=?,updated_at=? WHERE id=?").bind(status, Date.now(), assignmentId).run();
}
async function assignmentView(db, row) {
  if (!row) return null;
  const { results } = await db.prepare(`SELECT r.athlete_id athleteId,u.name athleteName,r.status,r.workout_id workoutId,
    r.actual_minutes actualMinutes,r.rpe,r.difficulty,r.note,r.coach_feedback coachFeedback,r.updated_at updatedAt
    FROM coach_assignment_results r JOIN users u ON u.id=r.athlete_id WHERE r.assignment_id=? ORDER BY u.name,r.athlete_id`).bind(row.id).all();
  return { ...withItems(row), results, plannedMinutes: plannedMinutesOf(parseJsonArray(row.items)) };
}
async function athleteAnalytics(db, coachId, athleteId, days) {
  const { categories, grantedAt } = await consentCategoriesFor(db, coachId, athleteId);
  const sinceDay = daysAgoStr(days - 1);
  const sinceTs = grantedAt ?? 0;
  const [totals, byDay, setsAgg, prRows, rpeRow, assignRows] = await db.batch([
    db.prepare(`SELECT COUNT(*) sessions,COALESCE(SUM(minutes),0) minutes,COUNT(DISTINCT completed_on) activeDays
      FROM workouts WHERE user_id=? AND completed_on>=? AND created_at>=?`).bind(athleteId, sinceDay, sinceTs),
    db.prepare(`SELECT completed_on day,COUNT(*) sessions,COALESCE(SUM(minutes),0) minutes FROM workouts
      WHERE user_id=? AND completed_on>=? AND created_at>=? GROUP BY completed_on ORDER BY completed_on`).bind(athleteId, sinceDay, sinceTs),
    db.prepare(`SELECT COUNT(*) sets,COALESCE(SUM(s.reps),0) reps,COALESCE(MAX(s.weight_grams),0) maxWeightGrams
      FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? AND w.completed_on>=? AND w.created_at>=?`).bind(athleteId, sinceDay, sinceTs),
    db.prepare(`SELECT s.exercise_id exerciseId,MAX(s.weight_grams) maxWeightGrams,MAX(s.reps) maxReps,COUNT(*) sets
      FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? AND w.created_at>=?
      GROUP BY s.exercise_id ORDER BY maxWeightGrams DESC,maxReps DESC LIMIT 20`).bind(athleteId, sinceTs),
    db.prepare(`SELECT AVG(rpe) avgRpe FROM workouts WHERE user_id=? AND rpe IS NOT NULL AND completed_on>=? AND created_at>=?`).bind(athleteId, sinceDay, sinceTs),
    db.prepare(`SELECT a.status,COUNT(*) n FROM coach_assignments a WHERE a.coach_id=? AND a.athlete_id=? AND a.scheduled_on>=? GROUP BY a.status`).bind(coachId, athleteId, sinceDay),
  ]);
  const diffRow = await db.prepare(`SELECT AVG(difficulty) avgDifficulty,COALESCE(SUM(actual_minutes),0) actualMinutes
    FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id
    WHERE a.coach_id=? AND r.athlete_id=? AND r.updated_at>=?`).bind(coachId, athleteId, dayTs(sinceDay)).first();
  const plannedAssignments = await db.prepare(`SELECT items FROM coach_assignments WHERE coach_id=? AND athlete_id=? AND scheduled_on>=?`)
    .bind(coachId, athleteId, sinceDay).all();
  const plannedMinutes = plannedAssignments.results.reduce((s, r) => s + plannedMinutesOf(parseJsonArray(r.items)), 0);
  const assignMap = Object.fromEntries(assignRows.results.map((r) => [r.status, r.n]));
  const planned = Object.values(assignMap).reduce((s, n) => s + n, 0);
  const doneish = (assignMap.done ?? 0) + (assignMap.partial ?? 0);
  let recovery = null;
  if (categories.includes("recovery")) {
    recovery = await db.prepare(`SELECT COUNT(*) checkins,AVG(wellbeing) avgWellbeing,AVG(sleep_minutes) avgSleepMinutes,AVG(soreness) avgSoreness
      FROM ai_checkins WHERE user_id=? AND day>=?`).bind(athleteId, sinceDay).first();
  }
  let body = null;
  if (categories.includes("body")) {
    const rows = await db.prepare(`SELECT day,weight_g weightG,waist_mm waistMm,chest_mm chestMm,hips_mm hipsMm
      FROM athlete_measurements WHERE user_id=? ORDER BY day DESC,id DESC LIMIT 10`).bind(athleteId).all();
    body = { latest: rows.results[0] ?? null, recent: rows.results };
  }
  return {
    rangeDays: days,
    sessions: totals.results[0].sessions, minutes: totals.results[0].minutes,
    activeDays: totals.results[0].activeDays,
    regularity: days > 0 ? totals.results[0].activeDays / days : 0,
    byDay: byDay.results,
    sets: setsAgg.results[0],
    personalRecords: prRows.results,
    avgRpe: rpeRow.results[0].avgRpe,
    avgDifficulty: diffRow?.avgDifficulty ?? null,
    assignments: { planned, done: assignMap.done ?? 0, partial: assignMap.partial ?? 0, missed: assignMap.missed ?? 0, completionPct: planned ? Math.round((doneish / planned) * 100) : null },
    planVsActual: { plannedMinutes, actualMinutes: diffRow?.actualMinutes ?? 0 },
    recovery, body,
  };
}
async function coachInsights(db, coachId, onlyAthleteId = null) {
  const insights = [];
  const clients = (await db.prepare(`SELECT athlete_id athleteId FROM coach_clients WHERE coach_id=? AND status IN ('active','paused') ${onlyAthleteId ? "AND athlete_id=?" : ""}`)
    .bind(...(onlyAthleteId ? [coachId, onlyAthleteId] : [coachId])).all()).results;
  const weekAgo = daysAgoStr(6);
  const prevWeekStart = daysAgoStr(13);
  for (const { athleteId } of clients) {
    const { categories, grantedAt } = await consentCategoriesFor(db, coachId, athleteId);
    const overdue = await db.prepare(`SELECT COUNT(*) n FROM coach_assignments WHERE coach_id=? AND athlete_id=? AND scheduled_on<? AND status IN ('planned','received','started')`)
      .bind(coachId, athleteId, todayStr()).first();
    if (overdue.n > 0) insights.push({ code: "overdue_planned", athleteId, value: overdue.n });
    const missed = await db.prepare(`SELECT COUNT(*) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id
      WHERE a.coach_id=? AND r.athlete_id=? AND r.status='missed' AND r.updated_at>=?`).bind(coachId, athleteId, Date.now() - 14 * 864e5).first();
    if (missed.n >= 2) insights.push({ code: "missed_recent", athleteId, value: missed.n });
    const upcoming = await db.prepare(`SELECT COUNT(*) n FROM coach_assignments WHERE coach_id=? AND athlete_id=? AND scheduled_on BETWEEN ? AND ? AND status IN ('planned','received','started')`)
      .bind(coachId, athleteId, todayStr(), dayPlusStr(7)).first();
    if (upcoming.n === 0) insights.push({ code: "no_sessions_scheduled_next7", athleteId, value: 0 });
    if (categories.includes("training")) {
      const sinceTs = grantedAt ?? 0;
      const [recent, previous] = await db.batch([
        db.prepare(`SELECT COALESCE(SUM(minutes),0) minutes,COUNT(*) sessions FROM workouts WHERE user_id=? AND completed_on>=? AND created_at>=?`).bind(athleteId, weekAgo, sinceTs),
        db.prepare(`SELECT COALESCE(SUM(minutes),0) minutes,COUNT(*) sessions FROM workouts WHERE user_id=? AND completed_on>=? AND completed_on<? AND created_at>=?`).bind(athleteId, prevWeekStart, weekAgo, sinceTs),
      ]);
      const r = recent.results[0], p = previous.results[0];
      if (p.minutes > 0 && r.minutes > p.minutes * 1.5) insights.push({ code: "load_spike", athleteId, value: { recentMinutes: r.minutes, previousMinutes: p.minutes } });
      if (p.sessions >= 3 && r.sessions < p.sessions * 0.5) insights.push({ code: "regularity_drop", athleteId, value: { recentSessions: r.sessions, previousSessions: p.sessions } });
      const assign = await db.prepare(`SELECT COUNT(*) planned,SUM(CASE WHEN status IN ('done','partial') THEN 1 ELSE 0 END) doneish
        FROM coach_assignments WHERE coach_id=? AND athlete_id=? AND scheduled_on>=?`).bind(coachId, athleteId, daysAgoStr(29)).first();
      if (assign.planned >= 4 && assign.doneish !== null && assign.planned > 0 && (assign.doneish / assign.planned) < 0.6)
        insights.push({ code: "completion_low", athleteId, value: { planned: assign.planned, doneish: assign.doneish } });
    }
    if (categories.includes("recovery")) {
      const rec = await db.prepare(`SELECT AVG(wellbeing) avgWellbeing FROM ai_checkins WHERE user_id=? AND day>=?`).bind(athleteId, weekAgo).first();
      if (rec.avgWellbeing !== null && rec.avgWellbeing <= 2) insights.push({ code: "recovery_low", athleteId, value: rec.avgWellbeing });
    }
  }
  return insights;
}

export async function coachRoute(context, url) {
  const { db, account, path, method, read } = context;
  if (!path.startsWith("/api/v1/coach/")) return null;
  // Legacy GET/PUT /api/v1/coach/profile (Sync V2 coachProfile) stays untouched.
  if (path === "/api/v1/coach/profile") return null;
  if (!account) return fail("unauthorized", 401);
  const me = account.id;
  const role = account.role;
  const isCoach = role === "coach";
  const suspended = await isSuspended(db, me);
  const coachOnly = async () => {
    if (!isCoach) return fail("role", 403);
    if (suspended) return fail("role", 403);
    return null;
  };

  // ---------- Center profile ----------
  if (path === "/api/v1/coach/center-profile" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const [base, ext] = await db.batch([
      db.prepare("SELECT specialty,bio FROM coach_profiles WHERE user_id=?").bind(me),
      db.prepare(`SELECT photo_data photoData,directions,experience_years experienceYears,education,qualification,certificates,
        formats,accepting_clients acceptingClients,contact_email contactEmail,contact_phone contactPhone,notify_results notifyResults,updated_at updatedAt
        FROM coach_center_profiles WHERE user_id=?`).bind(me),
    ]);
    const e = ext.results[0];
    return json({
      profile: {
        specialty: base.results[0]?.specialty ?? "", bio: base.results[0]?.bio ?? "",
        photoData: e?.photoData ?? null,
        directions: parseJsonArray(e?.directions), experienceYears: e?.experienceYears ?? 0,
        education: e?.education ?? "", qualification: e?.qualification ?? "", certificates: e?.certificates ?? "",
        formats: parseJsonArray(e?.formats), acceptingClients: (e?.acceptingClients ?? 1) === 1,
        contactEmail: e?.contactEmail ?? "", contactPhone: e?.contactPhone ?? "",
        notifyResults: (e?.notifyResults ?? 1) === 1, updatedAt: e?.updatedAt ?? null,
      },
    });
  }
  if (path === "/api/v1/coach/center-profile" && method === "PUT") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const input = await read();
    const directions = input.directions === undefined ? undefined : cleanStringList(input.directions, 30, 40);
    const formats = input.formats === undefined ? undefined : cleanStringList(input.formats, 20, 40);
    if (directions === null || formats === null) return fail("invalid", 400);
    const photo = input.photoData === undefined ? undefined : input.photoData;
    if (photo !== undefined && photo !== null && (typeof photo !== "string" || photo.length > 262144 || !photoPattern.test(photo))) return fail("invalid", 400);
    const experienceYears = input.experienceYears === undefined ? undefined : input.experienceYears;
    if (experienceYears !== undefined && !whole(experienceYears, 0, 80)) return fail("invalid", 400);
    const existing = await db.prepare("SELECT * FROM coach_center_profiles WHERE user_id=?").bind(me).first();
    const email = input.contactEmail === undefined ? undefined : text(input.contactEmail).slice(0, 120);
    if (email !== undefined && email !== "" && !/^[^@\s]+@[^@\s]+$/.test(email)) return fail("invalid", 400);
    const now = Date.now();
    await db.prepare(`INSERT INTO coach_center_profiles
        (user_id,photo_data,directions,experience_years,education,qualification,certificates,formats,accepting_clients,contact_email,contact_phone,notify_results,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET photo_data=excluded.photo_data,directions=excluded.directions,
        experience_years=excluded.experience_years,education=excluded.education,qualification=excluded.qualification,
        certificates=excluded.certificates,formats=excluded.formats,accepting_clients=excluded.accepting_clients,
        contact_email=excluded.contact_email,contact_phone=excluded.contact_phone,notify_results=excluded.notify_results,updated_at=excluded.updated_at`)
      .bind(me,
        photo === undefined ? (existing?.photo_data ?? null) : photo,
        JSON.stringify(directions ?? parseJsonArray(existing?.directions)),
        experienceYears ?? existing?.experience_years ?? 0,
        input.education === undefined ? (existing?.education ?? "") : text(input.education).slice(0, 200),
        input.qualification === undefined ? (existing?.qualification ?? "") : text(input.qualification).slice(0, 200),
        input.certificates === undefined ? (existing?.certificates ?? "") : text(input.certificates).slice(0, 500),
        JSON.stringify(formats ?? parseJsonArray(existing?.formats)),
        input.acceptingClients === undefined ? (existing?.accepting_clients ?? 1) : (input.acceptingClients ? 1 : 0),
        email ?? existing?.contact_email ?? "",
        input.contactPhone === undefined ? (existing?.contact_phone ?? "") : text(input.contactPhone).slice(0, 40),
        input.notifyResults === undefined ? (existing?.notify_results ?? 1) : (input.notifyResults ? 1 : 0),
        now).run();
    return json({ ok: true });
  }
  const publicMatch = path.match(/^\/api\/v1\/coach\/public\/([0-9a-f-]{36})$/);
  if (publicMatch && method === "GET") {
    const coachId = publicMatch[1];
    const [user, base, ext] = await db.batch([
      db.prepare("SELECT id,name,role FROM users WHERE id=?").bind(coachId),
      db.prepare("SELECT specialty,bio FROM coach_profiles WHERE user_id=?").bind(coachId),
      db.prepare(`SELECT CASE WHEN photo_data IS NOT NULL THEN 1 ELSE 0 END hasPhoto,directions,experience_years experienceYears,
        education,qualification,certificates,formats,accepting_clients acceptingClients FROM coach_center_profiles WHERE user_id=?`).bind(coachId),
    ]);
    const u = user.results[0];
    if (!u || u.role !== "coach") return fail("missing", 404);
    const room = await db.prepare("SELECT id,title FROM rooms WHERE owner_id=? ORDER BY title,id LIMIT 1").bind(coachId).first();
    const e = ext.results[0];
    return json({
      publicProfile: {
        name: u.name, specialty: base.results[0]?.specialty ?? "", bio: base.results[0]?.bio ?? "",
        hasPhoto: (e?.hasPhoto ?? 0) === 1, directions: parseJsonArray(e?.directions),
        experienceYears: e?.experienceYears ?? 0, education: e?.education ?? "",
        qualification: e?.qualification ?? "", certificates: e?.certificates ?? "",
        formats: parseJsonArray(e?.formats), acceptingClients: (e?.acceptingClients ?? 1) === 1,
        room: room ?? null, verified: false,
      },
    });
  }

  // ---------- Overview ----------
  if (path === "/api/v1/coach/overview" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const dayStart = dayTs(todayStr()), dayEnd = dayStart + 864e5;
    const [clientsRow, groupsRow, todayCal, todayRoom, overdueRow, newReportsRow, requestsRow, unreadRow, weekCreated, weekDone, attStats, marathons, competitions] = await db.batch([
      db.prepare("SELECT COUNT(*) n FROM coach_clients WHERE coach_id=? AND status IN ('active','paused')").bind(me),
      db.prepare(`SELECT COUNT(*) n FROM rooms r WHERE r.owner_id=? AND NOT EXISTS(SELECT 1 FROM coach_room_meta m WHERE m.room_id=r.id AND m.archived=1)`).bind(me),
      db.prepare("SELECT COUNT(*) n FROM coach_calendar_events WHERE coach_id=? AND starts_at>=? AND starts_at<? AND cancelled_at IS NULL").bind(me, dayStart, dayEnd),
      db.prepare(`SELECT COUNT(*) n FROM room_sessions s JOIN rooms r ON r.id=s.room_id WHERE r.owner_id=? AND s.starts_at>=? AND s.starts_at<? AND s.cancelled_at IS NULL`).bind(me, dayStart, dayEnd),
      db.prepare("SELECT COUNT(*) n FROM coach_assignments WHERE coach_id=? AND scheduled_on<? AND status IN ('planned','received','started')").bind(me, todayStr()),
      db.prepare(`SELECT COUNT(*) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id
        WHERE a.coach_id=? AND r.status IN ('done','partial') AND r.updated_at>=?`).bind(me, Date.now() - 7 * 864e5),
      db.prepare("SELECT COUNT(*) n FROM coach_clients WHERE coach_id=? AND status='requested'").bind(me),
      db.prepare("SELECT COUNT(*) n FROM social_notifications WHERE user_id=? AND read_at IS NULL").bind(me),
      db.prepare("SELECT COUNT(*) n FROM coach_assignments WHERE coach_id=? AND created_at>=?").bind(me, Date.now() - 7 * 864e5),
      db.prepare(`SELECT COUNT(*) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id
        WHERE a.coach_id=? AND r.status IN ('done','partial') AND r.updated_at>=?`).bind(me, Date.now() - 7 * 864e5),
      db.prepare("SELECT status,COUNT(*) n FROM coach_attendance WHERE coach_id=? AND recorded_at>=? GROUP BY status").bind(me, Date.now() - 30 * 864e5),
      db.prepare("SELECT COUNT(*) n FROM arena_events WHERE owner_id=? AND format='marathon' AND status IN ('registration','active')").bind(me),
      db.prepare("SELECT COUNT(*) n FROM arena_events WHERE owner_id=? AND status IN ('registration','active')").bind(me),
    ]);
    const upcoming = (await db.prepare(`SELECT id,title,kind,starts_at startsAt,ends_at endsAt,athlete_id athleteId,room_id roomId
      FROM coach_calendar_events WHERE coach_id=? AND cancelled_at IS NULL AND starts_at>=? ORDER BY starts_at,id LIMIT 5`).bind(me, Date.now()).all()).results;
    const attMap = Object.fromEntries(attStats.results.map((r) => [r.status, r.n]));
    const attTotal = Object.values(attMap).reduce((s, n) => s + n, 0);
    return json({
      counts: {
        activeClients: clientsRow.results[0].n, groups: groupsRow.results[0].n,
        todaySessions: todayCal.results[0].n + todayRoom.results[0].n,
        overdueAssignments: overdueRow.results[0].n,
        newReports: newReportsRow.results[0].n,
        joinRequests: requestsRow.results[0].n,
        unreadNotifications: unreadRow.results[0].n,
        activeMarathons: marathons.results[0].n, activeCompetitions: competitions.results[0].n,
      },
      upcomingSessions: upcoming,
      workStats: {
        assignmentsCreated7d: weekCreated.results[0].n, completions7d: weekDone.results[0].n,
        attendance30d: attMap, attendanceRate30d: attTotal ? Math.round(((attMap.present ?? 0) + (attMap.late ?? 0)) / attTotal * 100) : null,
      },
      aiRecommendations: await coachInsights(db, me),
      quickActions: ["add_athlete", "create_program", "assign_workout", "schedule_session", "create_group", "create_marathon", "open_room", "make_report"],
    });
  }

  // ---------- Consents (athlete-owned) ----------
  if (path === "/api/v1/coach/consents/mine" && method === "GET") {
    if (role !== "athlete") return fail("role", 403);
    const { results } = await db.prepare(`SELECT c.coach_id coachId,u.name coachName,c.categories,c.granted_at grantedAt,c.revoked_at revokedAt
      FROM coach_client_consents c JOIN users u ON u.id=c.coach_id WHERE c.athlete_id=? ORDER BY u.name,c.coach_id`).bind(me).all();
    return json({ consents: results.map((r) => ({ ...r, categories: parseJsonArray(r.categories) })) });
  }
  if (path === "/api/v1/coach/consents" && method === "POST") {
    if (role !== "athlete") return fail("role", 403);
    if (suspended) return fail("role", 403);
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const input = await read();
    const coachId = text(input.coachId);
    if (!isUuid(coachId)) return fail("invalid", 400);
    const categories = cleanStringList(input.categories, 10, 20);
    if (!categories || !categories.length || categories.some((c) => !consentCategories.includes(c))) return fail("invalid", 400);
    const rel = await db.prepare("SELECT status FROM coach_clients WHERE coach_id=? AND athlete_id=?").bind(coachId, me).first();
    const roomId = await athleteInCoachRoom(db, coachId, me);
    if ((!rel || rel.status === "ended") && !roomId) return fail("missing", 404);
    const now = Date.now();
    await db.prepare(`INSERT INTO coach_client_consents (coach_id,athlete_id,categories,granted_at,revoked_at) VALUES (?,?,?,?,NULL)
      ON CONFLICT(coach_id,athlete_id) DO UPDATE SET categories=excluded.categories,granted_at=excluded.granted_at,revoked_at=NULL`)
      .bind(coachId, me, JSON.stringify([...new Set(categories)]), now).run();
    await notify(db, coachId, me, "event", "coach_consent", me);
    return json({ ok: true, categories: [...new Set(categories)] });
  }
  const consentRevoke = path.match(/^\/api\/v1\/coach\/consents\/([0-9a-f-]{36})$/);
  if (consentRevoke && method === "DELETE") {
    if (role !== "athlete") return fail("role", 403);
    const coachId = consentRevoke[1];
    const result = await db.prepare("UPDATE coach_client_consents SET revoked_at=?,categories='[]' WHERE coach_id=? AND athlete_id=? AND revoked_at IS NULL")
      .bind(Date.now(), coachId, me).run();
    if (!result.meta.changes) return fail("missing", 404);
    await notify(db, coachId, me, "event", "coach_consent", me);
    return json({ ok: true });
  }

  // ---------- Clients ----------
  if (path === "/api/v1/coach/clients/request" && method === "POST") {
    if (role !== "athlete") return fail("role", 403);
    if (suspended) return fail("role", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const coachId = text(input.coachId);
    if (!isUuid(coachId)) return fail("invalid", 400);
    const coach = await db.prepare("SELECT id,role FROM users WHERE id=?").bind(coachId).first();
    if (!coach || coach.role !== "coach") return fail("missing", 404);
    const existing = await clientRow(db, coachId, me);
    if (existing && existing.status !== "ended" && existing.status !== "archived") return fail("conflict", 409);
    const now = Date.now();
    if (existing) {
      await db.prepare("UPDATE coach_clients SET status='requested',updated_at=? WHERE coach_id=? AND athlete_id=?").bind(now, coachId, me).run();
    } else {
      await db.prepare("INSERT INTO coach_clients (coach_id,athlete_id,status,source_room_id,notes,created_at,updated_at) VALUES (?,?,?,NULL,'',?,?)")
        .bind(coachId, me, "requested", now, now).run();
    }
    await notify(db, coachId, me, "event", "coach_client", me);
    return json({ ok: true, status: "requested" }, 201);
  }
  if (path === "/api/v1/coach/clients/invite" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    let athleteId = text(input.athleteId || input.userId);
    const email = text(input.email).toLowerCase();
    if (!isUuid(athleteId) && email) {
      const byEmail = await db.prepare("SELECT id FROM users WHERE lower(email)=?").bind(email).first();
      athleteId = byEmail?.id ?? "";
    }
    if (!isUuid(athleteId) || athleteId === me) return fail("invalid", 400);
    const target = await db.prepare("SELECT id,name,role FROM users WHERE id=?").bind(athleteId).first();
    if (!target || target.role !== "athlete") return fail("missing", 404);
    const sourceRoomId = text(input.sourceRoomId) || null;
    if (sourceRoomId && !await ownsRoom(db, sourceRoomId, me)) return fail("missing", 404);
    const age = await ageInfo(db, athleteId);
    if (age.isMinor) {
      const memberRoom = sourceRoomId && await roomMember(db, sourceRoomId, athleteId) ? sourceRoomId : await athleteInCoachRoom(db, me, athleteId);
      if (!memberRoom) return fail("minor", 403);
    }
    const existing = await clientRow(db, me, athleteId);
    if (existing && !["ended", "archived"].includes(existing.status)) return fail("conflict", 409);
    const now = Date.now();
    if (existing) {
      await db.prepare("UPDATE coach_clients SET status='invited',source_room_id=?,updated_at=? WHERE coach_id=? AND athlete_id=?")
        .bind(sourceRoomId ?? existing.sourceRoomId ?? await athleteInCoachRoom(db, me, athleteId), now, me, athleteId).run();
    } else {
      await db.prepare("INSERT INTO coach_clients (coach_id,athlete_id,status,source_room_id,notes,created_at,updated_at) VALUES (?,?,?,?,'',?,?)")
        .bind(me, athleteId, "invited", sourceRoomId ?? await athleteInCoachRoom(db, me, athleteId), now, now).run();
    }
    await notify(db, athleteId, me, "event", "coach_invite", me);
    return json({ ok: true, status: "invited", athleteId }, 201);
  }
  if (path === "/api/v1/coach/clients" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const state = text(url.searchParams.get("state")) || "all";
    const query = text(url.searchParams.get("q")).toLowerCase();
    if (!["all", ...clientStatuses].includes(state)) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT c.athlete_id athleteId,u.name,c.status,c.created_at createdAt,c.updated_at updatedAt,
      (SELECT COUNT(*) FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id WHERE a.coach_id=c.coach_id AND r.athlete_id=c.athlete_id AND r.status IN ('done','partial')) doneCount,
      (SELECT MAX(w.completed_on) FROM workouts w WHERE w.user_id=c.athlete_id) lastWorkoutDay
      FROM coach_clients c JOIN users u ON u.id=c.athlete_id
      WHERE c.coach_id=? ${state !== "all" ? "AND c.status=?" : ""} ${query ? "AND lower(u.name) LIKE ?" : ""}
      ORDER BY c.updated_at DESC,u.name,c.athlete_id LIMIT 100`)
      .bind(me, ...(state !== "all" ? [state] : []), ...(query ? [`%${query}%`] : [])).all();
    const consents = await db.prepare("SELECT athlete_id athleteId,categories,granted_at grantedAt FROM coach_client_consents WHERE coach_id=? AND revoked_at IS NULL").bind(me).all();
    const consentMap = Object.fromEntries(consents.results.map((r) => [r.athleteId, { categories: parseJsonArray(r.categories), grantedAt: r.grantedAt }]));
    return json({ clients: results.map((r) => ({ ...r, consent: consentMap[r.athleteId] ?? { categories: [], grantedAt: null } })) });
  }
  if (path === "/api/v1/coach/clients/invited-to-me" && method === "GET") {
    if (role !== "athlete") return fail("role", 403);
    const { results } = await db.prepare(`SELECT c.coach_id coachId,u.name coachName,c.status,c.created_at createdAt
      FROM coach_clients c JOIN users u ON u.id=c.coach_id
      WHERE c.athlete_id=? AND c.status IN ('invited','requested','active','paused') ORDER BY c.updated_at DESC,u.name,c.coach_id`).bind(me).all();
    return json({ relations: results });
  }
  const clientDecide = path.match(/^\/api\/v1\/coach\/clients\/([0-9a-f-]{36})\/decide$/);
  if (clientDecide && method === "POST") {
    if (suspended) return fail("role", 403);
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const otherId = clientDecide[1];
    const decision = text((await read()).decision);
    if (!["accept", "decline"].includes(decision)) return fail("invalid", 400);
    const coachId = isCoach ? me : otherId;
    const athleteId = isCoach ? otherId : me;
    const row = await clientRow(db, coachId, athleteId);
    if (!row) return fail("missing", 404);
    let next = null;
    if (row.status === "invited") {
      if (isCoach) { if (decision !== "decline") return fail("conflict", 409); next = "ended"; }
      else next = decision === "accept" ? "active" : "ended";
    } else if (row.status === "requested") {
      if (isCoach) next = decision === "accept" ? "active" : "ended";
      else { if (decision !== "decline") return fail("conflict", 409); next = "ended"; }
    } else return fail("conflict", 409);
    await db.prepare("UPDATE coach_clients SET status=?,updated_at=? WHERE coach_id=? AND athlete_id=?").bind(next, Date.now(), coachId, athleteId).run();
    await notify(db, isCoach ? athleteId : coachId, me, "event", "coach_client", isCoach ? coachId : athleteId);
    return json({ ok: true, status: next });
  }
  const clientStatus = path.match(/^\/api\/v1\/coach\/clients\/([0-9a-f-]{36})\/status$/);
  if (clientStatus && method === "PUT") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = clientStatus[1];
    const status = text((await read()).status);
    if (!["paused", "archived", "ended", "active"].includes(status)) return fail("invalid", 400);
    const row = await clientRow(db, me, athleteId);
    if (!row) return fail("missing", 404);
    if (row.status === "invited" || row.status === "requested") return fail("conflict", 409);
    if (row.status === "ended" && status !== "active") return fail("conflict", 409);
    await db.prepare("UPDATE coach_clients SET status=?,updated_at=? WHERE coach_id=? AND athlete_id=?").bind(status, Date.now(), me, athleteId).run();
    await notify(db, athleteId, me, "event", "coach_client", me);
    return json({ ok: true, status });
  }
  const clientNotes = path.match(/^\/api\/v1\/coach\/clients\/([0-9a-f-]{36})\/notes$/);
  if (clientNotes && method === "PUT") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = clientNotes[1];
    const notes = text((await read()).notes).slice(0, 1000);
    const row = await clientRow(db, me, athleteId);
    if (!coachCanSeeClient(row)) return fail("missing", 404);
    await db.prepare("UPDATE coach_clients SET notes=?,updated_at=? WHERE coach_id=? AND athlete_id=?").bind(notes, Date.now(), me, athleteId).run();
    return json({ ok: true });
  }
  const clientCard = path.match(/^\/api\/v1\/coach\/clients\/([0-9a-f-]{36})$/);
  if (clientCard && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = clientCard[1];
    const row = await clientRow(db, me, athleteId);
    if (!coachCanSeeClient(row)) return fail("missing", 404);
    const { categories, grantedAt } = await consentCategoriesFor(db, me, athleteId);
    const has = (c) => categories.includes(c);
    const sinceTs = grantedAt ?? 0;
    let profile = null, training = null, body = null, recovery = null, attendance = null;
    if (has("profile")) {
      const [ai, athlete] = await db.batch([
        db.prepare(`SELECT goal,level,inventory,limitations,days_per_week daysPerWeek,minutes FROM ai_profiles WHERE user_id=?`).bind(athleteId),
        db.prepare(`SELECT goal,level,equipment,height_cm heightCm,target_weight_g targetWeightG,space,units FROM athlete_profiles WHERE user_id=?`).bind(athleteId),
      ]);
      profile = {
        ai: ai.results[0] ? { ...ai.results[0], inventory: parseJsonArray(ai.results[0].inventory) } : null,
        athlete: athlete.results[0] ?? null,
      };
    }
    if (has("training")) {
      const [totals, recent, weekly, records] = await db.batch([
        db.prepare(`SELECT COUNT(*) sessions,COALESCE(SUM(minutes),0) minutes FROM workouts WHERE user_id=? AND created_at>=?`).bind(athleteId, sinceTs),
        db.prepare(`SELECT id,title,minutes,completed_on completedOn,rpe,notes FROM workouts WHERE user_id=? AND created_at>=? ORDER BY completed_on DESC,created_at DESC LIMIT 10`).bind(athleteId, sinceTs),
        db.prepare(`SELECT COUNT(*) sessions,COALESCE(SUM(minutes),0) minutes FROM workouts WHERE user_id=? AND created_at>=? AND completed_on>=?`).bind(athleteId, sinceTs, daysAgoStr(27)),
        db.prepare(`SELECT s.exercise_id exerciseId,MAX(s.weight_grams) maxWeightGrams,MAX(s.reps) maxReps FROM workout_sets s
          JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? AND w.created_at>=? GROUP BY s.exercise_id ORDER BY maxWeightGrams DESC,maxReps DESC LIMIT 10`).bind(athleteId, sinceTs),
      ]);
      training = { totals: totals.results[0], last28Days: weekly.results[0], recentWorkouts: recent.results, personalRecords: records.results };
    }
    if (has("body")) {
      const rows = await db.prepare(`SELECT day,weight_g weightG,waist_mm waistMm,chest_mm chestMm,hips_mm hipsMm
        FROM athlete_measurements WHERE user_id=? ORDER BY day DESC,id DESC LIMIT 10`).bind(athleteId).all();
      body = { latest: rows.results[0] ?? null, recent: rows.results };
    }
    if (has("recovery")) {
      const agg = await db.prepare(`SELECT COUNT(*) checkins,AVG(wellbeing) avgWellbeing,AVG(sleep_minutes) avgSleepMinutes,AVG(soreness) avgSoreness,MAX(day) lastDay
        FROM ai_checkins WHERE user_id=? AND day>=?`).bind(athleteId, daysAgoStr(13)).first();
      recovery = agg;
    }
    if (has("attendance")) {
      const [mine, legacy] = await db.batch([
        db.prepare("SELECT status,COUNT(*) n FROM coach_attendance WHERE coach_id=? AND athlete_id=? GROUP BY status").bind(me, athleteId),
        db.prepare(`SELECT a.status,COUNT(*) n FROM room_attendance a JOIN room_sessions s ON s.id=a.session_id JOIN rooms r ON r.id=s.room_id
          WHERE r.owner_id=? AND a.user_id=? GROUP BY a.status`).bind(me, athleteId),
      ]);
      attendance = { coach: Object.fromEntries(mine.results.map((r) => [r.status, r.n])), room: Object.fromEntries(legacy.results.map((r) => [r.status, r.n])) };
    }
    const assignments = (await db.prepare(`SELECT id,title,scheduled_on scheduledOn,status,athlete_id athleteId,room_id roomId,program_id programId,created_at createdAt
      FROM coach_assignments WHERE coach_id=? AND athlete_id=? ORDER BY scheduled_on DESC,created_at DESC LIMIT 20`).bind(me, athleteId).all()).results;
    const age = await ageInfo(db, athleteId);
    return json({
      client: {
        id: row.athleteId, name: row.name, role: row.role, status: row.status,
        sourceRoomId: row.sourceRoomId, createdAt: row.createdAt, updatedAt: row.updatedAt,
        ageGroup: age.ageGroup, ageUnknown: age.ageUnknown,
      },
      consent: { categories, grantedAt, denied: consentCategories.filter((c) => !categories.includes(c)) },
      profile, training, body, recovery, attendance,
      assignments, notes: row.notes,
    });
  }

  // ---------- Groups (IRON ROOM reuse) ----------
  if (path === "/api/v1/coach/groups" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const { results } = await db.prepare(`SELECT r.id,r.title,r.description,r.accent,m.archived,m.direction,m.level,
      (SELECT COUNT(*) FROM room_members mm WHERE mm.room_id=r.id) memberCount,
      (SELECT COUNT(*) FROM coach_clients c WHERE c.coach_id=r.owner_id AND c.source_room_id=r.id AND c.status IN ('active','paused')) clientCount
      FROM rooms r LEFT JOIN coach_room_meta m ON m.room_id=r.id WHERE r.owner_id=? ORDER BY m.archived,r.title,r.id`).bind(me).all();
    return json({ groups: results.map((g) => ({ ...g, archived: (g.archived ?? 0) === 1 })) });
  }
  if (path === "/api/v1/coach/groups" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const title = text(input.title), description = text(input.description).slice(0, 500);
    if (title.length < 2 || title.length > 80) return fail("invalid", 400);
    const accent = ["orange", "green", "blue"].includes(input.accent) ? input.accent : "orange";
    const id = crypto.randomUUID();
    const invite = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const now = Date.now();
    await db.batch([
      db.prepare("INSERT INTO rooms (id,owner_id,title,description,invite,accent) VALUES (?,?,?,?,?,?)").bind(id, me, title, description, invite, accent),
      db.prepare("INSERT INTO coach_room_meta (room_id,archived,direction,level,updated_at) VALUES (?,0,?,?,?)")
        .bind(id, text(input.direction).slice(0, 80), text(input.level).slice(0, 40), now),
    ]);
    return json({ groupId: id, invite }, 201);
  }
  const groupMatch = path.match(/^\/api\/v1\/coach\/groups\/([0-9a-f-]{36})$/);
  if (groupMatch && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const roomId = groupMatch[1];
    if (!await ownsRoom(db, roomId, me)) return fail("missing", 404);
    const [room, members, sessions, events, attLegacy, attCoach] = await db.batch([
      db.prepare(`SELECT r.id,r.title,r.description,r.accent,m.archived,m.direction,m.level FROM rooms r
        LEFT JOIN coach_room_meta m ON m.room_id=r.id WHERE r.id=? AND r.owner_id=?`).bind(roomId, me),
      db.prepare(`SELECT u.id,u.name,u.role,c.status clientStatus FROM room_members mm JOIN users u ON u.id=mm.user_id
        LEFT JOIN coach_clients c ON c.coach_id=? AND c.athlete_id=u.id WHERE mm.room_id=? ORDER BY u.name,u.id LIMIT 250`).bind(me, roomId),
      db.prepare(`SELECT id,title,starts_at startsAt,duration_minutes durationMinutes,cancelled_at cancelledAt FROM room_sessions
        WHERE room_id=? AND cancelled_at IS NULL AND starts_at>=? ORDER BY starts_at,id LIMIT 20`).bind(roomId, Date.now() - 7 * 864e5),
      db.prepare(`SELECT id,title,kind,starts_at startsAt,ends_at endsAt FROM coach_calendar_events
        WHERE coach_id=? AND room_id=? AND cancelled_at IS NULL AND starts_at>=? ORDER BY starts_at,id LIMIT 20`).bind(me, roomId, Date.now() - 7 * 864e5),
      db.prepare(`SELECT a.status,COUNT(*) n FROM room_attendance a JOIN room_sessions s ON s.id=a.session_id WHERE s.room_id=? GROUP BY a.status`).bind(roomId),
      db.prepare("SELECT status,COUNT(*) n FROM coach_attendance WHERE coach_id=? AND room_session_id IN (SELECT id FROM room_sessions WHERE room_id=?) GROUP BY status").bind(me, roomId),
    ]);
    if (!room.results[0]) return fail("missing", 404);
    const consents = await db.prepare("SELECT athlete_id athleteId,categories FROM coach_client_consents WHERE coach_id=? AND revoked_at IS NULL").bind(me).all();
    const consentMap = Object.fromEntries(consents.results.map((r) => [r.athleteId, parseJsonArray(r.categories)]));
    return json({
      group: { ...room.results[0], archived: (room.results[0].archived ?? 0) === 1 },
      members: members.results.map((m) => ({ ...m, consentCategories: consentMap[m.id] ?? [] })),
      upcomingRoomSessions: sessions.results, upcomingEvents: events.results,
      attendance: { room: Object.fromEntries(attLegacy.results.map((r) => [r.status, r.n])), coach: Object.fromEntries(attCoach.results.map((r) => [r.status, r.n])) },
    });
  }
  if (groupMatch && method === "PUT") {
    const denied = await coachOnly(); if (denied) return denied;
    const roomId = groupMatch[1];
    if (!await ownsRoom(db, roomId, me)) return fail("missing", 404);
    const input = await read();
    const now = Date.now();
    if (input.title !== undefined || input.description !== undefined) {
      const room = await db.prepare("SELECT title,description FROM rooms WHERE id=?").bind(roomId).first();
      const title = input.title === undefined ? room.title : text(input.title);
      const description = input.description === undefined ? room.description : text(input.description).slice(0, 500);
      if (title.length < 2 || title.length > 80) return fail("invalid", 400);
      await db.prepare("UPDATE rooms SET title=?,description=? WHERE id=? AND owner_id=?").bind(title, description, roomId, me).run();
    }
    const existingMeta = await db.prepare("SELECT archived,direction,level FROM coach_room_meta WHERE room_id=?").bind(roomId).first();
    const archived = input.archived === undefined ? (existingMeta?.archived ?? 0) : (input.archived ? 1 : 0);
    const direction = input.direction === undefined ? (existingMeta?.direction ?? "") : text(input.direction).slice(0, 80);
    const level = input.level === undefined ? (existingMeta?.level ?? "") : text(input.level).slice(0, 40);
    await db.prepare(`INSERT INTO coach_room_meta (room_id,archived,direction,level,updated_at) VALUES (?,?,?,?,?)
      ON CONFLICT(room_id) DO UPDATE SET archived=excluded.archived,direction=excluded.direction,level=excluded.level,updated_at=excluded.updated_at`)
      .bind(roomId, archived, direction, level, now).run();
    return json({ ok: true });
  }

  // ---------- Programs ----------
  if (path === "/api/v1/coach/programs" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const status = text(url.searchParams.get("status"));
    if (status && !programStatuses.includes(status)) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT id,title,kind,duration_days durationDays,goal,status,version,is_template isTemplate,created_at createdAt,updated_at updatedAt
      FROM coach_programs WHERE owner_id=? ${status ? "AND status=?" : ""} ORDER BY updated_at DESC,id DESC LIMIT 100`)
      .bind(me, ...(status ? [status] : [])).all();
    return json({ programs: results });
  }
  if (path === "/api/v1/coach/programs" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const title = text(input.title);
    const kind = text(input.kind) || "custom";
    if (title.length < 2 || title.length > 120 || !programKinds.includes(kind)) return fail("invalid", 400);
    const durationDays = input.durationDays === undefined || input.durationDays === null || input.durationDays === ""
      ? (programKindDays[kind] ?? 30) : input.durationDays;
    if (!whole(durationDays, 1, 3650)) return fail("invalid", 400);
    const items = parseItems(input.items);
    if (!items) return fail("invalid", 400);
    const id = crypto.randomUUID(), now = Date.now();
    const row = { id, title, kind, duration_days: durationDays, goal: text(input.goal).slice(0, 200), items: serializeItems(items), status: "draft", version: 1 };
    await db.prepare(`INSERT INTO coach_programs (id,owner_id,title,kind,duration_days,goal,items,status,version,is_template,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,1,?, ?,?)`).bind(id, me, title, kind, durationDays, row.goal, row.items, "draft", input.isTemplate ? 1 : 0, now, now).run();
    await snapshotProgram(db, row, now);
    return json({ programId: id, version: 1 }, 201);
  }
  const programMatch = path.match(/^\/api\/v1\/coach\/programs\/([0-9a-f-]{36})(?:\/(duplicate|template|status|versions))?(?:\/(\d+))?$/);
  if (programMatch) {
    const [, programId, action, versionNo] = programMatch;
    const owned = async () => {
      const denied = await coachOnly(); if (denied) return { denied };
      const row = await db.prepare("SELECT * FROM coach_programs WHERE id=? AND owner_id=?").bind(programId, me).first();
      return row ? { row } : { denied: fail("missing", 404) };
    };
    if (!action && method === "GET") {
      const { row, denied } = await owned(); if (denied) return denied;
      return json({ program: withItems({ ...row, durationDays: row.duration_days, isTemplate: row.is_template === 1 }) });
    }
    if (!action && method === "PUT") {
      const { row, denied } = await owned(); if (denied) return denied;
      if (!await limited(db, me, "write", 60)) return fail("rate", 429);
      const input = await read();
      const title = input.title === undefined ? row.title : text(input.title);
      if (title.length < 2 || title.length > 120) return fail("invalid", 400);
      let items = parseJsonArray(row.items);
      if (input.items !== undefined) { const parsed = parseItems(input.items); if (!parsed) return fail("invalid", 400); items = parsed; }
      const kind = input.kind === undefined ? row.kind : text(input.kind);
      if (!programKinds.includes(kind)) return fail("invalid", 400);
      const durationDays = input.durationDays === undefined ? row.duration_days : input.durationDays;
      if (!whole(durationDays, 1, 3650)) return fail("invalid", 400);
      const now = Date.now();
      const bump = ["active", "finished"].includes(row.status) && (input.items !== undefined || title !== row.title);
      const version = bump ? row.version + 1 : row.version;
      await db.prepare("UPDATE coach_programs SET title=?,kind=?,duration_days=?,goal=?,items=?,version=?,updated_at=? WHERE id=? AND owner_id=?")
        .bind(title, kind, durationDays, input.goal === undefined ? row.goal : text(input.goal).slice(0, 200), serializeItems(items), version, now, programId, me).run();
      if (bump) await snapshotProgram(db, { id: programId, version, title, kind, duration_days: durationDays, goal: input.goal === undefined ? row.goal : text(input.goal).slice(0, 200), items: serializeItems(items), status: row.status }, now);
      return json({ ok: true, version });
    }
    if (!action && method === "DELETE") {
      const { row, denied } = await owned(); if (denied) return denied;
      if (["active", "paused", "finished"].includes(row.status)) return fail("conflict", 409);
      await db.prepare("DELETE FROM coach_programs WHERE id=? AND owner_id=?").bind(programId, me).run();
      return json({ ok: true });
    }
    if (action === "duplicate" && method === "POST") {
      const { row, denied } = await owned(); if (denied) return denied;
      if (!await limited(db, me, "create", 30)) return fail("rate", 429);
      const id = crypto.randomUUID(), now = Date.now();
      const title = (row.title + " (copy)").slice(0, 120);
      await db.prepare(`INSERT INTO coach_programs (id,owner_id,title,kind,duration_days,goal,items,status,version,is_template,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?, 'draft',1,0,?,?)`).bind(id, me, title, row.kind, row.duration_days, row.goal, row.items, now, now).run();
      await snapshotProgram(db, { id, version: 1, title, kind: row.kind, duration_days: row.duration_days, goal: row.goal, items: row.items, status: "draft" }, now);
      return json({ programId: id }, 201);
    }
    if (action === "template" && method === "POST") {
      const { row, denied } = await owned(); if (denied) return denied;
      const input = await read();
      await db.prepare("UPDATE coach_programs SET is_template=?,updated_at=? WHERE id=? AND owner_id=?")
        .bind(input.isTemplate ? 1 : 0, Date.now(), programId, me).run();
      return json({ ok: true, isTemplate: !!input.isTemplate });
    }
    if (action === "status" && method === "POST") {
      const { row, denied } = await owned(); if (denied) return denied;
      if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
      const status = text((await read()).status);
      if (!programStatuses.includes(status)) return fail("invalid", 400);
      const now = Date.now();
      await db.prepare("UPDATE coach_programs SET status=?,updated_at=? WHERE id=? AND owner_id=?").bind(status, now, programId, me).run();
      await snapshotProgram(db, { ...row, status, version: row.version }, now);
      return json({ ok: true, status });
    }
    if (action === "versions" && method === "GET" && !versionNo) {
      const { denied } = await owned(); if (denied) return denied;
      const { results } = await db.prepare("SELECT version,snapshot,created_at createdAt FROM coach_program_versions WHERE program_id=? ORDER BY version DESC").bind(programId).all();
      return json({ versions: results.map((v) => ({ version: v.version, createdAt: v.createdAt, snapshot: (() => { try { return JSON.parse(v.snapshot); } catch { return null; } })() })) });
    }
    if (action === "versions" && method === "GET" && versionNo) {
      const { denied } = await owned(); if (denied) return denied;
      const row = await db.prepare("SELECT version,snapshot,created_at createdAt FROM coach_program_versions WHERE program_id=? AND version=?")
        .bind(programId, Number(versionNo)).first();
      if (!row) return fail("missing", 404);
      let snapshot = null; try { snapshot = JSON.parse(row.snapshot); } catch { /* keep null */ }
      return json({ version: row.version, createdAt: row.createdAt, snapshot });
    }
    return fail("missing", 404);
  }

  // ---------- Assignments ----------
  if (path === "/api/v1/coach/assignments" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = text(url.searchParams.get("athleteId"));
    const status = text(url.searchParams.get("status"));
    if (status && !assignmentStatuses.includes(status)) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT id,coach_id coachId,athlete_id athleteId,room_id roomId,program_id programId,title,scheduled_on scheduledOn,
      scheduled_at scheduledAt,status,created_at createdAt,updated_at updatedAt FROM coach_assignments
      WHERE coach_id=? ${athleteId ? "AND athlete_id=?" : ""} ${status ? "AND status=?" : ""} ORDER BY scheduled_on DESC,created_at DESC LIMIT 100`)
      .bind(me, ...(athleteId ? [athleteId] : []), ...(status ? [status] : [])).all();
    return json({ assignments: results });
  }
  if (path === "/api/v1/coach/assignments/mine" && method === "GET") {
    if (role !== "athlete") return fail("role", 403);
    const status = text(url.searchParams.get("status"));
    if (status && !assignmentStatuses.includes(status)) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT a.id,a.coach_id coachId,u.name coachName,a.title,a.scheduled_on scheduledOn,a.status,a.program_id programId
      FROM coach_assignments a JOIN users u ON u.id=a.coach_id
      WHERE (a.athlete_id=? OR (a.room_id IS NOT NULL AND EXISTS(SELECT 1 FROM room_members m WHERE m.room_id=a.room_id AND m.user_id=?)))
      ${status ? "AND a.status=?" : ""} ORDER BY a.scheduled_on DESC,a.created_at DESC LIMIT 100`)
      .bind(me, me, ...(status ? [status] : [])).all();
    return json({ assignments: results });
  }
  if (path === "/api/v1/coach/assignments" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const athleteId = text(input.athleteId) || null;
    const roomId = text(input.roomId) || null;
    if ((athleteId && roomId) || (!athleteId && !roomId)) return fail("invalid", 400);
    if (athleteId && !isUuid(athleteId)) return fail("invalid", 400);
    let title = text(input.title);
    let items = null, programId = null;
    if (text(input.programId)) {
      if (!isUuid(text(input.programId))) return fail("invalid", 400);
      const program = await db.prepare("SELECT * FROM coach_programs WHERE id=? AND owner_id=?").bind(text(input.programId), me).first();
      if (!program) return fail("missing", 404);
      programId = program.id;
      title = title || program.title;
      items = parseJsonArray(program.items);
    } else {
      items = parseItems(input.items);
    }
    if (!items || title.length < 2 || title.length > 120) return fail("invalid", 400);
    const scheduledOn = text(input.scheduledOn) || todayStr();
    if (!dayOk(scheduledOn) || scheduledOn > dayPlusStr(3650)) return fail("invalid", 400);
    const scheduledAt = input.scheduledAt === undefined || input.scheduledAt === null ? null : input.scheduledAt;
    if (scheduledAt !== null && !whole(scheduledAt, 0, 4102444800000)) return fail("invalid", 400);
    let calendarEventId = null;
    if (text(input.calendarEventId)) {
      const ev = await db.prepare("SELECT id FROM coach_calendar_events WHERE id=? AND coach_id=? AND cancelled_at IS NULL").bind(text(input.calendarEventId), me).first();
      if (!ev) return fail("missing", 404);
      calendarEventId = ev.id;
    }
    if (athleteId) {
      const rel = await clientRow(db, me, athleteId);
      const memberRoom = await athleteInCoachRoom(db, me, athleteId);
      if (!coachCanSeeClient(rel) && rel?.status !== "active" && !memberRoom) return fail("missing", 404);
      if (rel && rel.status === "ended") return fail("conflict", 409);
    } else {
      if (!await ownsRoom(db, roomId, me)) return fail("missing", 404);
    }
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare(`INSERT INTO coach_assignments (id,coach_id,athlete_id,room_id,program_id,title,items,instructions,scheduled_on,scheduled_at,calendar_event_id,status,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?, 'planned',?,?)`)
      .bind(id, me, athleteId, roomId, programId, title, serializeItems(items), text(input.instructions).slice(0, 1000), scheduledOn, scheduledAt, calendarEventId, now, now).run();
    if (roomId) {
      const members = (await db.prepare(`SELECT u.id FROM room_members m JOIN users u ON u.id=m.user_id WHERE m.room_id=? AND u.role='athlete'`).bind(roomId).all()).results;
      for (const m of members) {
        await db.prepare(`INSERT INTO coach_assignment_results (assignment_id,athlete_id,status,updated_at) VALUES (?,?, 'received',?)
          ON CONFLICT(assignment_id,athlete_id) DO NOTHING`).bind(id, m.id, now).run();
        await notify(db, m.id, me, "event", "coach_assignment", id);
      }
      await recomputeAssignmentStatus(db, id);
    } else {
      await notify(db, athleteId, me, "event", "coach_assignment", id);
    }
    return json({ assignmentId: id }, 201);
  }
  const assignmentMatch = path.match(/^\/api\/v1\/coach\/assignments\/([0-9a-f-]{36})(?:\/(receive|start|complete|reschedule|feedback|transition|results))?(?:\/([0-9a-f-]{36}))?$/);
  if (assignmentMatch) {
    const [, assignmentId, action, subId] = assignmentMatch;
    const assignment = await db.prepare("SELECT * FROM coach_assignments WHERE id=?").bind(assignmentId).first();
    if (!assignment) return fail("missing", 404);
    const isOwnerCoach = isCoach && assignment.coach_id === me;
    const isRecipient = role === "athlete" && (assignment.athlete_id === me
      || (assignment.room_id && await roomMember(db, assignment.room_id, me)));
    if (!isOwnerCoach && !isRecipient) return fail("missing", 404);
    if (!action && method === "GET") {
      return json({ assignment: await assignmentView(db, assignment) });
    }
    if (!action && method === "PUT") {
      if (!isOwnerCoach) return fail("role", 403);
      if (suspended) return fail("role", 403);
      if (!await limited(db, me, "write", 60)) return fail("rate", 429);
      const input = await read();
      if ("items" in input && (input.items !== undefined)) {
        const done = await db.prepare(`SELECT 1 FROM coach_assignment_results WHERE assignment_id=? AND status IN ('done','partial')`).bind(assignmentId).first();
        if (done || ["done", "partial", "cancelled"].includes(assignment.status)) return fail("conflict", 409);
        const parsed = parseItems(input.items);
        if (!parsed) return fail("invalid", 400);
        await db.prepare("UPDATE coach_assignments SET items=? WHERE id=?").bind(serializeItems(parsed), assignmentId).run();
        if (assignment.program_id) {
          const program = await db.prepare("SELECT * FROM coach_programs WHERE id=? AND owner_id=?").bind(assignment.program_id, me).first();
          if (program) {
            const version = program.version + 1;
            const now = Date.now();
            await db.prepare("UPDATE coach_programs SET items=?,version=?,updated_at=? WHERE id=?")
              .bind(serializeItems(parsed), version, now, program.id).run();
            await snapshotProgram(db, { ...program, items: serializeItems(parsed), version }, now);
          }
        }
      }
      const title = input.title === undefined ? assignment.title : text(input.title);
      if (title.length < 2 || title.length > 120) return fail("invalid", 400);
      const scheduledOn = input.scheduledOn === undefined ? assignment.scheduled_on : text(input.scheduledOn);
      if (!dayOk(scheduledOn) || scheduledOn > dayPlusStr(3650)) return fail("invalid", 400);
      const now = Date.now();
      await db.prepare("UPDATE coach_assignments SET title=?,scheduled_on=?,instructions=?,updated_at=? WHERE id=?")
        .bind(title, scheduledOn, input.instructions === undefined ? assignment.instructions : text(input.instructions).slice(0, 1000), now, assignmentId).run();
      if (input.scheduledOn !== undefined) {
        await db.prepare("UPDATE coach_assignment_results SET status='received',updated_at=? WHERE assignment_id=? AND status='rescheduled'").bind(now, assignmentId).run();
        await recomputeAssignmentStatus(db, assignmentId);
      }
      return json({ ok: true });
    }
    if (action === "transition" && method === "POST") {
      if (!isOwnerCoach) return fail("role", 403);
      if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
      const input = await read();
      const status = text(input.status);
      if (!["cancelled", "rescheduled"].includes(status)) return fail("invalid", 400);
      const now = Date.now();
      if (status === "cancelled") {
        await db.batch([
          db.prepare("UPDATE coach_assignments SET status='cancelled',updated_at=? WHERE id=? AND coach_id=?").bind(now, assignmentId, me),
          db.prepare("UPDATE coach_assignment_results SET status='cancelled',updated_at=? WHERE assignment_id=? AND status NOT IN ('done','partial')").bind(now, assignmentId),
        ]);
      } else {
        const scheduledOn = text(input.scheduledOn);
        if (!dayOk(scheduledOn)) return fail("invalid", 400);
        await db.prepare("UPDATE coach_assignments SET scheduled_on=?,status='planned',updated_at=? WHERE id=? AND coach_id=?").bind(scheduledOn, now, assignmentId, me).run();
        await db.prepare("UPDATE coach_assignment_results SET status='received',updated_at=? WHERE assignment_id=? AND status='rescheduled'").bind(now, assignmentId).run();
        await recomputeAssignmentStatus(db, assignmentId);
      }
      return json({ ok: true });
    }
    if (action === "results" && subId && method === "POST") {
      if (!isOwnerCoach) return fail("role", 403);
      const status = text((await read()).status);
      if (!["missed", "rescheduled", "cancelled"].includes(status)) return fail("invalid", 400);
      const result = await db.prepare("SELECT status FROM coach_assignment_results WHERE assignment_id=? AND athlete_id=?").bind(assignmentId, subId).first();
      if (!result || ["done", "partial"].includes(result.status)) return fail("conflict", 409);
      await db.prepare("UPDATE coach_assignment_results SET status=?,updated_at=? WHERE assignment_id=? AND athlete_id=?").bind(status, Date.now(), assignmentId, subId).run();
      await recomputeAssignmentStatus(db, assignmentId);
      return json({ ok: true });
    }
    if (action === "feedback" && method === "POST") {
      if (!isOwnerCoach) return fail("role", 403);
      if (suspended) return fail("role", 403);
      if (!await limited(db, me, "review", 60)) return fail("rate", 429);
      const input = await read();
      const body = text(input.body).slice(0, 1000);
      if (!body) return fail("invalid", 400);
      const target = text(input.athleteId) || null;
      if (target) {
        await db.prepare("UPDATE coach_assignment_results SET coach_feedback=?,updated_at=? WHERE assignment_id=? AND athlete_id=?")
          .bind(body, Date.now(), assignmentId, target).run();
        await notify(db, target, me, "message", "coach_feedback", assignmentId);
      } else {
        await db.prepare("UPDATE coach_assignment_results SET coach_feedback=?,updated_at=? WHERE assignment_id=?")
          .bind(body, Date.now(), assignmentId).run();
        const rows = (await db.prepare("SELECT athlete_id athleteId FROM coach_assignment_results WHERE assignment_id=?").bind(assignmentId).all()).results;
        for (const r of rows) await notify(db, r.athleteId, me, "message", "coach_feedback", assignmentId);
        if (!rows.length && assignment.athlete_id) await notify(db, assignment.athlete_id, me, "message", "coach_feedback", assignmentId);
      }
      return json({ ok: true });
    }
    if (action && ["receive", "start", "complete", "reschedule"].includes(action) && method === "POST") {
      if (!isRecipient) return fail("role", 403);
      if (suspended) return fail("role", 403);
      if (!await limited(db, me, "write", 60)) return fail("rate", 429);
      if (assignment.status === "cancelled") return fail("conflict", 409);
      const now = Date.now();
      const ensureResult = async () => {
        await db.prepare(`INSERT INTO coach_assignment_results (assignment_id,athlete_id,status,updated_at) VALUES (?,?, 'received',?)
          ON CONFLICT(assignment_id,athlete_id) DO NOTHING`).bind(assignmentId, me, now).run();
        return await db.prepare("SELECT * FROM coach_assignment_results WHERE assignment_id=? AND athlete_id=?").bind(assignmentId, me).first();
      };
      if (action === "receive" || action === "start") {
        const result = await ensureResult();
        if (["done", "partial", "cancelled"].includes(result.status)) return fail("conflict", 409);
        await db.prepare("UPDATE coach_assignment_results SET status=?,updated_at=? WHERE assignment_id=? AND athlete_id=?")
          .bind(action === "receive" ? "received" : "started", now, assignmentId, me).run();
        await recomputeAssignmentStatus(db, assignmentId);
        return json({ ok: true, status: action === "receive" ? "received" : "started" });
      }
      if (action === "reschedule") {
        const input = await read();
        const requestedOn = text(input.scheduledOn);
        if (!dayOk(requestedOn)) return fail("invalid", 400);
        const result = await ensureResult();
        if (["done", "partial", "cancelled"].includes(result.status)) return fail("conflict", 409);
        await db.prepare("UPDATE coach_assignment_results SET status='rescheduled',note=?,updated_at=? WHERE assignment_id=? AND athlete_id=?")
          .bind(text(input.note).slice(0, 500) || `Requested ${requestedOn}`, now, assignmentId, me).run();
        await notify(db, assignment.coach_id, me, "event", "coach_assignment", assignmentId);
        return json({ ok: true, status: "rescheduled", requestedOn });
      }
      // complete
      const input = await read();
      const minutes = input.minutes;
      if (!whole(minutes, 1, 600)) return fail("invalid", 400);
      const rpe = input.rpe === undefined || input.rpe === null ? null : input.rpe;
      const difficulty = input.difficulty === undefined || input.difficulty === null ? null : input.difficulty;
      if ((rpe !== null && !whole(rpe, 1, 10)) || (difficulty !== null && !whole(difficulty, 1, 10))) return fail("invalid", 400);
      const result = await ensureResult();
      if (["done", "partial", "cancelled"].includes(result.status)) return fail("conflict", 409);
      const planned = plannedMinutesOf(parseJsonArray(assignment.items));
      const status = minutes >= Math.ceil(planned * 0.5) ? "done" : "partial";
      const workoutId = crypto.randomUUID();
      const day = assignment.scheduled_on <= todayStr() ? assignment.scheduled_on : todayStr();
      const created = (await db.prepare(`INSERT INTO workouts (id,user_id,title,minutes,completed_on,created_at,source_id,rpe,notes)
        VALUES (?,?,?,?,?,?,?, ?,?)
        ON CONFLICT(user_id,source_id,completed_on) WHERE source_id IS NOT NULL DO NOTHING
        RETURNING id`).bind(workoutId, me, assignment.title, minutes, day, now, assignmentId, rpe, text(input.note).slice(0, 500) || null).all()).results;
      let finalWorkoutId = created[0]?.id ?? null;
      if (!finalWorkoutId) {
        const existing = await db.prepare("SELECT id FROM workouts WHERE user_id=? AND source_id=? AND completed_on=?").bind(me, assignmentId, day).first();
        finalWorkoutId = existing?.id ?? workoutId;
      }
      await db.prepare(`UPDATE coach_assignment_results SET status=?,workout_id=?,actual_minutes=?,rpe=?,difficulty=?,note=?,updated_at=?
        WHERE assignment_id=? AND athlete_id=?`)
        .bind(status, finalWorkoutId, minutes, rpe, difficulty, text(input.note).slice(0, 500), now, assignmentId, me).run();
      await recomputeAssignmentStatus(db, assignmentId);
      await notify(db, assignment.coach_id, me, "event", "coach_assignment", assignmentId);
      return json({ ok: true, status, workoutId: finalWorkoutId });
    }
    return fail("missing", 404);
  }

  // ---------- Calendar ----------
  if (path === "/api/v1/coach/calendar" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const from = Number(url.searchParams.get("from")) || Date.now() - 7 * 864e5;
    const to = Number(url.searchParams.get("to")) || Date.now() + 30 * 864e5;
    if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from || to - from > 366 * 864e5) return fail("invalid", 400);
    const athleteId = text(url.searchParams.get("athleteId"));
    const roomId = text(url.searchParams.get("roomId"));
    const events = (await db.prepare(`SELECT id,title,kind,starts_at startsAt,ends_at endsAt,timezone,recurrence,athlete_id athleteId,room_id roomId,notes
      FROM coach_calendar_events WHERE coach_id=? AND cancelled_at IS NULL AND starts_at<? AND ends_at>? ${athleteId ? "AND athlete_id=?" : ""} ${roomId ? "AND room_id=?" : ""} ORDER BY starts_at,id LIMIT 300`)
      .bind(me, to, from, ...(athleteId ? [athleteId] : []), ...(roomId ? [roomId] : [])).all()).results;
    const expanded = [];
    for (const ev of events) {
      let starts = ev.startsAt, ends = ev.endsAt, guard = 0;
      while (starts < to && guard++ < 60) {
        if (ends > from) expanded.push({ ...ev, startsAt: starts, endsAt: ends, occurrenceOf: ev.id });
        if (ev.recurrence !== "weekly") break;
        starts += 7 * 864e5; ends += 7 * 864e5;
      }
    }
    expanded.sort((a, b) => a.startsAt - b.startsAt || a.id.localeCompare(b.id));
    const mine = expanded.map((e) => ({ id: e.id, title: e.title, kind: e.kind, startsAt: e.startsAt, endsAt: e.endsAt, athleteId: e.athleteId, roomId: e.roomId, source: "coach" }));
    for (const item of mine) {
      item.overlaps = mine.filter((o) => o !== item && o.startsAt < item.endsAt && item.startsAt < o.endsAt).map((o) => o.id);
    }
    const roomSessions = (await db.prepare(`SELECT s.id,s.title,s.starts_at startsAt,s.duration_minutes durationMinutes,s.room_id roomId
      FROM room_sessions s JOIN rooms r ON r.id=s.room_id WHERE r.owner_id=? AND s.cancelled_at IS NULL AND s.starts_at>=? AND s.starts_at<? ORDER BY s.starts_at,s.id LIMIT 100`)
      .bind(me, from, to).all()).results;
    const roomItems = roomSessions.map((s) => ({
      id: s.id, title: s.title, kind: "group", startsAt: s.startsAt, endsAt: s.startsAt + (s.durationMinutes ?? 60) * 60000,
      athleteId: null, roomId: s.roomId, source: "room_session",
      overlaps: mine.filter((o) => o.startsAt < s.startsAt + (s.durationMinutes ?? 60) * 60000 && s.startsAt < o.endsAt).map((o) => o.id),
    }));
    const arenaItems = (await db.prepare(`SELECT id,title,starts_on startsOn,ends_on endsOn,format FROM arena_events WHERE owner_id=? AND status IN ('registration','active','finished') AND ends_on>=? AND starts_on<=? LIMIT 50`)
      .bind(me, new Date(from).toISOString().slice(0, 10), new Date(to).toISOString().slice(0, 10)).all()).results
      .map((e) => ({ id: e.id, title: e.title, kind: e.format === "marathon" ? "marathon" : "sport_event", startsAt: dayTs(e.startsOn), endsAt: dayTs(e.endsOn) + 864e5, source: "arena", overlaps: [] }));
    const ecoItems = (await db.prepare(`SELECT id,title,kind,event_day eventDay FROM eco_events WHERE owner_id=? AND event_day>=? AND event_day<=? LIMIT 50`)
      .bind(me, new Date(from).toISOString().slice(0, 10), new Date(to).toISOString().slice(0, 10)).all()).results
      .map((e) => ({ id: e.id, title: e.title, kind: "eco_event", startsAt: dayTs(e.eventDay), endsAt: dayTs(e.eventDay) + 864e5, source: "eco", overlaps: [] }));
    return json({ items: [...mine, ...roomItems, ...arenaItems, ...ecoItems].sort((a, b) => a.startsAt - b.startsAt) });
  }
  if (path === "/api/v1/coach/calendar" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const title = text(input.title);
    const kind = text(input.kind) || "session";
    if (title.length < 2 || title.length > 120 || !calendarKinds.includes(kind)) return fail("invalid", 400);
    const startsAt = input.startsAt, endsAt = input.endsAt;
    if (!whole(startsAt, 0, 4102444800000) || !whole(endsAt, 0, 4102444800000) || endsAt <= startsAt || endsAt - startsAt > 7 * 864e5) return fail("invalid", 400);
    const timezone = text(input.timezone).slice(0, 40) || "UTC";
    if (!/^[A-Za-z0-9_+\-/]+$/.test(timezone)) return fail("invalid", 400);
    const recurrence = text(input.recurrence) || "none";
    if (!["none", "weekly"].includes(recurrence)) return fail("invalid", 400);
    const athleteId = text(input.athleteId) || null;
    const roomId = text(input.roomId) || null;
    if (athleteId) {
      const rel = await clientRow(db, me, athleteId);
    if (!coachCanSeeClient(rel) && !await athleteInCoachRoom(db, me, athleteId)) return fail("missing", 404);
    }
    if (roomId && !await ownsRoom(db, roomId, me)) return fail("missing", 404);
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare(`INSERT INTO coach_calendar_events (id,coach_id,athlete_id,room_id,title,kind,starts_at,ends_at,timezone,recurrence,notes,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id, me, athleteId, roomId, title, kind, startsAt, endsAt, timezone, recurrence, text(input.notes).slice(0, 500), now, now).run();
    const overlaps = (await db.prepare(`SELECT id FROM coach_calendar_events WHERE coach_id=? AND id<>? AND cancelled_at IS NULL AND starts_at<? AND ends_at>?`)
      .bind(me, id, endsAt, startsAt).all()).results.map((r) => r.id);
    return json({ eventId: id, overlaps }, 201);
  }
  const calendarMatch = path.match(/^\/api\/v1\/coach\/calendar\/([0-9a-f-]{36})$/);
  if (calendarMatch && (method === "PUT" || method === "DELETE")) {
    const denied = await coachOnly(); if (denied) return denied;
    const eventId = calendarMatch[1];
    const existing = await db.prepare("SELECT * FROM coach_calendar_events WHERE id=? AND coach_id=?").bind(eventId, me).first();
    if (!existing) return fail("missing", 404);
    if (method === "DELETE") {
      await db.prepare("UPDATE coach_calendar_events SET cancelled_at=?,updated_at=? WHERE id=? AND coach_id=?").bind(Date.now(), Date.now(), eventId, me).run();
      return json({ ok: true });
    }
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const input = await read();
    const startsAt = input.startsAt === undefined ? existing.starts_at : input.startsAt;
    const endsAt = input.endsAt === undefined ? existing.ends_at : input.endsAt;
    if (!whole(startsAt, 0, 4102444800000) || !whole(endsAt, 0, 4102444800000) || endsAt <= startsAt) return fail("invalid", 400);
    const title = input.title === undefined ? existing.title : text(input.title);
    if (title.length < 2 || title.length > 120) return fail("invalid", 400);
    await db.prepare("UPDATE coach_calendar_events SET title=?,starts_at=?,ends_at=?,kind=?,timezone=?,recurrence=?,notes=?,updated_at=? WHERE id=? AND coach_id=?")
      .bind(title, startsAt, endsAt,
        input.kind === undefined ? existing.kind : text(input.kind),
        input.timezone === undefined ? existing.timezone : text(input.timezone).slice(0, 40),
        input.recurrence === undefined ? existing.recurrence : text(input.recurrence),
        input.notes === undefined ? existing.notes : text(input.notes).slice(0, 500),
        Date.now(), eventId, me).run();
    const overlaps = (await db.prepare(`SELECT id FROM coach_calendar_events WHERE coach_id=? AND id<>? AND cancelled_at IS NULL AND starts_at<? AND ends_at>?`)
      .bind(me, eventId, endsAt, startsAt).all()).results.map((r) => r.id);
    return json({ ok: true, overlaps });
  }

  // ---------- Attendance ----------
  if (path === "/api/v1/coach/attendance" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = text(url.searchParams.get("athleteId"));
    const { results } = await db.prepare(`SELECT a.id,a.calendar_event_id calendarEventId,a.room_session_id roomSessionId,a.athlete_id athleteId,u.name athleteName,
      a.status,a.note,a.recorded_at recordedAt FROM coach_attendance a JOIN users u ON u.id=a.athlete_id
      WHERE a.coach_id=? ${athleteId ? "AND a.athlete_id=?" : ""} ORDER BY a.recorded_at DESC,a.id DESC LIMIT 100`)
      .bind(me, ...(athleteId ? [athleteId] : [])).all();
    return json({ attendance: results });
  }
  if (path === "/api/v1/coach/attendance" && method === "PUT") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const input = await read();
    const athleteId = text(input.athleteId);
    const status = text(input.status);
    if (!isUuid(athleteId) || !attendanceStatuses.includes(status)) return fail("invalid", 400);
    const calendarEventId = text(input.calendarEventId) || null;
    const roomSessionId = text(input.roomSessionId) || null;
    if ((calendarEventId && roomSessionId) || (!calendarEventId && !roomSessionId)) return fail("invalid", 400);
    if (calendarEventId) {
      const ev = await db.prepare("SELECT id FROM coach_calendar_events WHERE id=? AND coach_id=?").bind(calendarEventId, me).first();
      if (!ev) return fail("missing", 404);
    }
    if (roomSessionId) {
      const s = await db.prepare(`SELECT s.id FROM room_sessions s JOIN rooms r ON r.id=s.room_id WHERE s.id=? AND r.owner_id=?`).bind(roomSessionId, me).first();
      if (!s) return fail("missing", 404);
    }
    const rel = await clientRow(db, me, athleteId);
    if (!coachCanSeeClient(rel) && !await athleteInCoachRoom(db, me, athleteId)) return fail("missing", 404);
    const existing = await db.prepare("SELECT id,status FROM coach_attendance WHERE coach_id=? AND athlete_id=? AND ((calendar_event_id=? AND calendar_event_id IS NOT NULL) OR (room_session_id=? AND room_session_id IS NOT NULL))")
      .bind(me, athleteId, calendarEventId, roomSessionId).first();
    const now = Date.now();
    if (existing) {
      await db.prepare("UPDATE coach_attendance SET status=?,note=?,updated_at=? WHERE id=?").bind(status, text(input.note).slice(0, 300), now, existing.id).run();
      await db.prepare("INSERT INTO coach_attendance_history (id,coach_id,athlete_id,calendar_event_id,room_session_id,action,old_status,new_status,actor_id,created_at) VALUES (?,?,?,?,?, 'updated',?,?,?,?)")
        .bind(crypto.randomUUID(), me, athleteId, calendarEventId, roomSessionId, existing.status, status, me, now).run();
      return json({ ok: true, updated: true });
    }
    const id = crypto.randomUUID();
    await db.prepare(`INSERT INTO coach_attendance (id,calendar_event_id,room_session_id,athlete_id,coach_id,status,note,recorded_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?)`).bind(id, calendarEventId, roomSessionId, athleteId, me, status, text(input.note).slice(0, 300), now, now).run();
    await db.prepare("INSERT INTO coach_attendance_history (id,coach_id,athlete_id,calendar_event_id,room_session_id,action,old_status,new_status,actor_id,created_at) VALUES (?,?,?,?,?, 'created','',?,?,?)")
      .bind(crypto.randomUUID(), me, athleteId, calendarEventId, roomSessionId, status, me, now).run();
    return json({ ok: true }, 201);
  }
  if (path === "/api/v1/coach/attendance/stats" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = text(url.searchParams.get("athleteId"));
    const roomId = text(url.searchParams.get("roomId"));
    const days = [7, 30, 90, 365].includes(Number(url.searchParams.get("days"))) ? Number(url.searchParams.get("days")) : 30;
    const since = Date.now() - days * 864e5;
    let rows = [];
    if (roomId) {
      if (!await ownsRoom(db, roomId, me)) return fail("missing", 404);
      rows = (await db.prepare(`SELECT a.athlete_id athleteId,u.name,a.status,COUNT(*) n FROM coach_attendance a JOIN users u ON u.id=a.athlete_id
        WHERE a.coach_id=? AND a.recorded_at>=? AND (a.room_session_id IN (SELECT id FROM room_sessions WHERE room_id=?) OR a.calendar_event_id IN (SELECT id FROM coach_calendar_events WHERE room_id=?))
        GROUP BY a.athlete_id,u.name,a.status`).bind(me, since, roomId, roomId).all()).results;
    } else {
      rows = (await db.prepare(`SELECT a.athlete_id athleteId,u.name,a.status,COUNT(*) n FROM coach_attendance a JOIN users u ON u.id=a.athlete_id
        WHERE a.coach_id=? AND a.recorded_at>=? ${athleteId ? "AND a.athlete_id=?" : ""} GROUP BY a.athlete_id,u.name,a.status`)
        .bind(me, since, ...(athleteId ? [athleteId] : [])).all()).results;
    }
    const byAthlete = {};
    for (const r of rows) {
      const key = r.athleteId;
      byAthlete[key] = byAthlete[key] || { athleteId: key, name: r.name, counts: {}, total: 0 };
      byAthlete[key].counts[r.status] = r.n;
      byAthlete[key].total += r.n;
    }
    return json({ days, stats: Object.values(byAthlete) });
  }

  // ---------- Analytics ----------
  const analyticsMatch = path.match(/^\/api\/v1\/coach\/analytics\/([0-9a-f-]{36})$/);
  if (analyticsMatch && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = analyticsMatch[1];
    const row = await clientRow(db, me, athleteId);
    if (!coachCanSeeClient(row)) return fail("missing", 404);
    const daysRaw = Number(url.searchParams.get("days"));
    const days = [7, 30, 90, 180].includes(daysRaw) ? daysRaw : 30;
    const { categories } = await consentCategoriesFor(db, me, athleteId);
    if (!categories.includes("training")) return json({ gated: true, denied: consentCategories.filter((c) => !categories.includes(c)), athleteId });
    return json({ gated: false, athleteId, ...await athleteAnalytics(db, me, athleteId, days) });
  }
  const groupAnalyticsMatch = path.match(/^\/api\/v1\/coach\/analytics\/group\/([0-9a-f-]{36})$/);
  if (groupAnalyticsMatch && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const roomId = groupAnalyticsMatch[1];
    if (!await ownsRoom(db, roomId, me)) return fail("missing", 404);
    const daysRaw = Number(url.searchParams.get("days"));
    const days = [7, 30, 90, 180].includes(daysRaw) ? daysRaw : 30;
    const members = (await db.prepare(`SELECT u.id,u.name FROM room_members m JOIN users u ON u.id=m.user_id WHERE m.room_id=? AND u.role='athlete' ORDER BY u.name,u.id LIMIT 250`).bind(roomId).all()).results;
    const out = [];
    for (const m of members) {
      const { categories } = await consentCategoriesFor(db, me, m.id);
      if (!categories.includes("training")) { out.push({ athleteId: m.id, name: m.name, gated: true }); continue; }
      const a = await athleteAnalytics(db, me, m.id, days);
      out.push({ athleteId: m.id, name: m.name, gated: false, sessions: a.sessions, minutes: a.minutes, activeDays: a.activeDays, completionPct: a.assignments.completionPct });
    }
    return json({ roomId, days, members: out });
  }

  // ---------- Reports ----------
  if (path === "/api/v1/coach/reports" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const { results } = await db.prepare(`SELECT id,athlete_id athleteId,room_id roomId,kind,period_start periodStart,period_end periodEnd,title,coach_comment coachComment,sent_at sentAt,created_at createdAt
      FROM coach_reports WHERE coach_id=? ORDER BY created_at DESC,id DESC LIMIT 100`).bind(me).all();
    return json({ reports: results });
  }
  if (path === "/api/v1/coach/reports/mine" && method === "GET") {
    if (role !== "athlete") return fail("role", 403);
    const { results } = await db.prepare(`SELECT id,kind,period_start periodStart,period_end periodEnd,title,coach_comment coachComment,sent_at sentAt,created_at createdAt
      FROM coach_reports WHERE athlete_id=? AND sent_at IS NOT NULL ORDER BY created_at DESC,id DESC LIMIT 100`).bind(me).all();
    return json({ reports: results });
  }
  if (path === "/api/v1/coach/reports" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const kind = text(input.kind);
    if (!reportKinds.includes(kind)) return fail("invalid", 400);
    const periodStart = text(input.periodStart) || daysAgoStr(6);
    const periodEnd = text(input.periodEnd) || todayStr();
    if (!dayOk(periodStart) || !dayOk(periodEnd) || periodEnd < periodStart) return fail("invalid", 400);
    const athleteId = text(input.athleteId) || null;
    const roomId = text(input.roomId) || null;
    const assignmentId = text(input.assignmentId) || null;
    let content = null;
    if (kind === "workout") {
      if (!assignmentId) return fail("invalid", 400);
      const assignment = await db.prepare("SELECT * FROM coach_assignments WHERE id=? AND coach_id=?").bind(assignmentId, me).first();
      if (!assignment) return fail("missing", 404);
      const view = await assignmentView(db, assignment);
      content = { assignment: view, plannedMinutes: view.plannedMinutes };
    } else if (kind === "marathon") {
      const eventId = text(input.marathonEventId);
      if (!isUuid(eventId)) return fail("invalid", 400);
      const ev = await db.prepare("SELECT id,title,status,format FROM arena_events WHERE id=? AND owner_id=?").bind(eventId, me).first();
      if (!ev) return fail("missing", 404);
      const results = (await db.prepare(`SELECT r.user_id userId,u.name,r.value,r.state FROM arena_results r JOIN users u ON u.id=r.user_id
        WHERE r.event_id=? ORDER BY r.value DESC,r.user_id LIMIT 200`).bind(eventId).all()).results;
      content = { event: ev, results, verifiedCount: results.filter((r) => r.state === "verified").length };
    } else if (kind === "group") {
      if (!roomId || !await ownsRoom(db, roomId, me)) return fail("missing", 404);
      content = (await (async () => {
        const members = (await db.prepare(`SELECT u.id,u.name FROM room_members m JOIN users u ON u.id=m.user_id WHERE m.room_id=? AND u.role='athlete' ORDER BY u.name,u.id LIMIT 250`).bind(roomId).all()).results;
        const rows = [];
        for (const m of members) {
          const { categories } = await consentCategoriesFor(db, me, m.id);
          rows.push({ athleteId: m.id, name: m.name, gated: !categories.includes("training") });
        }
        return { members: rows };
      })());
    } else if (kind === "attendance") {
      const rows = (await db.prepare(`SELECT a.athlete_id athleteId,u.name,a.status,COUNT(*) n FROM coach_attendance a JOIN users u ON u.id=a.athlete_id
        WHERE a.coach_id=? AND a.recorded_at>=? AND a.recorded_at<?
        ${athleteId ? "AND a.athlete_id=?" : ""} ${roomId ? "AND (a.room_session_id IN (SELECT id FROM room_sessions WHERE room_id=?) OR a.calendar_event_id IN (SELECT id FROM coach_calendar_events WHERE room_id=?))" : ""}
        GROUP BY a.athlete_id,u.name,a.status`)
        .bind(me, dayTs(periodStart), dayTs(periodEnd) + 864e5, ...(athleteId ? [athleteId] : []), ...(roomId ? [roomId, roomId] : [])).all()).results;
      content = { rows };
    } else {
      // weekly | monthly | athlete | program
      if (!athleteId) return fail("invalid", 400);
      const rel = await clientRow(db, me, athleteId);
      if (!coachCanSeeClient(rel)) return fail("missing", 404);
      const { categories } = await consentCategoriesFor(db, me, athleteId);
      if (!categories.includes("training")) return fail("consent", 403);
      const days = Math.max(1, Math.round((dayTs(periodEnd) - dayTs(periodStart)) / 864e5) + 1);
      const analytics = await athleteAnalytics(db, me, athleteId, Math.min(180, days));
      const programFilter = kind === "program" && text(input.programId) ? text(input.programId) : null;
      let programInfo = null;
      if (programFilter) {
        const program = await db.prepare("SELECT id,title,kind,status,version FROM coach_programs WHERE id=? AND owner_id=?").bind(programFilter, me).first();
        if (!program) return fail("missing", 404);
        programInfo = program;
      }
      content = { athleteId, analytics, program: programInfo };
    }
    const reportAthlete = kind === "marathon" ? null : athleteId;
    const reportRoom = kind === "group" || kind === "attendance" ? roomId : null;
    if (kind === "group") { /* room report, no single athlete */ }
    if ((kind === "weekly" || kind === "monthly" || kind === "athlete" || kind === "program") && !reportAthlete) return fail("invalid", 400);
    if (reportAthlete && !isUuid(reportAthlete)) return fail("invalid", 400);
    const id = crypto.randomUUID(), now = Date.now();
    const title = text(input.title).slice(0, 120) || `${kind} report`;
    if (title.length < 2) return fail("invalid", 400);
    await db.prepare(`INSERT INTO coach_reports (id,coach_id,athlete_id,room_id,kind,assignment_id,marathon_event_id,period_start,period_end,title,content,coach_comment,sent_at,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,'',NULL,?)`)
      .bind(id, me, reportAthlete, reportRoom, kind, assignmentId, kind === "marathon" ? text(input.marathonEventId) : null,
        periodStart, periodEnd, title, JSON.stringify(content), now).run();
    return json({ reportId: id }, 201);
  }
  const reportMatch = path.match(/^\/api\/v1\/coach\/reports\/([0-9a-f-]{36})(?:\/(comment|send|content))?$/);
  if (reportMatch) {
    const [, reportId, action] = reportMatch;
    const report = await db.prepare("SELECT * FROM coach_reports WHERE id=?").bind(reportId).first();
    if (!report) return fail("missing", 404);
    const isOwner = isCoach && report.coach_id === me;
    const isAthleteRecipient = role === "athlete" && report.athlete_id === me && report.sent_at !== null;
    if (!isOwner && !isAthleteRecipient) return fail("missing", 404);
    if (!action && method === "GET") {
      let content = null; try { content = JSON.parse(report.content); } catch { content = null; }
      return json({
        report: {
          ...report, content,
          coachId: report.coach_id, athleteId: report.athlete_id, roomId: report.room_id,
          periodStart: report.period_start, periodEnd: report.period_end,
          coachComment: report.coach_comment, sentAt: report.sent_at, createdAt: report.created_at,
        },
      });
    }
    if (action === "content" && method === "GET") {
      let content = null; try { content = JSON.parse(report.content); } catch { content = null; }
      return json({ content });
    }
    if (!isOwner) return fail("role", 403);
    if (action === "comment" && method === "PUT") {
      const input = await read();
      const comment = text(input.coachComment).slice(0, 1000);
      await db.prepare("UPDATE coach_reports SET coach_comment=? WHERE id=? AND coach_id=?").bind(comment, reportId, me).run();
      return json({ ok: true });
    }
    if (action === "send" && method === "POST") {
      if (!await limited(db, me, "publish", 10)) return fail("rate", 429);
      if (!report.athlete_id) return fail("conflict", 409);
      const now = Date.now();
      await db.prepare("UPDATE coach_reports SET sent_at=? WHERE id=? AND coach_id=?").bind(now, reportId, me).run();
      await notify(db, report.athlete_id, me, "message", "coach_report", reportId);
      return json({ ok: true, sentAt: now });
    }
    return fail("missing", 404);
  }

  // ---------- IRON AI coach assistant (deterministic drafts) ----------
  if (path === "/api/v1/coach/ai/insights" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const athleteId = text(url.searchParams.get("athleteId")) || null;
    if (athleteId) {
      const rel = await clientRow(db, me, athleteId);
      if (!coachCanSeeClient(rel)) return fail("missing", 404);
    }
    return json({ insights: await coachInsights(db, me, athleteId), engine: "rules" });
  }
  if (path === "/api/v1/coach/ai/drafts" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const { results } = await db.prepare("SELECT id,athlete_id athleteId,kind,payload,status,created_at createdAt,updated_at updatedAt FROM coach_ai_drafts WHERE coach_id=? ORDER BY created_at DESC,id DESC LIMIT 50").bind(me).all();
    return json({ drafts: results.map((d) => { let p = null; try { p = JSON.parse(d.payload); } catch { p = null; } return { ...d, payload: p }; }) });
  }
  if (path === "/api/v1/coach/ai/drafts" && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    if (!await limited(db, me, "ai", 30)) return fail("rate", 429);
    const input = await read();
    const kind = text(input.kind);
    if (!["program", "summary", "alternatives", "plan"].includes(kind)) return fail("invalid", 400);
    const athleteId = text(input.athleteId) || null;
    if (athleteId) {
      const rel = await clientRow(db, me, athleteId);
      if (!coachCanSeeClient(rel)) return fail("missing", 404);
    }
    let payload = null;
    if (kind === "program") {
      const programId = text(input.programId);
      if (!isUuid(programId)) return fail("invalid", 400);
      const program = await db.prepare("SELECT * FROM coach_programs WHERE id=? AND owner_id=?").bind(programId, me).first();
      if (!program) return fail("missing", 404);
      payload = {
        title: (program.title + " (AI draft)").slice(0, 120), kind: program.kind, durationDays: program.duration_days,
        goal: program.goal, items: parseJsonArray(program.items), sourceProgramId: program.id, sourceVersion: program.version,
      };
    } else if (kind === "summary") {
      if (!athleteId) return fail("invalid", 400);
      const { categories } = await consentCategoriesFor(db, me, athleteId);
      if (!categories.includes("training")) return fail("consent", 403);
      const analytics = await athleteAnalytics(db, me, athleteId, 30);
      const lines = [
        `Sessions (30d): ${analytics.sessions}`,
        `Minutes (30d): ${analytics.minutes}`,
        `Assignment completion: ${analytics.assignments.completionPct ?? "n/a"}% (${analytics.assignments.done + analytics.assignments.partial}/${analytics.assignments.planned})`,
        `Active days: ${analytics.activeDays}`,
      ];
      payload = { athleteId, days: 30, lines, analytics: { sessions: analytics.sessions, minutes: analytics.minutes, completionPct: analytics.assignments.completionPct } };
    } else if (kind === "alternatives") {
      const programId = text(input.programId);
      let items = null;
      if (isUuid(programId)) {
        const program = await db.prepare("SELECT * FROM coach_programs WHERE id=? AND owner_id=?").bind(programId, me).first();
        if (!program) return fail("missing", 404);
        items = parseJsonArray(program.items);
        payload = { programId, items };
      } else {
        const parsed = parseItems(input.items);
        if (!parsed) return fail("invalid", 400);
        items = parsed;
        payload = { programId: null, items };
      }
      const missing = [];
      for (const w of items) for (const ex of w.main) if (!ex.alternative) missing.push({ workout: w.title, exercise: ex.exercise });
      payload.missingAlternatives = missing;
    } else {
      // plan
      let daysPerWeek = 3;
      if (athleteId) {
        const { categories } = await consentCategoriesFor(db, me, athleteId);
        if (categories.includes("profile")) {
          const row = await db.prepare("SELECT days_per_week FROM ai_profiles WHERE user_id=?").bind(athleteId).first();
          if (row?.days_per_week) daysPerWeek = row.days_per_week;
        }
      }
      const suggested = [];
      const step = Math.max(1, Math.floor(7 / daysPerWeek));
      for (let i = 0; i < daysPerWeek; i++) suggested.push(dayPlusStr(i * step));
      payload = { athleteId, daysPerWeek, suggestedDates: suggested };
    }
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare("INSERT INTO coach_ai_drafts (id,coach_id,athlete_id,kind,payload,status,created_at,updated_at) VALUES (?,?,?,?,?, 'draft',?,?)")
      .bind(id, me, athleteId, kind, JSON.stringify(payload), now, now).run();
    return json({ draftId: id, kind, payload }, 201);
  }
  const draftMatch = path.match(/^\/api\/v1\/coach\/ai\/drafts\/([0-9a-f-]{36})\/(apply|discard)$/);
  if (draftMatch && method === "POST") {
    const denied = await coachOnly(); if (denied) return denied;
    const [, draftId, action] = draftMatch;
    const draft = await db.prepare("SELECT * FROM coach_ai_drafts WHERE id=? AND coach_id=?").bind(draftId, me).first();
    if (!draft) return fail("missing", 404);
    if (draft.status !== "draft") return fail("conflict", 409);
    const now = Date.now();
    if (action === "discard") {
      await db.prepare("UPDATE coach_ai_drafts SET status='discarded',updated_at=? WHERE id=?").bind(now, draftId).run();
      return json({ ok: true });
    }
    let payload = null; try { payload = JSON.parse(draft.payload); } catch { payload = null; }
    if (!payload) return fail("conflict", 409);
    let result = { ok: true };
    if (draft.kind === "program") {
      const programId = crypto.randomUUID();
      await db.prepare(`INSERT INTO coach_programs (id,owner_id,title,kind,duration_days,goal,items,status,version,is_template,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?, 'draft',1,0,?,?)`)
        .bind(programId, me, payload.title, payload.kind, payload.durationDays, payload.goal ?? "", serializeItems(parseItems(payload.items) ?? payload.items), now, now).run();
      await snapshotProgram(db, { id: programId, version: 1, title: payload.title, kind: payload.kind, duration_days: payload.durationDays, goal: payload.goal ?? "", items: serializeItems(payload.items), status: "draft" }, now);
      result.programId = programId;
    } else if (draft.kind === "summary") {
      const reportId = crypto.randomUUID();
      await db.prepare(`INSERT INTO coach_reports (id,coach_id,athlete_id,room_id,kind,period_start,period_end,title,content,coach_comment,sent_at,created_at)
        VALUES (?,?,?,NULL,'athlete',?,?,?, ?, '',NULL,?)`)
        .bind(reportId, me, payload.athleteId, daysAgoStr(29), todayStr(), "AI summary draft".slice(0, 120), JSON.stringify(payload), now).run();
      result.reportId = reportId;
    } else if (draft.kind === "plan") {
      const created = [];
      for (const day of payload.suggestedDates ?? []) {
        if (!dayOk(day)) continue;
        const id = crypto.randomUUID();
        const startsAt = dayTs(day) + 9 * 3600e3;
        await db.prepare(`INSERT INTO coach_calendar_events (id,coach_id,athlete_id,room_id,title,kind,starts_at,ends_at,timezone,recurrence,notes,created_at,updated_at)
          VALUES (?,?,?,?,?, 'client_training',?,?,'UTC','none','Planned by IRON AI draft',?,?)`)
          .bind(id, me, payload.athleteId ?? null, null, "Planned session", startsAt, startsAt + 3600e3, now, now).run();
        created.push(id);
      }
      result.eventIds = created;
    } else if (draft.kind === "alternatives") {
      const parsed = parseItems(payload.items);
      if (!parsed) return fail("invalid", 400);
      if (!payload.programId) {
        const programId = crypto.randomUUID();
        const title = "Alternatives draft workout".slice(0, 120);
        await db.prepare(`INSERT INTO coach_programs (id,owner_id,title,kind,duration_days,goal,items,status,version,is_template,created_at,updated_at)
          VALUES (?,?,?,?,?,?,?, 'draft',1,0,?,?)`)
          .bind(programId, me, title, "single", 1, "", serializeItems(parsed), now, now).run();
        await snapshotProgram(db, { id: programId, version: 1, title, kind: "single", duration_days: 1, goal: "", items: serializeItems(parsed), status: "draft" }, now);
        result.programId = programId;
      } else {
        const program = await db.prepare("SELECT * FROM coach_programs WHERE id=? AND owner_id=?").bind(payload.programId, me).first();
        if (!program) return fail("missing", 404);
        const version = program.version + 1;
        await db.prepare("UPDATE coach_programs SET items=?,version=?,updated_at=? WHERE id=?").bind(serializeItems(parsed), version, now, program.id).run();
        await snapshotProgram(db, { ...program, items: serializeItems(parsed), version }, now);
        result.programVersion = version;
      }
    }
    await db.prepare("UPDATE coach_ai_drafts SET status='applied',updated_at=? WHERE id=?").bind(now, draftId).run();
    return json(result);
  }

  // ---------- Room (own space summary; full management via legacy rooms API) ----------
  if (path === "/api/v1/coach/room" && method === "GET") {
    const denied = await coachOnly(); if (denied) return denied;
    const { results } = await db.prepare(`SELECT r.id,r.title,r.description,r.accent,r.invite,
      (SELECT COUNT(*) FROM room_members m WHERE m.room_id=r.id) memberCount,m.archived,m.direction,m.level
      FROM rooms r LEFT JOIN coach_room_meta m ON m.room_id=r.id WHERE r.owner_id=? ORDER BY r.title,r.id`).bind(me).all();
    return json({ rooms: results.map((r) => ({ ...r, archived: (r.archived ?? 0) === 1 })) });
  }

  return fail("missing", 404);
}
