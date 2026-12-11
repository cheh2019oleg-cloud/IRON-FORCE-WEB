// IRON ARENA 1.0.0 sidecar. Mounted at /api/v1/arena/* before the legacy
// community() handler; legacy community_events/event_results stay untouched
// for the dashboard widget and IRON SOCIAL arena snapshots. Server rules:
// coach creates any format, athlete only challenge; status transitions only
// by the event owner with server-side checks; workout-sourced values are
// computed server-side from the caller's own workouts/workout_sets (reps =
// SUM(reps), kg = MAX(weight_grams), minutes = workouts.minutes) and never
// trusted from the client; manual kg is stored in grams and kilometers in
// meters; the event owner cannot review their own result (409); a rejected
// result can be disputed once; rankings list verified results only with
// 1224 tie places and exclude minors and users who hid themselves; minors
// (ai_profiles.birth_year) cannot enter open events without a room; DB
// rate limits; achievements only from facts and publishable to IRON SOCIAL
// as kind=achievement posts. No payments, gambling, IRON WILL, nutrition,
// measurement, medical or progress-photo data is read or copied here.
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const disciplines = ["strength", "bodyweight", "endurance", "functional", "running", "walking", "cycling", "circuit", "zero", "team", "other"];
const formats = ["competition", "challenge", "marathon"];
const difficulties = ["beginner", "intermediate", "advanced", "all"];
const units = ["reps", "kg", "seconds", "minutes", "meters", "kilometers", "sessions", "tasks", "points"];
const statuses = ["draft", "registration", "reg_closed", "active", "reviewing", "finished", "cancelled"];
// Stored-unit anti-absurd limits (kg stored in grams, kilometers in meters).
const unitLimits = { reps: [1, 200000], kg: [100, 1000000], seconds: [1, 2678400], minutes: [1, 44640], meters: [1, 10000000], kilometers: [10, 10000000], sessions: [1, 3660], tasks: [1, 366], points: [1, 1000000] };
const nextStatus = { draft: ["registration", "cancelled"], registration: ["reg_closed", "cancelled"], reg_closed: ["active", "cancelled"], active: ["reviewing", "cancelled"], reviewing: ["finished", "cancelled"], finished: [], cancelled: [] };

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
}
function fail(error, status) { return json({ error }, status); }
function text(value) { return typeof value === "string" ? value.trim() : ""; }
function isUuid(v) { return typeof v === "string" && uuidPattern.test(v); }
function whole(value, min, max) { return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max; }
function dayOk(value) { return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value; }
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
  const row = await db.prepare(`INSERT INTO arena_limits VALUES (?,1,?) ON CONFLICT(bucket)
    DO UPDATE SET n=CASE WHEN reset_at<=? THEN 1 ELSE n+1 END,
    reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING n`)
    .bind(`${user}:${action}`, now + 60000, now, now, now + 60000).first();
  return !!row && row.n <= max;
}
async function notify(db, recipient, actor, eventId) {
  if (!recipient || recipient === actor) return;
  const pref = await db.prepare("SELECT notify_results FROM arena_prefs WHERE user_id=?").bind(recipient).first();
  if (pref && pref.notify_results === 0) return;
  await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
    .bind(crypto.randomUUID(), recipient, actor, "event", "arena_event", eventId, Date.now()).run();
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
async function award(db, userId, kind, eventId, detail) {
  const inserted = await db.prepare(`INSERT INTO arena_achievements (id,user_id,kind,event_id,detail,created_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(user_id,kind,event_id) DO NOTHING`)
    .bind(crypto.randomUUID(), userId, kind, eventId, String(detail ?? "").slice(0, 240), Date.now()).run();
  return !!inserted.meta.changes;
}
function toStored(unit, displayValue) {
  if (typeof displayValue !== "number" || !Number.isFinite(displayValue)) return null;
  if (unit === "kg") return Math.round(displayValue * 1000);
  if (unit === "kilometers") return Math.round(displayValue * 1000);
  return Number.isInteger(displayValue) ? displayValue : null;
}
function withPlaces(rows, criteria) {
  let place = 0;
  return rows.map((row, index) => {
    if (index === 0 || row.value !== rows[index - 1].value) place = index + 1;
    return { ...row, place };
  });
}
const eventSelect = `SELECT e.id,e.title,e.description,e.rules,e.discipline,e.format,e.status,e.difficulty,
  e.starts_on startsOn,e.ends_on endsOn,e.reg_opens_on regOpensOn,e.reg_closes_on regClosesOn,
  e.max_participants maxParticipants,e.unit,e.winner_criteria winnerCriteria,e.team_mode teamMode,
  e.target_value targetValue,e.room_id roomId,e.invited_user_id invitedUserId,e.owner_id ownerId,
  e.created_at createdAt,e.updated_at updatedAt,e.finished_at finishedAt,u.name ownerName,
  (SELECT COUNT(*) FROM arena_entries en WHERE en.event_id=e.id) participants
  FROM arena_events e JOIN users u ON u.id=e.owner_id`;
async function loadEvent(db, me, id) {
  const ev = await db.prepare(`${eventSelect} WHERE e.id=?`).bind(id).first();
  if (!ev) return null;
  if (ev.status === "draft" && ev.ownerId !== me) return null;
  if (ev.invitedUserId && ev.ownerId !== me && ev.invitedUserId !== me) return null;
  if (ev.roomId && ev.ownerId !== me && !(await roomAccess(db, me, ev.roomId))) return null;
  return ev;
}
async function rankingRows(db, eventId, criteria) {
  const dir = criteria === "low" ? "ASC" : "DESC";
  const { results } = await db.prepare(`SELECT r.user_id userId,u.name,r.value,r.source,r.submitted_at submittedAt,r.reviewed_at reviewedAt,en.team_id teamId
    FROM arena_results r JOIN users u ON u.id=r.user_id
    LEFT JOIN arena_entries en ON en.event_id=r.event_id AND en.user_id=r.user_id
    LEFT JOIN arena_prefs p ON p.user_id=r.user_id
    LEFT JOIN ai_profiles ap ON ap.user_id=r.user_id
    WHERE r.event_id=? AND r.state='verified' AND COALESCE(p.show_in_rankings,1)=1
    AND NOT (ap.birth_year IS NOT NULL AND (?-ap.birth_year)<18)
    AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=r.user_id)
    ORDER BY r.value ${dir},r.reviewed_at,r.user_id`).bind(eventId, new Date().getUTCFullYear()).all();
  return withPlaces(results, criteria);
}
async function finishAchievements(db, ev, me) {
  const rows = await rankingRows(db, ev.id, ev.winnerCriteria);
  const byUser = new Map(rows.map((r) => [r.userId, r]));
  const statements = [];
  const add = (userId, kind, detail) => statements.push(
    db.prepare(`INSERT INTO arena_achievements (id,user_id,kind,event_id,detail,created_at) VALUES (?,?,?,?,?,?)
      ON CONFLICT(user_id,kind,event_id) DO NOTHING`).bind(crypto.randomUUID(), userId, kind, ev.id, detail.slice(0, 240), Date.now()));
  for (const row of rows) {
    add(row.userId, "first_finish", ev.title);
    if (row.place === 1) add(row.userId, "first_win", ev.title);
    if (row.place <= 3) add(row.userId, "podium", `${ev.title} · #${row.place}`);
    if (row.teamId && row.place <= 3) add(row.userId, "team_achievement", ev.title);
    if (ev.format === "challenge") {
      const met = ev.targetValue == null || (ev.winnerCriteria === "low" ? row.value <= ev.targetValue : row.value >= ev.targetValue);
      if (met) add(row.userId, "challenge_done", ev.title);
    }
    if (ev.format === "marathon") {
      const counts = await db.prepare(`SELECT (SELECT COUNT(*) FROM arena_marathon_tasks WHERE event_id=?) total,
        (SELECT COUNT(*) FROM arena_task_done d JOIN arena_marathon_tasks t ON t.id=d.task_id WHERE t.event_id=? AND d.user_id=?) done`)
        .bind(ev.id, ev.id, row.userId).first();
      if (counts && counts.total > 0 && counts.done >= counts.total) add(row.userId, "marathon_done", ev.title);
    }
  }
  if (statements.length) await db.batch(statements);
  for (const row of rows) await notify(db, row.userId, me, ev.id);
}
function parseEventInput(input, accountRole) {
  const title = text(input.title), description = text(input.description), rules = text(input.rules);
  const discipline = text(input.discipline), format = text(input.format);
  const difficulty = text(input.difficulty) || "all";
  const unit = text(input.unit), winnerCriteria = text(input.winnerCriteria) || "high";
  const startsOn = text(input.startsOn), endsOn = text(input.endsOn);
  const regOpensOn = input.regOpensOn ? text(input.regOpensOn) : null;
  const regClosesOn = input.regClosesOn ? text(input.regClosesOn) : null;
  if (title.length < 2 || title.length > 120 || description.length > 1000 || rules.length > 1500) return null;
  if (!disciplines.includes(discipline) || !formats.includes(format) || !difficulties.includes(difficulty)) return null;
  if (!units.includes(unit) || !["high", "low"].includes(winnerCriteria)) return null;
  if (accountRole === "athlete" && format !== "challenge") return null;
  if (!dayOk(startsOn) || !dayOk(endsOn) || startsOn > endsOn) return null;
  if (regOpensOn !== null && !dayOk(regOpensOn)) return null;
  if (regClosesOn !== null && !dayOk(regClosesOn)) return null;
  if (regOpensOn && regClosesOn && regOpensOn > regClosesOn) return null;
  const maxParticipants = input.maxParticipants === null || input.maxParticipants === undefined ? null : input.maxParticipants;
  if (maxParticipants !== null && !whole(maxParticipants, 2, 100000)) return null;
  const teamMode = input.teamMode === true || input.teamMode === 1 ? 1 : 0;
  let targetValue = null;
  if (input.targetValue !== null && input.targetValue !== undefined && input.targetValue !== "") {
    targetValue = toStored(unit, input.targetValue);
    const [lo, hi] = unitLimits[unit];
    if (targetValue === null || targetValue < lo || targetValue > hi) return null;
  }
  const roomId = input.roomId ? text(input.roomId) : null;
  const invitedUserId = input.invitedUserId ? text(input.invitedUserId) : null;
  if (roomId !== null && !isUuid(roomId)) return null;
  if (invitedUserId !== null && !isUuid(invitedUserId)) return null;
  return { title, description, rules, discipline, format, difficulty, unit, winnerCriteria, startsOn, endsOn, regOpensOn, regClosesOn, maxParticipants, teamMode, targetValue, roomId, invitedUserId };
}

export async function arenaRoute(context, url) {
  const { db, account, path, method, read } = context;
  if (!path.startsWith("/api/v1/arena/")) return null;
  if (!account) return fail("unauthorized", 401);
  const me = account.id;
  const role = account.role;

  if (path === "/api/v1/arena/overview" && method === "GET") {
    const [mine, entered, pendingReviews, achievements, prefs] = await db.batch([
      db.prepare("SELECT COUNT(*) n FROM arena_events WHERE owner_id=?").bind(me),
      db.prepare("SELECT COUNT(*) n FROM arena_entries WHERE user_id=?").bind(me),
      db.prepare(`SELECT COUNT(*) n FROM arena_results r JOIN arena_events e ON e.id=r.event_id
        WHERE e.owner_id=? AND r.state IN ('pending','disputed')`).bind(me),
      db.prepare("SELECT COUNT(*) n FROM arena_achievements WHERE user_id=?").bind(me),
      db.prepare("SELECT show_in_rankings showInRankings,notify_results notifyResults FROM arena_prefs WHERE user_id=?").bind(me),
    ]);
    const { results: upcoming } = await db.prepare(`${eventSelect}
      JOIN arena_entries en ON en.event_id=e.id WHERE en.user_id=? AND e.status IN ('registration','reg_closed','active','reviewing')
      ORDER BY e.starts_on,e.id LIMIT 10`).bind(me).all();
    const { results: recentAch } = await db.prepare(`SELECT a.id,a.kind,a.event_id eventId,a.detail,a.created_at createdAt,e.title eventTitle
      FROM arena_achievements a LEFT JOIN arena_events e ON e.id=a.event_id WHERE a.user_id=? ORDER BY a.created_at DESC,a.id DESC LIMIT 10`).bind(me).all();
    return json({
      counts: { myEvents: mine.results[0].n, myEntries: entered.results[0].n, pendingReviews: pendingReviews.results[0].n, achievements: achievements.results[0].n },
      upcoming, recentAchievements: recentAch,
      prefs: prefs.results[0] ?? { showInRankings: 1, notifyResults: 1 },
    });
  }

  if (path === "/api/v1/arena/events" && method === "GET") {
    const format = text(url.searchParams.get("format")), status = text(url.searchParams.get("status")), q = text(url.searchParams.get("q"));
    const mine = url.searchParams.get("mine") === "1", entered = url.searchParams.get("entered") === "1";
    if ((format && !formats.includes(format)) || (status && !statuses.includes(status)) || q.length > 80) return fail("invalid", 400);
    const clauses = [`(e.status<>'draft' OR e.owner_id=? )`,
      `(e.invited_user_id IS NULL OR e.owner_id=? OR e.invited_user_id=?)`,
      `(e.room_id IS NULL OR e.owner_id=? OR EXISTS(SELECT 1 FROM room_members rm WHERE rm.room_id=e.room_id AND rm.user_id=?))`];
    const binds = [me, me, me, me, me];
    if (format) { clauses.push("e.format=?"); binds.push(format); }
    if (status) { clauses.push("e.status=?"); binds.push(status); }
    else if (!mine && !entered) { clauses.push("e.status IN ('registration','reg_closed','active','reviewing','finished')"); }
    if (q) { clauses.push("instr(lower(e.title),lower(?))>0"); binds.push(q); }
    if (mine) { clauses.push("e.owner_id=?"); binds.push(me); }
    if (entered) { clauses.push("EXISTS(SELECT 1 FROM arena_entries en WHERE en.event_id=e.id AND en.user_id=?)"); binds.push(me); }
    const limit = pageLimit(url);
    const cursor = decodeCursor(url.searchParams.get("cursor"));
    if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
    const { results } = await db.prepare(`${eventSelect} WHERE ${clauses.join(" AND ")}
      ${cursor ? "AND (e.created_at<? OR (e.created_at=? AND e.id<?))" : ""}
      ORDER BY e.created_at DESC,e.id DESC LIMIT ?`)
      .bind(...binds, ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1).all();
    const page = results.slice(0, limit);
    const last = page.at(-1);
    return json({ events: page, nextCursor: results.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
  }

  if (path === "/api/v1/arena/events" && method === "POST") {
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    if (await isSuspended(db, me)) return fail("suspended", 403);
    const parsed = parseEventInput(await read(), role);
    if (!parsed) return fail("invalid", 400);
    if (parsed.roomId && !(await roomAccess(db, me, parsed.roomId))) return fail("missing", 404);
    if (parsed.invitedUserId) {
      const invited = await db.prepare("SELECT 1 FROM users WHERE id=?").bind(parsed.invitedUserId).first();
      if (!invited) return fail("missing", 404);
    }
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare(`INSERT INTO arena_events (id,owner_id,title,description,rules,discipline,format,status,difficulty,
      starts_on,ends_on,reg_opens_on,reg_closes_on,max_participants,unit,winner_criteria,team_mode,target_value,room_id,invited_user_id,created_at,updated_at)
      VALUES (?,?,?, ?,?,?,?,'draft',?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id, me, parsed.title, parsed.description, parsed.rules, parsed.discipline, parsed.format, parsed.difficulty,
        parsed.startsOn, parsed.endsOn, parsed.regOpensOn, parsed.regClosesOn, parsed.maxParticipants, parsed.unit,
        parsed.winnerCriteria, parsed.teamMode, parsed.targetValue, parsed.roomId, parsed.invitedUserId, now, now).run();
    return json({ eventId: id }, 201);
  }

  const evMatch = path.match(/^\/api\/v1\/arena\/events\/([0-9a-f-]{36})(?:\/(transition|entry|entries|result|ranking|team-ranking|tasks|results|reviews))?(?:\/([0-9a-f-]{36}))?(?:\/(dispute|done|history|review))?$/);
  if (evMatch) {
    const [, eventId, section, subId, action] = evMatch;
    const ev = await loadEvent(db, me, eventId);
    if (!ev) return fail("missing", 404);

    if (!section && method === "GET") {
      const [entry, result, owner] = await db.batch([
        db.prepare("SELECT team_id teamId,created_at createdAt FROM arena_entries WHERE event_id=? AND user_id=?").bind(eventId, me),
        db.prepare("SELECT value,source,source_ref sourceRef,state,reject_reason rejectReason,submitted_at submittedAt,reviewed_at reviewedAt FROM arena_results WHERE event_id=? AND user_id=?").bind(eventId, me),
        db.prepare("SELECT 1 FROM users WHERE id=?").bind(ev.ownerId),
      ]);
      return json({ event: ev, myEntry: entry.results[0] ?? null, myResult: result.results[0] ?? null, isOwner: ev.ownerId === me });
    }
    if (!section && method === "PUT") {
      if (ev.ownerId !== me) return fail("role", 403);
      if (!["draft", "registration"].includes(ev.status)) return fail("conflict", 409);
      const parsed = parseEventInput(await read(), role);
      if (!parsed) return fail("invalid", 400);
      if (parsed.roomId && !(await roomAccess(db, me, parsed.roomId))) return fail("missing", 404);
      const now = Date.now();
      await db.prepare(`UPDATE arena_events SET title=?,description=?,rules=?,discipline=?,format=?,difficulty=?,starts_on=?,ends_on=?,
        reg_opens_on=?,reg_closes_on=?,max_participants=?,unit=?,winner_criteria=?,team_mode=?,target_value=?,room_id=?,invited_user_id=?,updated_at=?
        WHERE id=? AND owner_id=?`)
        .bind(parsed.title, parsed.description, parsed.rules, parsed.discipline, parsed.format, parsed.difficulty, parsed.startsOn, parsed.endsOn,
          parsed.regOpensOn, parsed.regClosesOn, parsed.maxParticipants, parsed.unit, parsed.winnerCriteria, parsed.teamMode,
          parsed.targetValue, parsed.roomId, parsed.invitedUserId, now, eventId, me).run();
      return json({ ok: true });
    }
    if (!section && method === "DELETE") {
      if (ev.ownerId !== me) return fail("role", 403);
      if (ev.status !== "draft") return fail("conflict", 409);
      await db.prepare("DELETE FROM arena_events WHERE id=? AND owner_id=?").bind(eventId, me).run();
      return json({ ok: true });
    }
    if (section === "transition" && method === "POST") {
      if (ev.ownerId !== me) return fail("role", 403);
      if (!await limited(db, me, "transition", 30)) return fail("rate", 429);
      const target = text((await read()).status);
      if (!statuses.includes(target) || !nextStatus[ev.status].includes(target)) return fail("conflict", 409);
      if (target === "active" && ev.regClosesOn && ev.regClosesOn > ev.endsOn) return fail("invalid", 400);
      if (target === "finished") {
        const open = await db.prepare("SELECT COUNT(*) n FROM arena_results WHERE event_id=? AND state IN ('pending','disputed')").bind(eventId).first();
        if (open.n > 0) return fail("conflict", 409);
      }
      const now = Date.now();
      await db.prepare("UPDATE arena_events SET status=?,finished_at=?,updated_at=? WHERE id=? AND owner_id=?")
        .bind(target, target === "finished" ? now : ev.finishedAt, now, eventId, me).run();
      if (target === "finished") await finishAchievements(db, { ...ev, status: target }, me);
      else if (target === "cancelled") {
        const { results: entrants } = await db.prepare("SELECT user_id FROM arena_entries WHERE event_id=?").bind(eventId).all();
        for (const row of entrants) await notify(db, row.user_id, me, eventId);
      }
      return json({ ok: true, status: target });
    }
    if (section === "entries" && method === "GET") {
      const { results } = await db.prepare(`SELECT en.user_id userId,u.name,en.team_id teamId,t.name teamName,en.created_at createdAt
        FROM arena_entries en JOIN users u ON u.id=en.user_id LEFT JOIN arena_teams t ON t.id=en.team_id
        WHERE en.event_id=? ORDER BY en.created_at,en.user_id LIMIT 200`).bind(eventId).all();
      return json({ entries: results });
    }
    if (section === "entry" && method === "POST") {
      if (!await limited(db, me, "entry", 30)) return fail("rate", 429);
      if (await isSuspended(db, me)) return fail("suspended", 403);
      if (ev.status !== "registration") return fail("conflict", 409);
      if (ev.invitedUserId && ev.invitedUserId !== me && ev.ownerId !== me) return fail("role", 403);
      if (!ev.roomId && (await isMinor(db, me))) return fail("minor", 403);
      const input = await read();
      const teamId = input.teamId ? text(input.teamId) : null;
      if (teamId !== null && !isUuid(teamId)) return fail("invalid", 400);
      if (teamId) {
        const member = await db.prepare("SELECT 1 FROM arena_team_members WHERE team_id=? AND user_id=?").bind(teamId, me).first();
        if (!member) return fail("missing", 404);
      }
      const count = await db.prepare("SELECT COUNT(*) n FROM arena_entries WHERE event_id=?").bind(eventId).first();
      if (ev.maxParticipants && count.n >= ev.maxParticipants) return fail("full", 409);
      const inserted = await db.prepare("INSERT INTO arena_entries (event_id,user_id,team_id,created_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING")
        .bind(eventId, me, teamId, Date.now()).run();
      if (!inserted.meta.changes) return fail("conflict", 409);
      await award(db, me, "first_entry", eventId, ev.title);
      await notify(db, ev.ownerId, me, eventId);
      return json({ ok: true }, 201);
    }
    if (section === "entry" && method === "DELETE") {
      if (["finished", "cancelled"].includes(ev.status)) return fail("conflict", 409);
      const result = await db.prepare("SELECT state FROM arena_results WHERE event_id=? AND user_id=?").bind(eventId, me).first();
      if (result && ["verified", "disputed"].includes(result.state)) return fail("conflict", 409);
      await db.batch([
        db.prepare("DELETE FROM arena_task_done WHERE event_id=? AND user_id=?").bind(eventId, me),
        db.prepare("DELETE FROM arena_results WHERE event_id=? AND user_id=?").bind(eventId, me),
        db.prepare("DELETE FROM arena_entries WHERE event_id=? AND user_id=?").bind(eventId, me),
      ]);
      return json({ ok: true });
    }
    if (section === "result" && method === "GET" && !subId && !action) {
      const result = await db.prepare("SELECT value,source,source_ref sourceRef,state,reject_reason rejectReason,submitted_at submittedAt,reviewed_at reviewedAt FROM arena_results WHERE event_id=? AND user_id=?")
        .bind(eventId, me).first();
      return json({ result: result ?? null, unit: ev.unit });
    }
    if (section === "result" && method === "PUT" && !subId && !action) {
      if (!await limited(db, me, "result", 20)) return fail("rate", 429);
      if (await isSuspended(db, me)) return fail("suspended", 403);
      if (ev.status !== "active") return fail("conflict", 409);
      const entry = await db.prepare("SELECT 1 FROM arena_entries WHERE event_id=? AND user_id=?").bind(eventId, me).first();
      if (!entry) return fail("missing", 404);
      const existing = await db.prepare("SELECT state FROM arena_results WHERE event_id=? AND user_id=?").bind(eventId, me).first();
      if (existing && ["verified", "disputed"].includes(existing.state)) return fail("conflict", 409);
      const input = await read();
      const source = text(input.source) || "manual";
      let value = null, sourceRef = "";
      if (source === "workout") {
        if (!isUuid(input.workoutId)) return fail("invalid", 400);
        sourceRef = input.workoutId;
        if (ev.unit === "reps") {
          const row = await db.prepare(`SELECT COALESCE(SUM(s.reps),0) v FROM workout_sets s JOIN workouts w ON w.id=s.workout_id
            WHERE w.id=? AND w.user_id=?`).bind(input.workoutId, me).first();
          value = row?.v ?? 0;
        } else if (ev.unit === "kg") {
          const row = await db.prepare(`SELECT COALESCE(MAX(s.weight_grams),0) v FROM workout_sets s JOIN workouts w ON w.id=s.workout_id
            WHERE w.id=? AND w.user_id=?`).bind(input.workoutId, me).first();
          value = row?.v ?? 0;
        } else if (ev.unit === "minutes") {
          const row = await db.prepare("SELECT minutes v FROM workouts WHERE id=? AND user_id=?").bind(input.workoutId, me).first();
          if (!row) return fail("missing", 404);
          value = row.v;
        } else return fail("invalid", 400);
      } else if (source === "manual") {
        value = toStored(ev.unit, input.value);
      } else return fail("invalid", 400);
      const [lo, hi] = unitLimits[ev.unit];
      if (value === null || value < lo || value > hi) return fail("invalid", 400);
      const now = Date.now();
      await db.prepare(`INSERT INTO arena_results (event_id,user_id,value,source,source_ref,state,submitted_at)
        VALUES (?,?,?,?,?,'pending',?)
        ON CONFLICT(event_id,user_id) DO UPDATE SET value=excluded.value,source=excluded.source,source_ref=excluded.source_ref,
        state='pending',reject_reason='',submitted_at=excluded.submitted_at,reviewed_by=NULL,reviewed_at=NULL`)
        .bind(eventId, me, value, source, sourceRef, now).run();
      await db.prepare("INSERT INTO arena_result_history (id,event_id,user_id,actor_id,action,note,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), eventId, me, me, existing ? "updated" : "submitted", "", now).run();
      await notify(db, ev.ownerId, me, eventId);
      return json({ ok: true, value, source }, 201);
    }
    if (section === "result" && action === "dispute" && method === "POST" && !subId) {
      if (!await limited(db, me, "dispute", 20)) return fail("rate", 429);
      const result = await db.prepare("SELECT state FROM arena_results WHERE event_id=? AND user_id=?").bind(eventId, me).first();
      if (!result || result.state !== "rejected") return fail("conflict", 409);
      const prior = await db.prepare("SELECT 1 FROM arena_result_history WHERE event_id=? AND user_id=? AND action='disputed'").bind(eventId, me).first();
      if (prior) return fail("conflict", 409);
      const note = text((await read()).note).slice(0, 240);
      const now = Date.now();
      await db.prepare("UPDATE arena_results SET state='disputed' WHERE event_id=? AND user_id=? AND state='rejected'").bind(eventId, me).run();
      await db.prepare("INSERT INTO arena_result_history (id,event_id,user_id,actor_id,action,note,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), eventId, me, me, "disputed", note, now).run();
      await notify(db, ev.ownerId, me, eventId);
      return json({ ok: true });
    }
    if (section === "reviews" && method === "GET" && !subId) {
      if (ev.ownerId !== me) return fail("role", 403);
      const state = text(url.searchParams.get("state")) || "pending";
      if (!["pending", "disputed", "verified", "rejected"].includes(state)) return fail("invalid", 400);
      const { results } = await db.prepare(`SELECT r.user_id userId,u.name,r.value,r.source,r.submitted_at submittedAt,r.state,r.reject_reason rejectReason
        FROM arena_results r JOIN users u ON u.id=r.user_id WHERE r.event_id=? AND r.state=? ORDER BY r.submitted_at,r.user_id LIMIT 200`)
        .bind(eventId, state).all();
      return json({ results });
    }
    if (section === "results" && action === "review" && subId && method === "POST") {
      if (ev.ownerId !== me) return fail("role", 403);
      if (subId === me) return fail("conflict", 409);
      if (!await limited(db, me, "review", 60)) return fail("rate", 429);
      const input = await read();
      const decision = text(input.decision);
      const reason = text(input.reason).slice(0, 240);
      if (!["verify", "reject"].includes(decision)) return fail("invalid", 400);
      if (decision === "reject" && !reason) return fail("invalid", 400);
      const result = await db.prepare("SELECT value,state FROM arena_results WHERE event_id=? AND user_id=?").bind(eventId, subId).first();
      if (!result || !["pending", "disputed"].includes(result.state)) return fail("conflict", 409);
      const now = Date.now();
      if (decision === "verify") {
        await db.prepare(`UPDATE arena_results SET state='verified',reject_reason='',reviewed_by=?,reviewed_at=? WHERE event_id=? AND user_id=?`)
          .bind(me, now, eventId, subId).run();
        await db.prepare("INSERT INTO arena_result_history (id,event_id,user_id,actor_id,action,note,created_at) VALUES (?,?,?,?,?,?,?)")
          .bind(crypto.randomUUID(), eventId, subId, me, result.state === "disputed" ? "final_verified" : "verified", "", now).run();
        const prev = await db.prepare(`SELECT r.value FROM arena_results r JOIN arena_events e ON e.id=r.event_id
          WHERE r.user_id=? AND r.state='verified' AND r.event_id<>? AND e.unit=? AND e.winner_criteria=?`)
          .bind(subId, eventId, ev.unit, ev.winnerCriteria).all();
        if (prev.results.length) {
          const beatsAll = prev.results.every((p) => ev.winnerCriteria === "low" ? result.value < p.value : result.value > p.value);
          if (beatsAll) await award(db, subId, "personal_record", eventId, ev.title);
        }
      } else {
        await db.prepare(`UPDATE arena_results SET state='rejected',reject_reason=?,reviewed_by=?,reviewed_at=? WHERE event_id=? AND user_id=?`)
          .bind(reason, me, now, eventId, subId).run();
        await db.prepare("INSERT INTO arena_result_history (id,event_id,user_id,actor_id,action,note,created_at) VALUES (?,?,?,?,?,?,?)")
          .bind(crypto.randomUUID(), eventId, subId, me, result.state === "disputed" ? "final_rejected" : "rejected", reason, now).run();
      }
      await notify(db, subId, me, eventId);
      return json({ ok: true });
    }
    if (section === "results" && action === "history" && subId && method === "GET") {
      if (subId !== me && ev.ownerId !== me) return fail("role", 403);
      const { results } = await db.prepare(`SELECT h.id,h.action,h.note,h.created_at createdAt,u.name actorName
        FROM arena_result_history h JOIN users u ON u.id=h.actor_id
        WHERE h.event_id=? AND h.user_id=? ORDER BY h.created_at,h.id LIMIT 100`).bind(eventId, subId).all();
      return json({ history: results });
    }
    if (section === "ranking" && method === "GET" && !subId) {
      const rows = await rankingRows(db, eventId, ev.winnerCriteria);
      return json({ unit: ev.unit, winnerCriteria: ev.winnerCriteria, rankings: rows.slice(0, 100) });
    }
    if (section === "team-ranking" && method === "GET" && !subId) {
      const { results } = await db.prepare(`SELECT en.team_id teamId,t.name teamName,SUM(r.value) value,COUNT(*) members
        FROM arena_results r JOIN arena_entries en ON en.event_id=r.event_id AND en.user_id=r.user_id
        JOIN arena_teams t ON t.id=en.team_id WHERE r.event_id=? AND r.state='verified' AND en.team_id IS NOT NULL
        GROUP BY en.team_id,t.name`).bind(eventId).all();
      const sorted = results.sort((a, b) => ev.winnerCriteria === "low" ? a.value - b.value : b.value - a.value);
      return json({ unit: ev.unit, winnerCriteria: ev.winnerCriteria, rankings: withPlaces(sorted, ev.winnerCriteria).slice(0, 100) });
    }
    if (section === "tasks" && method === "GET" && !subId && !action) {
      const { results } = await db.prepare(`SELECT t.id,t.day_offset dayOffset,t.title,t.description,
        EXISTS(SELECT 1 FROM arena_task_done d WHERE d.task_id=t.id AND d.user_id=?) mine
        FROM arena_marathon_tasks t WHERE t.event_id=? ORDER BY t.day_offset,t.id`).bind(me, eventId).all();
      return json({ tasks: results });
    }
    if (section === "tasks" && method === "POST" && !subId && !action) {
      if (ev.ownerId !== me) return fail("role", 403);
      if (ev.format !== "marathon") return fail("invalid", 400);
      if (!await limited(db, me, "task", 60)) return fail("rate", 429);
      const input = await read();
      const title = text(input.title), description = text(input.description);
      if (title.length < 2 || title.length > 120 || description.length > 500 || !whole(input.dayOffset, 0, 366)) return fail("invalid", 400);
      const inserted = await db.prepare("INSERT INTO arena_marathon_tasks (id,event_id,day_offset,title,description) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING")
        .bind(crypto.randomUUID(), eventId, input.dayOffset, title, description).run();
      return inserted.meta.changes ? json({ ok: true }, 201) : fail("conflict", 409);
    }
    if (section === "tasks" && action === "done" && subId && method === "POST") {
      if (!await limited(db, me, "task", 60)) return fail("rate", 429);
      const entry = await db.prepare("SELECT 1 FROM arena_entries WHERE event_id=? AND user_id=?").bind(eventId, me).first();
      if (!entry) return fail("missing", 404);
      if (ev.status !== "active") return fail("conflict", 409);
      const task = await db.prepare("SELECT id FROM arena_marathon_tasks WHERE id=? AND event_id=?").bind(subId, eventId).first();
      if (!task) return fail("missing", 404);
      const inserted = await db.prepare("INSERT INTO arena_task_done (event_id,task_id,user_id,done_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING")
        .bind(eventId, subId, me, Date.now()).run();
      if (inserted.meta.changes) {
        const counts = await db.prepare(`SELECT (SELECT COUNT(*) FROM arena_marathon_tasks WHERE event_id=?) total,
          (SELECT COUNT(*) FROM arena_task_done WHERE event_id=? AND user_id=?) done`).bind(eventId, eventId, me).first();
        if (counts.total > 0 && counts.done >= counts.total) await award(db, me, "marathon_done", eventId, ev.title);
      }
      return json({ ok: true });
    }
    return fail("missing", 404);
  }

  if (path === "/api/v1/arena/teams" && method === "POST") {
    if (!await limited(db, me, "team", 30)) return fail("rate", 429);
    if (await isSuspended(db, me)) return fail("suspended", 403);
    const input = await read();
    const name = text(input.name), emblem = text(input.emblem), description = text(input.description);
    if (name.length < 2 || name.length > 80 || emblem.length > 8 || description.length > 500) return fail("invalid", 400);
    const id = crypto.randomUUID(), now = Date.now();
    await db.batch([
      db.prepare("INSERT INTO arena_teams (id,name,emblem,description,captain_id,created_at,updated_at) VALUES (?,?,?,?,?,?,?)")
        .bind(id, name, emblem, description, me, now, now),
      db.prepare("INSERT INTO arena_team_members (team_id,user_id,role,joined_at) VALUES (?,?,?,?)").bind(id, me, "captain", now),
    ]);
    return json({ teamId: id }, 201);
  }
  if (path === "/api/v1/arena/teams/mine" && method === "GET") {
    const { results } = await db.prepare(`SELECT t.id,t.name,t.emblem,t.description,t.captain_id captainId,m.role,
      (SELECT COUNT(*) FROM arena_team_members WHERE team_id=t.id) members
      FROM arena_team_members m JOIN arena_teams t ON t.id=m.team_id WHERE m.user_id=? ORDER BY t.name,t.id`).bind(me).all();
    return json({ teams: results });
  }
  if (path === "/api/v1/arena/teams/requests/mine" && method === "GET") {
    const { results } = await db.prepare(`SELECT r.id,r.type,r.status,r.created_at createdAt,t.id teamId,t.name teamName,r.created_by createdBy
      FROM arena_team_requests r JOIN arena_teams t ON t.id=r.team_id
      WHERE r.user_id=? OR EXISTS(SELECT 1 FROM arena_teams tc WHERE tc.id=r.team_id AND tc.captain_id=?)
      ORDER BY r.created_at DESC,r.id DESC LIMIT 100`).bind(me, me).all();
    return json({ requests: results });
  }
  const teamMatch = path.match(/^\/api\/v1\/arena\/teams\/([0-9a-f-]{36})(?:\/(invite|request|requests|members))?(?:\/([0-9a-f-]{36}|me))?(?:\/(decide))?$/);
  if (teamMatch) {
    const [, teamId, section, subId, action] = teamMatch;
    const team = await db.prepare(`SELECT t.id,t.name,t.emblem,t.description,t.captain_id captainId,t.created_at createdAt,
      EXISTS(SELECT 1 FROM arena_team_members WHERE team_id=t.id AND user_id=?) mine,
      (SELECT role FROM arena_team_members WHERE team_id=t.id AND user_id=?) myRole
      FROM arena_teams t WHERE t.id=?`).bind(me, me, teamId).first();
    if (!team) return fail("missing", 404);
    if (!section && method === "GET") {
      const { results: members } = await db.prepare(`SELECT m.user_id userId,u.name,m.role,m.joined_at joinedAt
        FROM arena_team_members m JOIN users u ON u.id=m.user_id WHERE m.team_id=? ORDER BY m.joined_at,m.user_id LIMIT 200`).bind(teamId).all();
      return json({ team, members });
    }
    if (!section && method === "PUT") {
      if (team.captainId !== me) return fail("role", 403);
      const input = await read();
      const name = text(input.name), emblem = text(input.emblem), description = text(input.description);
      if (name.length < 2 || name.length > 80 || emblem.length > 8 || description.length > 500) return fail("invalid", 400);
      await db.prepare("UPDATE arena_teams SET name=?,emblem=?,description=?,updated_at=? WHERE id=? AND captain_id=?")
        .bind(name, emblem, description, Date.now(), teamId, me).run();
      return json({ ok: true });
    }
    if (section === "members" && !subId && team.mine) {
      const { results: members } = await db.prepare(`SELECT m.user_id userId,u.name,m.role,m.joined_at joinedAt
        FROM arena_team_members m JOIN users u ON u.id=m.user_id WHERE m.team_id=? ORDER BY m.joined_at,m.user_id LIMIT 200`).bind(teamId).all();
      return json({ members });
    }
    if (section === "members" && subId === "me" && method === "DELETE") {
      if (team.captainId === me) return fail("conflict", 409);
      await db.prepare("DELETE FROM arena_team_members WHERE team_id=? AND user_id=?").bind(teamId, me).run();
      return json({ ok: true });
    }
    if (section === "members" && subId && method === "DELETE") {
      if (team.captainId !== me) return fail("role", 403);
      if (subId === me) return fail("conflict", 409);
      await db.prepare("DELETE FROM arena_team_members WHERE team_id=? AND user_id=?").bind(teamId, subId).run();
      return json({ ok: true });
    }
    if ((section === "invite" || section === "request") && method === "POST" && !subId) {
      if (!await limited(db, me, "team", 30)) return fail("rate", 429);
      const type = section;
      let target = me;
      if (type === "invite") {
        if (team.captainId !== me) return fail("role", 403);
        target = text((await read()).userId);
        if (!isUuid(target) || target === me) return fail("invalid", 400);
        const user = await db.prepare("SELECT 1 FROM users WHERE id=?").bind(target).first();
        if (!user) return fail("missing", 404);
      }
      const member = await db.prepare("SELECT 1 FROM arena_team_members WHERE team_id=? AND user_id=?").bind(teamId, target).first();
      if (member) return fail("conflict", 409);
      const existing = await db.prepare("SELECT id,status FROM arena_team_requests WHERE team_id=? AND user_id=? AND type=?").bind(teamId, target, type).first();
      const now = Date.now();
      let requestId = existing?.id;
      if (existing && existing.status === "pending") return fail("conflict", 409);
      if (existing && existing.status === "declined") {
        await db.prepare("UPDATE arena_team_requests SET status='pending',created_by=?,created_at=?,decided_at=NULL WHERE id=?").bind(me, now, requestId).run();
      } else if (!existing) {
        requestId = crypto.randomUUID();
        await db.prepare("INSERT INTO arena_team_requests (id,team_id,user_id,type,status,created_by,created_at) VALUES (?,?,?,?, 'pending',?,?)")
          .bind(requestId, teamId, target, type, me, now).run();
      } else return fail("conflict", 409);
      const recipient = type === "invite" ? target : team.captainId;
      if (recipient !== me) {
        await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
          .bind(crypto.randomUUID(), recipient, me, "event", "arena_team", teamId, now).run();
      }
      return json({ requestId }, 201);
    }
    if (section === "requests" && method === "GET" && !subId) {
      if (team.captainId !== me && !team.mine) return fail("role", 403);
      if (team.captainId !== me) return fail("role", 403);
      const { results } = await db.prepare(`SELECT r.id,r.user_id userId,u.name,r.type,r.status,r.created_at createdAt,r.created_by createdBy
        FROM arena_team_requests r JOIN users u ON u.id=r.user_id WHERE r.team_id=? ORDER BY r.created_at DESC,r.id DESC LIMIT 100`).bind(teamId).all();
      return json({ requests: results });
    }
    if (section === "requests" && action === "decide" && subId && method === "POST") {
      if (!await limited(db, me, "team", 30)) return fail("rate", 429);
      const request = await db.prepare("SELECT user_id userId,type,status FROM arena_team_requests WHERE id=? AND team_id=?").bind(subId, teamId).first();
      if (!request || request.status !== "pending") return fail("missing", 404);
      const deciderOk = request.type === "invite" ? request.userId === me : team.captainId === me;
      if (!deciderOk) return fail("role", 403);
      const accept = (await read()).decision === "accept";
      const now = Date.now();
      await db.prepare("UPDATE arena_team_requests SET status=?,decided_at=? WHERE id=?").bind(accept ? "accepted" : "declined", now, subId).run();
      if (accept) {
        await db.prepare("INSERT INTO arena_team_members (team_id,user_id,role,joined_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING")
          .bind(teamId, request.userId, "member", now).run();
      }
      const notified = request.type === "invite" ? team.captainId : request.userId;
      if (notified !== me) {
        await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
          .bind(crypto.randomUUID(), notified, me, "event", "arena_team", teamId, now).run();
      }
      return json({ ok: true });
    }
    return fail("missing", 404);
  }

  if (path === "/api/v1/arena/workouts/mine" && method === "GET") {
    const { results } = await db.prepare(`SELECT w.id,w.title,w.minutes,w.completed_on completedOn,
      COALESCE((SELECT SUM(s.reps) FROM workout_sets s WHERE s.workout_id=w.id),0) reps,
      COALESCE((SELECT MAX(s.weight_grams) FROM workout_sets s WHERE s.workout_id=w.id),0) maxGrams
      FROM workouts w WHERE w.user_id=? ORDER BY w.completed_on DESC,w.created_at DESC LIMIT 30`).bind(me).all();
    return json({ workouts: results });
  }

  if (path === "/api/v1/arena/achievements/mine" && method === "GET") {
    const { results } = await db.prepare(`SELECT a.id,a.kind,a.event_id eventId,a.detail,a.created_at createdAt,e.title eventTitle,e.unit,e.format
      FROM arena_achievements a LEFT JOIN arena_events e ON e.id=a.event_id WHERE a.user_id=?
      ORDER BY a.created_at DESC,a.id DESC LIMIT 100`).bind(me).all();
    return json({ achievements: results });
  }
  const achPublish = path.match(/^\/api\/v1\/arena\/achievements\/([0-9a-f-]{36})\/publish$/);
  if (achPublish && method === "POST") {
    if (!await limited(db, me, "publish", 10)) return fail("rate", 429);
    const ach = await db.prepare("SELECT a.id,a.kind,a.detail,e.title eventTitle FROM arena_achievements a LEFT JOIN arena_events e ON e.id=a.event_id WHERE a.id=? AND a.user_id=?")
      .bind(achPublish[1], me).first();
    if (!ach) return fail("missing", 404);
    const published = await db.prepare("SELECT 1 FROM community_posts WHERE source_ref=? AND author_id=?").bind(ach.id, me).first();
    if (published) return fail("conflict", 409);
    const body = (ach.detail || ach.eventTitle || ach.kind).slice(0, 600);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO community_posts (id,author_id,room_id,body,created_at,kind,source,source_ref) VALUES (?,?,NULL,?,?,?,?,?)")
      .bind(id, me, body, Date.now(), "achievement", "", ach.id).run();
    return json({ postId: id }, 201);
  }
  const achUser = path.match(/^\/api\/v1\/arena\/profiles\/([0-9a-f-]{36})\/achievements$/);
  if (achUser && method === "GET") {
    const target = achUser[1];
    const { results } = await db.prepare(`SELECT a.id,a.kind,a.event_id eventId,a.detail,a.created_at createdAt,e.title eventTitle
      FROM arena_achievements a LEFT JOIN arena_events e ON e.id=a.event_id WHERE a.user_id=?
      ORDER BY a.created_at DESC,a.id DESC LIMIT 50`).bind(target).all();
    return json({ achievements: results });
  }

  if (path === "/api/v1/arena/prefs" && method === "GET") {
    const row = await db.prepare("SELECT show_in_rankings showInRankings,notify_results notifyResults FROM arena_prefs WHERE user_id=?").bind(me).first();
    return json({ prefs: row ?? { showInRankings: 1, notifyResults: 1 } });
  }
  if (path === "/api/v1/arena/prefs" && method === "PUT") {
    const input = await read();
    const current = await db.prepare("SELECT show_in_rankings,notify_results FROM arena_prefs WHERE user_id=?").bind(me).first();
    const show = typeof input.showInRankings === "boolean" ? (input.showInRankings ? 1 : 0) : (current?.show_in_rankings ?? 1);
    const notifyResults = typeof input.notifyResults === "boolean" ? (input.notifyResults ? 1 : 0) : (current?.notify_results ?? 1);
    await db.prepare(`INSERT INTO arena_prefs (user_id,show_in_rankings,notify_results) VALUES (?,?,?)
      ON CONFLICT(user_id) DO UPDATE SET show_in_rankings=excluded.show_in_rankings,notify_results=excluded.notify_results`)
      .bind(me, show, notifyResults).run();
    return json({ prefs: { showInRankings: show, notifyResults } });
  }

  return fail("missing", 404);
}
