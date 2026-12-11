// IRON ECO 1.0.0 sidecar. Mounted at /api/v1/eco/* before the legacy
// community() handler. Legacy eco_activities (walk/cycle/plogging/volunteer
// minutes with Sync V2 triggers) and the IRON SOCIAL eco snapshot stay
// untouched: rich eco_records mirror a legacy row for mapped categories.
// Teams are reused from IRON ARENA (arena_teams/arena_team_members), room
// access from IRON ROOM, notifications go to social_notifications like
// ARENA. Server rules: records are owner-only (foreign rows 404), photos
// make a record "documented" but never "verified" — only the organizer of
// the linked eco event/challenge can verify, self-declared values are never
// presented as verified; quantity limits per unit; duplicate submissions
// are deduplicated by (user_id, client_id); minors (ai_profiles.birth_year)
// cannot enter open events/challenges without a room and are hidden from
// public stats; achievements only from facts; no invented CO2/saved-tree
// estimates and no mandatory geolocation (event place is free text).
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const categories = ["cleanup_area", "litter", "sorting", "recycling", "trees", "care", "eco_walk", "plogging", "cycling", "walking_routes", "reuse", "plastic_less", "resources", "public_initiative", "custom"];
const units = ["minutes", "kg", "items", "trees", "meters", "sessions"];
const unitLimits = { minutes: [1, 44640], kg: [100, 100000000], items: [1, 1000000], trees: [1, 100000], meters: [1, 10000000], sessions: [1, 3660] };
const legacyMap = { eco_walk: "walk", walking_routes: "walk", cycling: "cycle", plogging: "plogging", public_initiative: "volunteer" };
// Built-in task catalog ids eco-task-01..30; difficulty 1..3 used for the
// level-aware recommendations endpoint (full localized texts live in the
// web cabinet catalog with the same ids).
const taskDifficulty = {};
for (let i = 1; i <= 30; i++) taskDifficulty[`eco-task-${String(i).padStart(2, "0")}`] = (i % 3) + 1;
const challengeNext = { open: ["active", "cancelled"], active: ["finished", "cancelled"], finished: [], cancelled: [] };
const eventNext = { draft: ["registration", "cancelled"], registration: ["active", "cancelled"], active: ["finished", "cancelled"], finished: [], cancelled: [] };
const eventKinds = ["cleanup", "planting", "eco_sport", "team_action", "marathon", "volunteer"];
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
function encodeCursor(ts, id) { return btoa(`${ts}~${id}`).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", ""); }
function decodeCursor(raw) {
  if (!raw || raw.length > 80) return null;
  try {
    const joined = raw.replaceAll("-", "+").replaceAll("_", "/");
    const padded = joined + "=".repeat((4 - (joined.length % 4)) % 4);
    const [ts, id] = atob(padded).split("~");
    const stamp = Number(ts);
    if (!Number.isInteger(stamp) || stamp <= 0 || !uuidPattern.test(id ?? "")) return null;
    return { ts: stamp, id };
  } catch { return null; }
}
function pageLimit(url) {
  const raw = Number(url.searchParams.get("limit"));
  if (!Number.isFinite(raw) || raw <= 0) return 20;
  return Math.min(50, Math.max(1, Math.floor(raw)));
}
async function limited(db, user, action, max) {
  const now = Date.now();
  const row = await db.prepare(`INSERT INTO eco_limits VALUES (?,1,?) ON CONFLICT(bucket)
    DO UPDATE SET n=CASE WHEN reset_at<=? THEN 1 ELSE n+1 END,
    reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING n`)
    .bind(`${user}:${action}`, now + 60000, now, now, now + 60000).first();
  return !!row && row.n <= max;
}
async function notify(db, recipient, actor, targetType, targetId) {
  if (!recipient || recipient === actor) return;
  const pref = await db.prepare("SELECT notify_results FROM eco_prefs WHERE user_id=?").bind(recipient).first();
  if (pref && pref.notify_results === 0) return;
  await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
    .bind(crypto.randomUUID(), recipient, actor, "event", targetType, targetId, Date.now()).run();
}
async function isMinor(db, userId) {
  const row = await db.prepare("SELECT birth_year FROM ai_profiles WHERE user_id=?").bind(userId).first();
  return !!row?.birth_year && (new Date().getUTCFullYear() - row.birth_year) < 18;
}
async function isSuspended(db, userId) {
  const row = await db.prepare("SELECT 1 FROM account_suspensions WHERE user_id=?").bind(userId).first();
  return !!row;
}
async function roomAccess(db, me, roomId) {
  if (!roomId) return false;
  const row = await db.prepare(`SELECT 1 FROM rooms r WHERE r.id=? AND (r.owner_id=? OR EXISTS(SELECT 1 FROM room_members WHERE room_id=r.id AND user_id=?))`)
    .bind(roomId, me, me).first();
  return !!row;
}
async function teamMember(db, me, teamId) {
  if (!teamId) return false;
  const row = await db.prepare("SELECT 1 FROM arena_team_members WHERE team_id=? AND user_id=?").bind(teamId, me).first();
  return !!row;
}
function toStored(unit, displayValue) {
  if (typeof displayValue !== "number" || !Number.isFinite(displayValue)) return null;
  if (unit === "kg") return Math.round(displayValue * 1000);
  return Number.isInteger(displayValue) ? displayValue : null;
}
async function history(db, recordId, actor, action, note = "") {
  await db.prepare("INSERT INTO eco_record_history (id,record_id,actor_id,action,note,created_at) VALUES (?,?,?,?,?,?)")
    .bind(crypto.randomUUID(), recordId, actor, action, String(note).slice(0, 240), Date.now()).run();
}
async function award(db, userId, kind, refId, detail) {
  await db.prepare(`INSERT INTO eco_achievements (id,user_id,kind,ref_id,detail,created_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(user_id,kind,ref_id) DO NOTHING`)
    .bind(crypto.randomUUID(), userId, kind, refId, String(detail ?? "").slice(0, 240), Date.now()).run();
}
function weekKey(day) {
  const d = new Date(day + "T00:00:00Z");
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}
async function evaluateAchievements(db, userId) {
  const [totals, cats, days, tasksDone, published] = await db.batch([
    db.prepare("SELECT COUNT(*) n, COALESCE(SUM(minutes),0) minutes FROM eco_records WHERE user_id=?").bind(userId),
    db.prepare("SELECT category,COUNT(*) n,COALESCE(SUM(minutes),0) minutes FROM eco_records WHERE user_id=? GROUP BY category").bind(userId),
    db.prepare("SELECT DISTINCT activity_day FROM eco_records WHERE user_id=? AND activity_day>=?").bind(userId, daysAgoStr(35)),
    db.prepare("SELECT COUNT(*) n FROM eco_task_progress WHERE user_id=? AND state='done'").bind(userId),
    db.prepare("SELECT COUNT(*) n FROM community_posts WHERE author_id=? AND source='eco' AND kind IN ('result','achievement')").bind(userId),
  ]);
  const byCat = Object.fromEntries(cats.results.map((r) => [r.category, r]));
  const catCount = (...names) => names.reduce((s, n) => s + (byCat[n]?.n ?? 0), 0);
  const dayList = days.results.map((r) => r.activity_day);
  const since7 = daysAgoStr(6);
  if (tasksDone.results[0].n > 0 || totals.results[0].n > 0) await award(db, userId, "first_step", "", "first eco activity or task");
  if (totals.results[0].n >= 10) await award(db, userId, "defender", "", "10 eco activities");
  if (catCount("eco_walk", "walking_routes", "cycling", "plogging") >= 5) await award(db, userId, "eco_athlete", "", "5 sporty eco activities");
  if (dayList.filter((d) => d >= since7).length >= 5) await award(db, userId, "green_week", "", "activities on 5 days in 7 days");
  if (new Set(dayList.map(weekKey)).size >= 4) await award(db, userId, "green_month", "", "activities in 4 weeks");
  if (catCount("cleanup_area", "litter", "plogging") >= 3) await award(db, userId, "clean_area", "", "3 cleanup activities");
  if (catCount("reuse") >= 3) await award(db, userId, "second_life", "", "3 reuse activities");
  if ((byCat.public_initiative?.minutes ?? 0) >= 300) await award(db, userId, "volunteer", "", "300 volunteer minutes");
  const achCount = await db.prepare("SELECT COUNT(*) n FROM eco_achievements WHERE user_id=? AND kind<>'ambassador'").bind(userId).first();
  if (achCount.n >= 5 && published.results[0].n >= 1) await award(db, userId, "ambassador", "", "5 achievements and a SOCIAL publication");
}
const recordColumns = `r.id,r.category,r.title,r.description,r.activity_day activityDay,r.minutes,r.quantity,r.unit,
  r.confirm_state confirmState,r.reject_reason rejectReason,r.event_id eventId,r.challenge_id challengeId,r.task_id taskId,
  r.legacy_id legacyId,r.created_at createdAt,r.updated_at updatedAt,r.user_id userId,
  CASE WHEN r.photo_data IS NOT NULL THEN 1 ELSE 0 END hasPhoto`;
const recordSelect = `SELECT ${recordColumns}
  FROM eco_records r`;
async function ownRecord(db, me, id, withPhoto = false) {
  const row = await db.prepare(`SELECT ${recordColumns}${withPhoto ? ",r.photo_data photoData" : ""} FROM eco_records r WHERE r.id=? AND r.user_id=?`).bind(id, me).first();
  return row ?? null;
}
function parseRecordInput(input, existing = null) {
  const category = text(input.category) || existing?.category || "";
  const title = text(input.title) || existing?.title || "";
  const description = input.description !== undefined ? text(input.description) : (existing?.description ?? "");
  const date = text(input.date) || existing?.activityDay || "";
  const minutes = input.minutes !== undefined ? input.minutes : existing?.minutes;
  const unit = text(input.unit) || existing?.unit || "sessions";
  if (!categories.includes(category) || title.length < 2 || title.length > 120 || description.length > 500) return null;
  if (!dayOk(date) || date > todayStr()) return null;
  if (!whole(minutes, 1, 600)) return null;
  if (!units.includes(unit)) return null;
  let quantity = existing?.quantity ?? null;
  if (Object.hasOwn(input, "quantity")) {
    quantity = input.quantity === null || input.quantity === "" || input.quantity === undefined ? null : toStored(unit, input.quantity);
    if (input.quantity !== null && input.quantity !== "" && input.quantity !== undefined) {
      const [lo, hi] = unitLimits[unit];
      if (quantity === null || quantity < lo || quantity > hi) return null;
    }
  } else if (unit !== (existing?.unit ?? unit) && quantity !== null) quantity = null;
  let photo = existing?.photoData ?? null;
  if (Object.hasOwn(input, "photoData")) {
    photo = input.photoData;
    if (photo !== null && (typeof photo !== "string" || photo.length > 262144 || !photoPattern.test(photo))) return null;
  }
  return { category, title, description, date, minutes, unit, quantity, photo };
}
async function statsFor(db, userId, range) {
  const since = range === "all" ? "0001-01-01" : daysAgoStr(range === "7" ? 6 : range === "30" ? 29 : 89);
  const [cats, byUnit, daily, tasksDone, distinctDays] = await db.batch([
    db.prepare(`SELECT category,COUNT(*) activities,COALESCE(SUM(minutes),0) minutes FROM eco_records
      WHERE user_id=? AND activity_day>=? GROUP BY category ORDER BY category`).bind(userId, since),
    db.prepare(`SELECT unit,COALESCE(SUM(quantity),0) total,COUNT(*) n FROM eco_records
      WHERE user_id=? AND activity_day>=? AND quantity IS NOT NULL GROUP BY unit ORDER BY unit`).bind(userId, since),
    db.prepare(`SELECT activity_day day,COUNT(*) activities,COALESCE(SUM(minutes),0) minutes FROM eco_records
      WHERE user_id=? AND activity_day>=? GROUP BY activity_day ORDER BY activity_day`).bind(userId, range === "all" ? daysAgoStr(89) : since),
    db.prepare(`SELECT COUNT(*) n FROM eco_task_progress WHERE user_id=? AND state='done' AND done_at>=?`)
      .bind(userId, range === "all" ? 0 : Date.parse(since + "T00:00:00Z")) ,
    db.prepare(`SELECT COUNT(DISTINCT activity_day) n FROM eco_records WHERE user_id=? AND activity_day>=?`).bind(userId, since),
  ]);
  const catMap = Object.fromEntries(cats.results.map((r) => [r.category, r]));
  const challengesDone = await db.prepare(`SELECT COUNT(*) n FROM eco_challenge_results r JOIN eco_challenges c ON c.id=r.challenge_id
    WHERE r.user_id=? AND r.state='verified' AND r.value>=c.target_value`).bind(userId).first();
  // Per-category quantity sums (units are never mixed across metrics).
  const qtyByCategory = await db.prepare(`SELECT category,unit,COALESCE(SUM(quantity),0) total FROM eco_records
    WHERE user_id=? AND activity_day>=? AND quantity IS NOT NULL GROUP BY category,unit`).bind(userId, since).all();
  const qty = (catNames, unit) => qtyByCategory.results.filter((r) => catNames.includes(r.category) && r.unit === unit).reduce((s, r) => s + r.total, 0);
  const contribution = {
    tasksDone: tasksDone.results[0].n,
    activities: cats.results.reduce((s, r) => s + r.activities, 0),
    volunteerMinutes: catMap.public_initiative?.minutes ?? 0,
    wasteGrams: qty(["cleanup_area", "litter", "plogging"], "kg"),
    recycledGrams: qty(["recycling", "sorting"], "kg"),
    trees: qty(["trees"], "trees"),
    walkMeters: qty(["eco_walk", "walking_routes"], "meters"),
    cycleMeters: qty(["cycling"], "meters"),
    challengeGoalsMet: challengesDone.n,
  };
  const teamEvents = await db.prepare(`SELECT COUNT(*) n FROM eco_event_entries en JOIN eco_events e ON e.id=en.event_id
    WHERE en.user_id=? AND e.status='finished'`).bind(userId).first();
  contribution.teamEventsFinished = teamEvents.n;
  contribution.distinctDays = distinctDays.results[0].n;
  return { range, since, byCategory: cats.results, byUnit: byUnit.results, daily: daily.results, contribution };
}
function encodeDayCursor(day, id) { return btoa(`${day}~${id}`).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", ""); }
function decodeDayCursor(raw) {
  if (!raw || raw.length > 80) return null;
  try {
    const joined = raw.replaceAll("-", "+").replaceAll("_", "/");
    const padded = joined + "=".repeat((4 - (joined.length % 4)) % 4);
    const [day, id] = atob(padded).split("~");
    if (!dayOk(day) || !uuidPattern.test(id ?? "")) return null;
    return { day, id };
  } catch { return null; }
}
function places(rows) {
  let place = 0;
  return rows.map((row, index) => {
    if (index === 0 || row.value !== rows[index - 1].value) place = index + 1;
    return { ...row, place };
  });
}

export async function ecoRoute(context, url) {
  const { db, account, path, method, read } = context;
  if (!path.startsWith("/api/v1/eco/")) return null;
  if (!account) return fail("unauthorized", 401);
  const me = account.id;

  if (path === "/api/v1/eco/overview" && method === "GET") {
    const stats = await statsFor(db, me, "all");
    const [started, myChallenges, upcoming, recentAch] = await db.batch([
      db.prepare("SELECT task_id taskId,started_at startedAt FROM eco_task_progress WHERE user_id=? AND state='started' ORDER BY started_at DESC LIMIT 10").bind(me),
      db.prepare(`SELECT c.id,c.title,c.unit,c.target_value targetValue,c.ends_on endsOn,r.value myValue,r.state myState
        FROM eco_challenge_entries en JOIN eco_challenges c ON c.id=en.challenge_id
        LEFT JOIN eco_challenge_results r ON r.challenge_id=c.id AND r.user_id=en.user_id
        WHERE en.user_id=? AND c.status IN ('open','active') ORDER BY c.ends_on,c.id LIMIT 10`).bind(me),
      db.prepare(`SELECT e.id,e.title,e.kind,e.place_text placeText,e.remote_format remoteFormat,e.event_day eventDay,e.status
        FROM eco_event_entries en JOIN eco_events e ON e.id=en.event_id
        WHERE en.user_id=? AND e.status IN ('registration','active') ORDER BY e.event_day,e.id LIMIT 10`).bind(me),
      db.prepare("SELECT id,kind,ref_id refId,detail,created_at createdAt FROM eco_achievements WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT 10").bind(me),
    ]);
    const openChallenges = await db.prepare(`SELECT id,title,unit,target_value targetValue,ends_on endsOn,team_id teamId
      FROM eco_challenges WHERE status='open' ORDER BY ends_on DESC,id LIMIT 5`).all();
    return json({
      contribution: stats.contribution, startedTasks: started.results,
      myChallenges: myChallenges.results, upcomingEvents: upcoming.results,
      availableChallenges: openChallenges.results, recentAchievements: recentAch.results,
    });
  }

  if (path === "/api/v1/eco/stats" && method === "GET") {
    const range = text(url.searchParams.get("range")) || "all";
    if (!["7", "30", "90", "all"].includes(range)) return fail("invalid", 400);
    return json(await statsFor(db, me, range));
  }
  if (path === "/api/v1/eco/recommendations" && method === "GET") {
    const profile = await db.prepare("SELECT level FROM ai_profiles WHERE user_id=?").bind(me).first();
    const maxDiff = profile?.level === "advanced" ? 3 : profile?.level === "intermediate" ? 2 : 1;
    const ids = Object.entries(taskDifficulty).filter(([, d]) => d <= maxDiff).map(([id]) => id);
    return json({ level: profile?.level ?? "beginner", taskIds: ids });
  }
  if (path === "/api/v1/eco/workouts/mine" && method === "GET") {
    const { results } = await db.prepare(`SELECT id,title,minutes,completed_on completedOn FROM workouts
      WHERE user_id=? ORDER BY completed_on DESC,created_at DESC LIMIT 30`).bind(me).all();
    return json({ workouts: results });
  }

  // ---- Records -----------------------------------------------------------
  if (path === "/api/v1/eco/records" && method === "GET") {
    const category = text(url.searchParams.get("category"));
    if (category && !categories.includes(category)) return fail("invalid", 400);
    const limit = pageLimit(url);
    const cursor = decodeDayCursor(url.searchParams.get("cursor"));
    if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
    const { results } = await db.prepare(`${recordSelect} WHERE r.user_id=? ${category ? "AND r.category=?" : ""}
      ${cursor ? "AND (r.activity_day<? OR (r.activity_day=? AND r.id<?))" : ""}
      ORDER BY r.activity_day DESC,r.id DESC LIMIT ?`)
      .bind(me, ...(category ? [category] : []), ...(cursor ? [cursor.day, cursor.day, cursor.id] : []), limit + 1).all();
    const page = results.slice(0, limit);
    const last = page.at(-1);
    return json({ records: page, nextCursor: results.length > limit && last ? encodeDayCursor(last.activityDay, last.id) : null });
  }
  if (path === "/api/v1/eco/records" && method === "POST") {
    if (!await limited(db, me, "record", 30)) return fail("rate", 429);
    if (await isSuspended(db, me)) return fail("suspended", 403);
    const input = await read();
    const clientId = text(input.clientId).slice(0, 80);
    if (clientId) {
      const dup = await db.prepare(`${recordSelect} WHERE r.user_id=? AND r.client_id=?`).bind(me, clientId).first();
      if (dup) return json({ record: dup, deduped: true });
    }
    if (input.workoutId && !input.title) input.title = "";
    let workout = null;
    if (input.workoutId) {
      if (!isUuid(input.workoutId)) return fail("invalid", 400);
      workout = await db.prepare("SELECT title,minutes,completed_on FROM workouts WHERE id=? AND user_id=?").bind(input.workoutId, me).first();
      if (!workout) return fail("missing", 404);
      if (!text(input.title)) input.title = workout.title;
      if (input.date === undefined) input.date = workout.completed_on;
      if (input.minutes === undefined) input.minutes = workout.minutes;
      if (!text(input.category)) input.category = "custom";
    }
    const eventId = input.eventId ? text(input.eventId) : null;
    const challengeId = input.challengeId ? text(input.challengeId) : null;
    if (eventId !== null && !isUuid(eventId)) return fail("invalid", 400);
    if (challengeId !== null && !isUuid(challengeId)) return fail("invalid", 400);
    if (eventId) {
      const entry = await db.prepare("SELECT 1 FROM eco_event_entries WHERE event_id=? AND user_id=?").bind(eventId, me).first();
      if (!entry) return fail("conflict", 409);
    }
    if (challengeId) {
      const entry = await db.prepare("SELECT 1 FROM eco_challenge_entries WHERE challenge_id=? AND user_id=?").bind(challengeId, me).first();
      if (!entry) return fail("conflict", 409);
    }
    const taskId = text(input.taskId) || "";
    if (taskId && !Object.hasOwn(taskDifficulty, taskId)) return fail("invalid", 400);
    const parsed = parseRecordInput(input);
    if (!parsed) return fail("invalid", 400);
    const id = crypto.randomUUID(), now = Date.now();
    const legacy = legacyMap[parsed.category];
    const legacyId = legacy ? crypto.randomUUID() : null;
    const state = parsed.photo ? "documented" : "declared";
    const statements = [];
    if (legacyId) statements.push(db.prepare("INSERT INTO eco_activities VALUES (?,?,?,?,?)").bind(legacyId, me, legacy, parsed.date, parsed.minutes));
    statements.push(db.prepare(`INSERT INTO eco_records (id,user_id,client_id,legacy_id,category,title,description,activity_day,minutes,quantity,unit,photo_data,confirm_state,event_id,challenge_id,task_id,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id, me, clientId, legacyId, parsed.category, parsed.title, parsed.description, parsed.date, parsed.minutes,
        parsed.quantity, parsed.unit, parsed.photo, state, eventId, challengeId, taskId, now, now));
    await db.batch(statements);
    await history(db, id, me, "created", parsed.category);
    if (parsed.photo) await history(db, id, me, "documented", "");
    await evaluateAchievements(db, me);
    const record = await ownRecord(db, me, id);
    return json({ record }, 201);
  }
  const recordMatch = path.match(/^\/api\/v1\/eco\/records\/([0-9a-f-]{36})(?:\/(history|review|publish))?$/);
  if (recordMatch) {
    const [, recordId, action] = recordMatch;
    if (!action && method === "GET") {
      const record = await ownRecord(db, me, recordId, true);
      return record ? json({ record }) : fail("missing", 404);
    }
    if (!action && method === "PUT") {
      if (!await limited(db, me, "record", 30)) return fail("rate", 429);
      const existing = await ownRecord(db, me, recordId, true);
      if (!existing) return fail("missing", 404);
      if (existing.confirmState === "verified") return fail("conflict", 409);
      const parsed = parseRecordInput(await read(), existing);
      if (!parsed) return fail("invalid", 400);
      const now = Date.now();
      const state = existing.confirmState === "rejected" ? "declared" : (parsed.photo ? "documented" : "declared");
      await db.prepare(`UPDATE eco_records SET category=?,title=?,description=?,activity_day=?,minutes=?,quantity=?,unit=?,photo_data=?,confirm_state=?,reject_reason='',updated_at=? WHERE id=? AND user_id=?`)
        .bind(parsed.category, parsed.title, parsed.description, parsed.date, parsed.minutes, parsed.quantity, parsed.unit, parsed.photo, state, now, recordId, me).run();
      const legacy = legacyMap[parsed.category];
      if (existing.legacyId && legacy) {
        await db.prepare("UPDATE eco_activities SET activity=?,activity_day=?,minutes=? WHERE id=? AND user_id=?").bind(legacy, parsed.date, parsed.minutes, existing.legacyId, me).run();
      } else if (existing.legacyId && !legacy) {
        await db.prepare("DELETE FROM eco_activities WHERE id=? AND user_id=?").bind(existing.legacyId, me).run();
        await db.prepare("UPDATE eco_records SET legacy_id=NULL WHERE id=?").bind(recordId).run();
      } else if (!existing.legacyId && legacy) {
        const legacyId = crypto.randomUUID();
        await db.prepare("INSERT INTO eco_activities VALUES (?,?,?,?,?)").bind(legacyId, me, legacy, parsed.date, parsed.minutes).run();
        await db.prepare("UPDATE eco_records SET legacy_id=? WHERE id=?").bind(legacyId, recordId).run();
      }
      await history(db, recordId, me, "updated", parsed.category);
      if (parsed.photo && parsed.photo !== existing.photoData) await history(db, recordId, me, "documented", "");
      await evaluateAchievements(db, me);
      return json({ record: await ownRecord(db, me, recordId) });
    }
    if (!action && method === "DELETE") {
      const existing = await ownRecord(db, me, recordId);
      if (!existing) return fail("missing", 404);
      if (existing.confirmState === "verified") return fail("conflict", 409);
      await db.batch([
        db.prepare("DELETE FROM eco_records WHERE id=? AND user_id=?").bind(recordId, me),
        ...(existing.legacyId ? [db.prepare("DELETE FROM eco_activities WHERE id=? AND user_id=?").bind(existing.legacyId, me)] : []),
      ]);
      return json({ ok: true });
    }
    if (action === "history" && method === "GET") {
      const record = await db.prepare("SELECT r.user_id userId,e.owner_id eventOwnerId,c.owner_id challengeOwnerId FROM eco_records r LEFT JOIN eco_events e ON e.id=r.event_id LEFT JOIN eco_challenges c ON c.id=r.challenge_id WHERE r.id=?")
        .bind(recordId).first();
      if (!record || (record.userId !== me && record.eventOwnerId !== me && record.challengeOwnerId !== me)) return fail("missing", 404);
      const { results } = await db.prepare(`SELECT h.id,h.action,h.note,h.created_at createdAt,u.name actorName
        FROM eco_record_history h JOIN users u ON u.id=h.actor_id WHERE h.record_id=? ORDER BY h.created_at,h.id LIMIT 100`).bind(recordId).all();
      return json({ history: results });
    }
    if (action === "review" && method === "POST") {
      if (!await limited(db, me, "review", 60)) return fail("rate", 429);
      const record = await db.prepare(`SELECT r.user_id userId,r.confirm_state state,e.owner_id eventOwnerId,c.owner_id challengeOwnerId,r.event_id eventId,r.challenge_id challengeId
        FROM eco_records r LEFT JOIN eco_events e ON e.id=r.event_id LEFT JOIN eco_challenges c ON c.id=r.challenge_id WHERE r.id=?`).bind(recordId).first();
      if (!record) return fail("missing", 404);
      const organizer = record.eventOwnerId === me ? record.eventOwnerId : record.challengeOwnerId === me ? record.challengeOwnerId : null;
      if (!organizer) return fail("role", 403);
      if (record.userId === me) return fail("conflict", 409);
      if (!["declared", "documented"].includes(record.state)) return fail("conflict", 409);
      const input = await read();
      const decision = text(input.decision);
      const reason = text(input.reason).slice(0, 240);
      if (!["verify", "reject"].includes(decision)) return fail("invalid", 400);
      if (decision === "reject" && !reason) return fail("invalid", 400);
      const now = Date.now();
      if (decision === "verify") {
        await db.prepare("UPDATE eco_records SET confirm_state='verified',reject_reason='',updated_at=? WHERE id=?").bind(now, recordId).run();
        await history(db, recordId, me, "verified", "");
        if (record.eventId && record.challengeId === null) { /* event-verified, no extra award */ }
      } else {
        await db.prepare("UPDATE eco_records SET confirm_state='rejected',reject_reason=?,updated_at=? WHERE id=?").bind(reason, now, recordId).run();
        await history(db, recordId, me, "rejected", reason);
      }
      await notify(db, record.userId, me, decision === "verify" ? "eco_record" : "eco_record", recordId);
      return json({ ok: true });
    }
    if (action === "publish" && method === "POST") {
      if (!await limited(db, me, "publish", 10)) return fail("rate", 429);
      const record = await ownRecord(db, me, recordId);
      if (!record || record.confirmState === "rejected") return fail("missing", 404);
      const published = await db.prepare("SELECT 1 FROM community_posts WHERE source_ref=? AND author_id=?").bind(recordId, me).first();
      if (published) return fail("conflict", 409);
      const qtyText = record.quantity ? ` · ${record.unit === "kg" ? record.quantity / 1000 + " kg" : record.quantity + " " + record.unit}` : "";
      const body = `${record.title} · ${record.minutes} min${qtyText} · ${record.activityDay}`.slice(0, 600);
      const id = crypto.randomUUID();
      await db.prepare("INSERT INTO community_posts (id,author_id,room_id,body,created_at,kind,source,source_ref) VALUES (?,?,NULL,?,?,?,?,?)")
        .bind(id, me, body, Date.now(), "result", "eco", recordId).run();
      await evaluateAchievements(db, me);
      return json({ postId: id }, 201);
    }
    return fail("missing", 404);
  }

  // ---- Tasks --------------------------------------------------------------
  if (path === "/api/v1/eco/tasks/progress" && method === "GET") {
    const { results } = await db.prepare(`SELECT task_id taskId,state,record_id recordId,started_at startedAt,done_at doneAt
      FROM eco_task_progress WHERE user_id=? ORDER BY started_at`).bind(me).all();
    return json({ progress: results });
  }
  const taskMatch = path.match(/^\/api\/v1\/eco\/tasks\/([a-z0-9-]{2,40})\/(start|complete)$/);
  if (taskMatch && method === "POST") {
    const [, taskId, action] = taskMatch;
    if (!Object.hasOwn(taskDifficulty, taskId)) return fail("invalid", 400);
    if (!await limited(db, me, "task", 60)) return fail("rate", 429);
    const now = Date.now();
    if (action === "start") {
      await db.prepare(`INSERT INTO eco_task_progress (user_id,task_id,state,started_at) VALUES (?,?, 'started',?)
        ON CONFLICT(user_id,task_id) DO NOTHING`).bind(me, taskId, now).run();
      return json({ ok: true }, 201);
    }
    const recordId = text((await read()).recordId);
    if (!isUuid(recordId)) return fail("invalid", 400);
    const record = await ownRecord(db, me, recordId);
    if (!record) return fail("missing", 404);
    await db.prepare(`INSERT INTO eco_task_progress (user_id,task_id,record_id,state,started_at,done_at) VALUES (?,?,?,'done',?,?)
      ON CONFLICT(user_id,task_id) DO UPDATE SET state='done',record_id=excluded.record_id,done_at=excluded.done_at`)
      .bind(me, taskId, recordId, now, now).run();
    if (!record.taskId) await db.prepare("UPDATE eco_records SET task_id=? WHERE id=? AND user_id=?").bind(taskId, recordId, me).run();
    await evaluateAchievements(db, me);
    return json({ ok: true });
  }

  // ---- Challenges (reuse ARENA teams) --------------------------------------
  if (path === "/api/v1/eco/challenges" && method === "GET") {
    const status = text(url.searchParams.get("status")), teamId = text(url.searchParams.get("teamId"));
    const mine = url.searchParams.get("mine") === "1", entered = url.searchParams.get("entered") === "1";
    if ((status && !["open", "active", "finished", "cancelled"].includes(status)) || (teamId && !isUuid(teamId))) return fail("invalid", 400);
    const clauses = ["1=1"], binds = [];
    if (status) { clauses.push("c.status=?"); binds.push(status); }
    if (mine) { clauses.push("c.owner_id=?"); binds.push(me); }
    if (entered) { clauses.push("EXISTS(SELECT 1 FROM eco_challenge_entries en WHERE en.challenge_id=c.id AND en.user_id=?)"); binds.push(me); }
    if (teamId) { clauses.push("c.team_id=?"); binds.push(teamId); }
    const { results } = await db.prepare(`SELECT c.id,c.title,c.description,c.rules,c.category,c.unit,c.target_value targetValue,
      c.starts_on startsOn,c.ends_on endsOn,c.team_id teamId,c.room_id roomId,c.status,c.report,c.owner_id ownerId,
      (SELECT COUNT(*) FROM eco_challenge_entries en WHERE en.challenge_id=c.id) participants
      FROM eco_challenges c WHERE ${clauses.join(" AND ")} ORDER BY c.created_at DESC,c.id DESC LIMIT 50`).bind(...binds).all();
    return json({ challenges: results });
  }
  if (path === "/api/v1/eco/challenges" && method === "POST") {
    if (!await limited(db, me, "challenge", 20)) return fail("rate", 429);
    if (await isSuspended(db, me)) return fail("suspended", 403);
    const input = await read();
    const title = text(input.title), description = text(input.description), rules = text(input.rules);
    const category = text(input.category) || "custom", unit = text(input.unit);
    const startsOn = text(input.startsOn), endsOn = text(input.endsOn);
    if (title.length < 2 || title.length > 120 || description.length > 1000 || rules.length > 1500) return fail("invalid", 400);
    if (!categories.includes(category) || !units.includes(unit) || !dayOk(startsOn) || !dayOk(endsOn) || startsOn > endsOn) return fail("invalid", 400);
    const target = toStored(unit, input.targetValue);
    const [lo, hi] = unitLimits[unit];
    if (target === null || target < lo || target > hi) return fail("invalid", 400);
    const teamId = input.teamId ? text(input.teamId) : null;
    const roomId = input.roomId ? text(input.roomId) : null;
    if (teamId !== null && !isUuid(teamId)) return fail("invalid", 400);
    if (roomId !== null && !isUuid(roomId)) return fail("invalid", 400);
    if (teamId && !(await teamMember(db, me, teamId))) return fail("missing", 404);
    if (roomId && !(await roomAccess(db, me, roomId))) return fail("missing", 404);
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare(`INSERT INTO eco_challenges (id,owner_id,title,description,rules,category,unit,target_value,starts_on,ends_on,team_id,room_id,status,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'open',?,?)`)
      .bind(id, me, title, description, rules, category, unit, target, startsOn, endsOn, teamId, roomId, now, now).run();
    return json({ challengeId: id }, 201);
  }
  const chMatch = path.match(/^\/api\/v1\/eco\/challenges\/([0-9a-f-]{36})(?:\/(transition|entry|entries|result|ranking|results))?(?:\/([0-9a-f-]{36}))?(?:\/(review))?$/);
  if (chMatch) {
    const [, challengeId, section, subId, action] = chMatch;
    const ch = await db.prepare(`SELECT c.id,c.title,c.description,c.rules,c.category,c.unit,c.target_value targetValue,
      c.starts_on startsOn,c.ends_on endsOn,c.team_id teamId,c.room_id roomId,c.status,c.report,c.owner_id ownerId,
      (SELECT COUNT(*) FROM eco_challenge_entries en WHERE en.challenge_id=c.id) participants
      FROM eco_challenges c WHERE c.id=?`).bind(challengeId).first();
    if (!ch) return fail("missing", 404);
    if (ch.roomId && ch.ownerId !== me && !(await roomAccess(db, me, ch.roomId))) return fail("missing", 404);
    if (!section && method === "GET") {
      const [entry, result] = await db.batch([
        db.prepare("SELECT created_at createdAt FROM eco_challenge_entries WHERE challenge_id=? AND user_id=?").bind(challengeId, me),
        db.prepare("SELECT value,state,reject_reason rejectReason,submitted_at submittedAt FROM eco_challenge_results WHERE challenge_id=? AND user_id=?").bind(challengeId, me),
      ]);
      return json({ challenge: ch, myEntry: entry.results[0] ?? null, myResult: result.results[0] ?? null, isOwner: ch.ownerId === me });
    }
    if (section === "transition" && method === "POST") {
      if (ch.ownerId !== me) return fail("role", 403);
      if (!await limited(db, me, "transition", 30)) return fail("rate", 429);
      const input = await read();
      const target = text(input.status);
      if (!challengeNext[ch.status].includes(target)) return fail("conflict", 409);
      const report = input.report !== undefined ? text(input.report).slice(0, 1500) : ch.report;
      if (target === "finished") {
        const open = await db.prepare("SELECT COUNT(*) n FROM eco_challenge_results WHERE challenge_id=? AND state='pending'").bind(challengeId).first();
        if (open.n > 0) return fail("conflict", 409);
      }
      const now = Date.now();
      await db.prepare("UPDATE eco_challenges SET status=?,report=?,finished_at=?,updated_at=? WHERE id=? AND owner_id=?")
        .bind(target, report, target === "finished" ? now : null, now, challengeId, me).run();
      if (target === "finished" && ch.teamId) {
        const { results } = await db.prepare(`SELECT user_id FROM eco_challenge_results WHERE challenge_id=? AND state='verified' AND value>=?`)
          .bind(challengeId, ch.targetValue).all();
        for (const row of results) await award(db, row.user_id, "team_power", challengeId, ch.title);
      }
      const { results: entrants } = await db.prepare("SELECT user_id FROM eco_challenge_entries WHERE challenge_id=?").bind(challengeId).all();
      for (const row of entrants) await notify(db, row.user_id, me, "eco_challenge", challengeId);
      return json({ ok: true, status: target });
    }
    if (section === "entries" && method === "GET") {
      const { results } = await db.prepare(`SELECT en.user_id userId,u.name,en.created_at createdAt
        FROM eco_challenge_entries en JOIN users u ON u.id=en.user_id WHERE en.challenge_id=? ORDER BY en.created_at,en.user_id LIMIT 200`).bind(challengeId).all();
      return json({ entries: results });
    }
    if (section === "entry" && method === "POST") {
      if (!await limited(db, me, "entry", 30)) return fail("rate", 429);
      if (await isSuspended(db, me)) return fail("suspended", 403);
      if (ch.status !== "open") return fail("conflict", 409);
      if (!ch.roomId && (await isMinor(db, me))) return fail("minor", 403);
      if (ch.teamId && !(await teamMember(db, me, ch.teamId))) return fail("role", 403);
      const inserted = await db.prepare("INSERT INTO eco_challenge_entries VALUES (?,?,?) ON CONFLICT DO NOTHING")
        .bind(challengeId, me, Date.now()).run();
      if (!inserted.meta.changes) return fail("conflict", 409);
      await notify(db, ch.ownerId, me, "eco_challenge", challengeId);
      return json({ ok: true }, 201);
    }
    if (section === "entry" && method === "DELETE") {
      if (["finished", "cancelled"].includes(ch.status)) return fail("conflict", 409);
      const result = await db.prepare("SELECT state FROM eco_challenge_results WHERE challenge_id=? AND user_id=?").bind(challengeId, me).first();
      if (result && result.state === "verified") return fail("conflict", 409);
      await db.batch([
        db.prepare("DELETE FROM eco_challenge_results WHERE challenge_id=? AND user_id=?").bind(challengeId, me),
        db.prepare("DELETE FROM eco_challenge_entries WHERE challenge_id=? AND user_id=?").bind(challengeId, me),
      ]);
      return json({ ok: true });
    }
    if (section === "result" && method === "PUT" && !subId) {
      if (!await limited(db, me, "record", 30)) return fail("rate", 429);
      if (!["open", "active"].includes(ch.status)) return fail("conflict", 409);
      const entry = await db.prepare("SELECT 1 FROM eco_challenge_entries WHERE challenge_id=? AND user_id=?").bind(challengeId, me).first();
      if (!entry) return fail("conflict", 409);
      const existing = await db.prepare("SELECT state FROM eco_challenge_results WHERE challenge_id=? AND user_id=?").bind(challengeId, me).first();
      if (existing && existing.state === "verified") return fail("conflict", 409);
      const value = toStored(ch.unit, (await read()).value);
      const [lo, hi] = unitLimits[ch.unit];
      if (value === null || value < lo || value > hi) return fail("invalid", 400);
      await db.prepare(`INSERT INTO eco_challenge_results (challenge_id,user_id,value,state,submitted_at) VALUES (?,?,?,'pending',?)
        ON CONFLICT(challenge_id,user_id) DO UPDATE SET value=excluded.value,state='pending',reject_reason='',submitted_at=excluded.submitted_at,reviewed_by=NULL,reviewed_at=NULL`)
        .bind(challengeId, me, value, Date.now()).run();
      await notify(db, ch.ownerId, me, "eco_challenge", challengeId);
      return json({ ok: true, value }, 201);
    }
    if (section === "results" && method === "GET" && !subId) {
      if (ch.ownerId !== me) return fail("role", 403);
      const state = text(url.searchParams.get("state")) || "pending";
      if (!["pending", "verified", "rejected"].includes(state)) return fail("invalid", 400);
      const { results } = await db.prepare(`SELECT r.user_id userId,u.name,r.value,r.state,r.reject_reason rejectReason,r.submitted_at submittedAt
        FROM eco_challenge_results r JOIN users u ON u.id=r.user_id WHERE r.challenge_id=? AND r.state=? ORDER BY r.submitted_at,r.user_id LIMIT 200`)
        .bind(challengeId, state).all();
      return json({ results });
    }
    if (section === "results" && action === "review" && subId && method === "POST") {
      if (ch.ownerId !== me) return fail("role", 403);
      if (subId === me) return fail("conflict", 409);
      if (!await limited(db, me, "review", 60)) return fail("rate", 429);
      const input = await read();
      const decision = text(input.decision), reason = text(input.reason).slice(0, 240);
      if (!["verify", "reject"].includes(decision)) return fail("invalid", 400);
      if (decision === "reject" && !reason) return fail("invalid", 400);
      const result = await db.prepare("SELECT value,state FROM eco_challenge_results WHERE challenge_id=? AND user_id=?").bind(challengeId, subId).first();
      if (!result || result.state !== "pending") return fail("conflict", 409);
      const now = Date.now();
      if (decision === "verify") {
        await db.prepare("UPDATE eco_challenge_results SET state='verified',reject_reason='',reviewed_by=?,reviewed_at=? WHERE challenge_id=? AND user_id=?")
          .bind(me, now, challengeId, subId).run();
        if (ch.teamId && result.value >= ch.targetValue) await award(db, subId, "team_power", challengeId, ch.title);
      } else {
        await db.prepare("UPDATE eco_challenge_results SET state='rejected',reject_reason=?,reviewed_by=?,reviewed_at=? WHERE challenge_id=? AND user_id=?")
          .bind(reason, me, now, challengeId, subId).run();
      }
      await notify(db, subId, me, "eco_challenge", challengeId);
      return json({ ok: true });
    }
    if (section === "ranking" && method === "GET") {
      const { results } = await db.prepare(`SELECT r.user_id userId,u.name,r.value FROM eco_challenge_results r JOIN users u ON u.id=r.user_id
        WHERE r.challenge_id=? AND r.state='verified' ORDER BY r.value DESC,r.reviewed_at,r.user_id LIMIT 100`).bind(challengeId).all();
      return json({ unit: ch.unit, targetValue: ch.targetValue, rankings: places(results) });
    }
    return fail("missing", 404);
  }

  // ---- Events ----------------------------------------------------------------
  if (path === "/api/v1/eco/events" && method === "GET") {
    const status = text(url.searchParams.get("status"));
    const mine = url.searchParams.get("mine") === "1", entered = url.searchParams.get("entered") === "1";
    if (status && !["draft", "registration", "active", "finished", "cancelled"].includes(status)) return fail("invalid", 400);
    const clauses = [`(e.status<>'draft' OR e.owner_id=?)`], binds = [me];
    if (status) { clauses.push("e.status=?"); binds.push(status); }
    else if (!mine && !entered) clauses.push("e.status IN ('registration','active','finished')");
    if (mine) { clauses.push("e.owner_id=?"); binds.push(me); }
    if (entered) { clauses.push("EXISTS(SELECT 1 FROM eco_event_entries en WHERE en.event_id=e.id AND en.user_id=?)"); binds.push(me); }
    const { results } = await db.prepare(`SELECT e.id,e.title,e.description,e.rules,e.kind,e.place_text placeText,e.remote_format remoteFormat,
      e.event_day eventDay,e.max_participants maxParticipants,e.team_id teamId,e.room_id roomId,e.status,e.report,e.owner_id ownerId,
      (SELECT COUNT(*) FROM eco_event_entries en WHERE en.event_id=e.id) participants
      FROM eco_events e WHERE ${clauses.join(" AND ")} ORDER BY e.event_day,e.id LIMIT 50`).bind(...binds).all();
    return json({ events: results });
  }
  if (path === "/api/v1/eco/events" && method === "POST") {
    if (!await limited(db, me, "challenge", 20)) return fail("rate", 429);
    if (await isSuspended(db, me)) return fail("suspended", 403);
    const input = await read();
    const parsed = parseEventInput(input);
    if (!parsed) return fail("invalid", 400);
    if (parsed.teamId && !(await teamMember(db, me, parsed.teamId))) return fail("missing", 404);
    if (parsed.roomId && !(await roomAccess(db, me, parsed.roomId))) return fail("missing", 404);
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare(`INSERT INTO eco_events (id,owner_id,title,description,rules,kind,place_text,remote_format,event_day,max_participants,team_id,room_id,status,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'draft',?,?)`)
      .bind(id, me, parsed.title, parsed.description, parsed.rules, parsed.kind, parsed.placeText, parsed.remoteFormat, parsed.eventDay, parsed.maxParticipants, parsed.teamId, parsed.roomId, now, now).run();
    return json({ eventId: id }, 201);
  }
  const evMatch = path.match(/^\/api\/v1\/eco\/events\/([0-9a-f-]{36})(?:\/(transition|entry|entries|records))?$/);
  if (evMatch) {
    const [, eventId, section] = evMatch;
    const ev = await db.prepare(`SELECT e.id,e.title,e.description,e.rules,e.kind,e.place_text placeText,e.remote_format remoteFormat,
      e.event_day eventDay,e.max_participants maxParticipants,e.team_id teamId,e.room_id roomId,e.status,e.report,e.owner_id ownerId,
      (SELECT COUNT(*) FROM eco_event_entries en WHERE en.event_id=e.id) participants
      FROM eco_events e WHERE e.id=?`).bind(eventId).first();
    if (!ev) return fail("missing", 404);
    if (ev.status === "draft" && ev.ownerId !== me) return fail("missing", 404);
    if (ev.roomId && ev.ownerId !== me && !(await roomAccess(db, me, ev.roomId))) return fail("missing", 404);
    if (!section && method === "GET") {
      const [entry] = await db.batch([db.prepare("SELECT created_at createdAt FROM eco_event_entries WHERE event_id=? AND user_id=?").bind(eventId, me)]);
      return json({ event: ev, myEntry: entry.results[0] ?? null, isOwner: ev.ownerId === me });
    }
    if (!section && method === "PUT") {
      if (ev.ownerId !== me) return fail("role", 403);
      if (!["draft", "registration"].includes(ev.status)) return fail("conflict", 409);
      const parsed = parseEventInput(await read());
      if (!parsed) return fail("invalid", 400);
      if (parsed.teamId && !(await teamMember(db, me, parsed.teamId))) return fail("missing", 404);
      if (parsed.roomId && !(await roomAccess(db, me, parsed.roomId))) return fail("missing", 404);
      await db.prepare(`UPDATE eco_events SET title=?,description=?,rules=?,kind=?,place_text=?,remote_format=?,event_day=?,max_participants=?,team_id=?,room_id=?,updated_at=? WHERE id=? AND owner_id=?`)
        .bind(parsed.title, parsed.description, parsed.rules, parsed.kind, parsed.placeText, parsed.remoteFormat, parsed.eventDay, parsed.maxParticipants, parsed.teamId, parsed.roomId, Date.now(), eventId, me).run();
      return json({ ok: true });
    }
    if (section === "transition" && method === "POST") {
      if (ev.ownerId !== me) return fail("role", 403);
      if (!await limited(db, me, "transition", 30)) return fail("rate", 429);
      const input = await read();
      const target = text(input.status);
      if (!eventNext[ev.status].includes(target)) return fail("conflict", 409);
      const report = input.report !== undefined ? text(input.report).slice(0, 1500) : ev.report;
      const now = Date.now();
      await db.prepare("UPDATE eco_events SET status=?,report=?,finished_at=?,updated_at=? WHERE id=? AND owner_id=?")
        .bind(target, report, target === "finished" ? now : null, now, eventId, me).run();
      if (target === "finished" && ev.teamId) {
        const { results } = await db.prepare(`SELECT DISTINCT r.user_id userId FROM eco_records r WHERE r.event_id=? AND r.confirm_state='verified'`).bind(eventId).all();
        for (const row of results) await award(db, row.user_id, "team_power", eventId, ev.title);
      }
      const { results: entrants } = await db.prepare("SELECT user_id FROM eco_event_entries WHERE event_id=?").bind(eventId).all();
      for (const row of entrants) await notify(db, row.user_id, me, "eco_event", eventId);
      return json({ ok: true, status: target });
    }
    if (section === "entries" && method === "GET") {
      const { results } = await db.prepare(`SELECT en.user_id userId,u.name,en.created_at createdAt
        FROM eco_event_entries en JOIN users u ON u.id=en.user_id WHERE en.event_id=? ORDER BY en.created_at,en.user_id LIMIT 200`).bind(eventId).all();
      return json({ entries: results });
    }
    if (section === "entry" && method === "POST") {
      if (!await limited(db, me, "entry", 30)) return fail("rate", 429);
      if (await isSuspended(db, me)) return fail("suspended", 403);
      if (ev.status !== "registration") return fail("conflict", 409);
      if (!ev.roomId && (await isMinor(db, me))) return fail("minor", 403);
      if (ev.teamId && !(await teamMember(db, me, ev.teamId))) return fail("role", 403);
      if (ev.maxParticipants) {
        const count = await db.prepare("SELECT COUNT(*) n FROM eco_event_entries WHERE event_id=?").bind(eventId).first();
        if (count.n >= ev.maxParticipants) return fail("full", 409);
      }
      const inserted = await db.prepare("INSERT INTO eco_event_entries VALUES (?,?,?) ON CONFLICT DO NOTHING")
        .bind(eventId, me, Date.now()).run();
      if (!inserted.meta.changes) return fail("conflict", 409);
      await notify(db, ev.ownerId, me, "eco_event", eventId);
      return json({ ok: true }, 201);
    }
    if (section === "entry" && method === "DELETE") {
      if (["finished", "cancelled"].includes(ev.status)) return fail("conflict", 409);
      await db.prepare("DELETE FROM eco_event_entries WHERE event_id=? AND user_id=?").bind(eventId, me).run();
      return json({ ok: true });
    }
    if (section === "records" && method === "GET") {
      if (ev.ownerId !== me) return fail("role", 403);
      const state = text(url.searchParams.get("state")) || "declared";
      if (!["declared", "documented", "verified", "rejected"].includes(state)) return fail("invalid", 400);
      const { results } = await db.prepare(`${recordSelect} WHERE r.event_id=? AND r.confirm_state=? ORDER BY r.activity_day,r.id LIMIT 200`)
        .bind(eventId, state).all();
      return json({ records: results });
    }
    return fail("missing", 404);
  }

  // ---- Teams (IRON ARENA teams reused) & initiatives -------------------------
  if (path === "/api/v1/eco/teams" && method === "GET") {
    const { results: teams } = await db.prepare(`SELECT t.id,t.name,t.emblem,t.captain_id captainId,m.role
      FROM arena_team_members m JOIN arena_teams t ON t.id=m.team_id WHERE m.user_id=? ORDER BY t.name,t.id`).bind(me).all();
    const out = [];
    for (const team of teams) {
      const [agg, challenges, events] = await db.batch([
        db.prepare(`SELECT COUNT(*) activities,COALESCE(SUM(r.minutes),0) minutes FROM eco_records r
          JOIN arena_team_members m ON m.user_id=r.user_id WHERE m.team_id=?`).bind(team.id),
        db.prepare(`SELECT c.id,c.title,c.status,c.unit,c.target_value targetValue,
          (SELECT COALESCE(SUM(res.value),0) FROM eco_challenge_results res WHERE res.challenge_id=c.id AND res.state='verified') verifiedTotal
          FROM eco_challenges c WHERE c.team_id=? ORDER BY c.created_at DESC LIMIT 10`).bind(team.id),
        db.prepare(`SELECT e.id,e.title,e.status,e.event_day eventDay,
          (SELECT COUNT(*) FROM eco_records r WHERE r.event_id=e.id AND r.confirm_state='verified') verifiedRecords
          FROM eco_events e WHERE e.team_id=? ORDER BY e.event_day DESC LIMIT 10`).bind(team.id),
      ]);
      out.push({ ...team, activities: agg.results[0].activities, minutes: agg.results[0].minutes, challenges: challenges.results, events: events.results });
    }
    return json({ teams: out });
  }

  // ---- Achievements / prefs / public stats ------------------------------------
  if (path === "/api/v1/eco/achievements/mine" && method === "GET") {
    await evaluateAchievements(db, me);
    const { results } = await db.prepare("SELECT id,kind,ref_id refId,detail,created_at createdAt FROM eco_achievements WHERE user_id=? ORDER BY created_at DESC,id DESC LIMIT 100").bind(me).all();
    return json({ achievements: results });
  }
  const profileStats = path.match(/^\/api\/v1\/eco\/profiles\/([0-9a-f-]{36})\/stats$/);
  if (profileStats && method === "GET") {
    const target = profileStats[1];
    if (await isMinor(db, target)) return json({ stats: null, hidden: true });
    const pref = await db.prepare("SELECT show_in_stats FROM eco_prefs WHERE user_id=?").bind(target).first();
    if (pref && pref.show_in_stats === 0 && target !== me) return json({ stats: null, hidden: true });
    return json({ stats: await statsFor(db, target, "all") });
  }
  if (path === "/api/v1/eco/prefs" && method === "GET") {
    const row = await db.prepare("SELECT show_in_stats showInStats,notify_results notifyResults FROM eco_prefs WHERE user_id=?").bind(me).first();
    return json({ prefs: row ?? { showInStats: 1, notifyResults: 1 } });
  }
  if (path === "/api/v1/eco/prefs" && method === "PUT") {
    const input = await read();
    const current = await db.prepare("SELECT show_in_stats,notify_results FROM eco_prefs WHERE user_id=?").bind(me).first();
    const show = typeof input.showInStats === "boolean" ? (input.showInStats ? 1 : 0) : (current?.show_in_stats ?? 1);
    const notifyResults = typeof input.notifyResults === "boolean" ? (input.notifyResults ? 1 : 0) : (current?.notify_results ?? 1);
    await db.prepare(`INSERT INTO eco_prefs (user_id,show_in_stats,notify_results) VALUES (?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET show_in_stats=excluded.show_in_stats,notify_results=excluded.notify_results`)
      .bind(me, show, notifyResults).run();
    return json({ prefs: { showInStats: show, notifyResults } });
  }

  return fail("missing", 404);
}

function parseEventInput(input) {
  const title = text(input.title), description = text(input.description), rules = text(input.rules);
  const kind = text(input.kind), placeText = text(input.placeText);
  const eventDay = text(input.eventDay);
  if (title.length < 2 || title.length > 120 || description.length > 1000 || rules.length > 1500 || placeText.length > 120) return null;
  if (!eventKinds.includes(kind) || !dayOk(eventDay)) return null;
  const maxParticipants = input.maxParticipants === null || input.maxParticipants === undefined ? null : input.maxParticipants;
  if (maxParticipants !== null && !whole(maxParticipants, 2, 100000)) return null;
  const teamId = input.teamId ? text(input.teamId) : null;
  const roomId = input.roomId ? text(input.roomId) : null;
  if (teamId !== null && !isUuid(teamId)) return null;
  if (roomId !== null && !isUuid(roomId)) return null;
  return { title, description, rules, kind, placeText, remoteFormat: input.remoteFormat === true || input.remoteFormat === 1 ? 1 : 0, eventDay, maxParticipants, teamId, roomId };
}
