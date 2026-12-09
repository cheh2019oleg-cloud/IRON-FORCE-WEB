const consentVersion = "junior-2026-12-07";
const dayMs = 86_400_000;
const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const regionPattern = /^[A-Z]{2}$/;
const minimumThirteen = new Set("US AT BE BG HR CY CZ DE DK EE ES FI FR GR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK".split(" "));
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const consentActive = "i.revoked_at IS NULL AND i.verified_at IS NOT NULL";
const coachAccess = `p.review_at>? AND r.owner_id=i.coach_id
  AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id IN (i.guardian_id,i.coach_id))`;
const viewerAccess = `${consentActive} AND (i.guardian_id=? OR (i.coach_id=? AND ${coachAccess}))`;
const permittedActivities = {
  under6: ["active-play"],
  "6-8": ["active-play", "coordination", "movement-skills"],
  "9-11": ["active-play", "coordination", "movement-skills", "bodyweight-basics"],
};
const observations = {
  under6: ["participation"],
  "6-8": ["participation", "balance", "coordination"],
  "9-11": ["balance", "coordination", "controlled-movement"],
};

function json(value, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
}

function error(code, status) {
  return json({ error: code }, status);
}

function validDate(value) {
  return typeof value === "string" && datePattern.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value;
}

export function ageOnDate(birthDate, now) {
  if (!validDate(birthDate)) return null;
  const today = new Date(now).toISOString().slice(0, 10);
  if (birthDate > today) return null;
  const age = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4)) - Number(today.slice(5) < birthDate.slice(5));
  return age <= 130 ? age : null;
}

export function registrationAgeError(input, required, configuredRules, now) {
  if (!required && !Object.hasOwn(input, "birthDate")) return null;
  const age = ageOnDate(input.birthDate, now);
  if (age === null) return "age_required";
  if (age < 12) return "junior_invitation_required";
  if (age >= 18) return null;
  if (input.role === "coach") return "adult_coach_required";
  if (typeof input.jurisdiction !== "string" || !regionPattern.test(input.jurisdiction)) return "guardian_consent_required";
  let limits;
  try {
    limits = JSON.parse(configuredRules || "{}");
  } catch {
    return "guardian_consent_required";
  }
  const minimum = limits && Object.hasOwn(limits, input.jurisdiction) ? limits[input.jurisdiction] : null;
  const absoluteFloor = minimumThirteen.has(input.jurisdiction) ? 13 : 12;
  if (!Number.isInteger(minimum) || minimum < absoluteFloor || minimum > 18 || age < minimum) return "guardian_consent_required";
  return null;
}

function ageReviewAt(birthDate, age, now) {
  const reviewAge = age < 6 ? 6 : age < 9 ? 9 : 12;
  const year = Number(birthDate.slice(0, 4)) + reviewAge;
  return Math.min(now + 365 * dayMs, Date.parse(`${year}${birthDate.slice(4)}T00:00:00Z`));
}

function ageBand(age) {
  if (age < 6) return "under6";
  if (age < 9) return "6-8";
  return "9-11";
}

async function moderator({ db, account, adminUserId, tokenHash }, now) {
  if (!tokenHash || account.id !== adminUserId?.trim()) return false;
  return !!await db.prepare("SELECT 1 FROM admin_sessions WHERE session_hash=? AND expires_at>?").bind(tokenHash, now).first();
}

export async function juniorRoute(context, { enabled, required }) {
  const { db, account, path, method, read } = context;
  const base = "/api/v1/junior";
  if (!path.startsWith(`${base}/`)) return null;
  if (path === `${base}/policy` && method === "GET") {
    return json({ enabled, ageRequired: required, consentVersion, selfRegistrationAge: 12 });
  }
  if (!enabled) return error("junior_unavailable", 503);
  if (!account) return error("unauthorized", 401);
  const user = account.id;
  const now = Date.now();
  if (path === `${base}/invitations` && method === "GET") {
    const { results } = await db.prepare(`SELECT i.id,r.title team,i.expires_at expiresAt,
      CASE WHEN i.verified_at IS NOT NULL THEN 'verified' WHEN i.consent_at IS NOT NULL THEN 'review' ELSE 'invited' END state
      FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE i.guardian_id=?
      AND i.revoked_at IS NULL AND i.expires_at>? AND r.owner_id=i.coach_id
      AND NOT EXISTS(SELECT 1 FROM junior_profiles p WHERE p.id=i.id) ORDER BY i.expires_at LIMIT 50`).bind(user, now).all();
    return json({ invitations: results });
  }
  if (path === `${base}/invitations` && method === "POST") {
    if (account.role !== "coach") return error("role", 403);
    const { roomId, guardianId } = await read();
    if (typeof roomId !== "string" || typeof guardianId !== "string" || !uuidPattern.test(roomId) || !uuidPattern.test(guardianId) || user === guardianId) {
      return error("invalid", 400);
    }
    const id = crypto.randomUUID();
    const expiresAt = now + 7 * dayMs;
    const result = await db.prepare(`INSERT INTO junior_invitations(id,room_id,coach_id,guardian_id,expires_at)
      SELECT ?,r.id,r.owner_id,a.user_id,? FROM rooms r JOIN account_settings a ON a.user_id=?
      WHERE r.id=? AND r.owner_id=? AND r.admission_paused=0 AND a.email_verified_at IS NOT NULL
      AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=a.user_id)
      AND (SELECT count(*) FROM junior_invitations i WHERE i.coach_id=r.owner_id AND i.expires_at>?)<20`).bind(id, expiresAt, guardianId, roomId, user, now).run();
    return result.meta.changes ? json({ id, expiresAt }, 201) : error("invitation_unavailable", 409);
  }
  if (path === `${base}/reviews` && method === "GET") {
    if (!await moderator(context, now)) return error("missing", 404);
    const { results } = await db.prepare(`SELECT i.id,r.title team,i.guardian_id guardianId,i.coach_id coachId,i.jurisdiction,i.consent_at consentAt
      FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE i.consent_at IS NOT NULL AND i.verified_at IS NULL
      AND i.revoked_at IS NULL AND i.expires_at>? AND r.owner_id=i.coach_id ORDER BY i.consent_at LIMIT 50`).bind(now).all();
    return json({ reviews: results });
  }
  const invitation = path.match(/^\/api\/v1\/junior\/invitations\/([0-9a-f-]{36})(?:\/(consent|approve|profile))?$/);
  if (invitation) {
    const [, id, action] = invitation;
    if (method === "DELETE" && !action) {
      const [revoked] = await db.batch([
        db.prepare(`UPDATE junior_invitations SET revoked_at=? WHERE id=? AND guardian_id=?
          AND revoked_at IS NULL`).bind(now, id, user),
        db.prepare(`DELETE FROM junior_profiles WHERE id=? AND EXISTS(SELECT 1 FROM junior_invitations
          WHERE id=? AND guardian_id=? AND revoked_at=?)`).bind(id, id, user, now),
      ]);
      return revoked.meta.changes ? json({ ok: true }) : error("missing", 404);
    }
    if (method !== "POST") return error("missing", 404);
    if (action === "consent") {
      const input = await read();
      if (input.consentVersion !== consentVersion || input.consent !== true || typeof input.jurisdiction !== "string" ||
          !regionPattern.test(input.jurisdiction)) return error("invalid", 400);
      const result = await db.prepare(`UPDATE junior_invitations SET consent_at=?,jurisdiction=?,consent_version=?
        WHERE id=? AND guardian_id=? AND consent_at IS NULL AND revoked_at IS NULL AND expires_at>?
        AND EXISTS(SELECT 1 FROM rooms r WHERE r.id=room_id AND r.owner_id=coach_id AND r.admission_paused=0) RETURNING id`).bind(now, input.jurisdiction, consentVersion, id, user, now).first();
      return result ? json({ ok: true }) : error("missing", 404);
    }
    if (action === "approve") {
      if (!await moderator(context, now)) return error("missing", 404);
      const input = await read();
      if (input.guardianAndCoachVerified !== true) return error("invalid", 400);
      const result = await db.prepare(`UPDATE junior_invitations SET verified_at=?,verified_by=? WHERE id=?
        AND guardian_id<>? AND coach_id<>? AND consent_version=? AND verified_at IS NULL AND revoked_at IS NULL AND expires_at>?
        AND EXISTS(SELECT 1 FROM rooms r WHERE r.id=room_id AND r.owner_id=coach_id AND r.admission_paused=0)
        AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id IN (guardian_id,coach_id)) RETURNING id`).bind(now, user, id, user, user, consentVersion, now).first();
      return result ? json({ ok: true }) : error("missing", 404);
    }
    if (action === "profile") {
      const eligible = await db.prepare(`SELECT 1 FROM junior_invitations i JOIN rooms r ON r.id=i.room_id
        WHERE i.id=? AND i.guardian_id=? AND i.consent_version=? AND i.verified_at IS NOT NULL AND i.revoked_at IS NULL
        AND i.expires_at>? AND r.owner_id=i.coach_id AND r.admission_paused=0
        AND NOT EXISTS(SELECT 1 FROM junior_profiles p WHERE p.id=i.id)`).bind(id, user, consentVersion, now).first();
      if (!eligible) return error("invitation_unavailable", 409);
      const input = await read();
      const age = ageOnDate(input.birthDate, now);
      const nickname = typeof input.nickname === "string" ? input.nickname.trim() : "";
      if (age === null || age >= 12 || !nickname || nickname.length > 40) return error("invalid", 400);
      const band = ageBand(age);
      const row = await db.prepare(`INSERT INTO junior_profiles(id,nickname,age_band,review_at)
        SELECT i.id,?,?,? FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE i.id=? AND i.guardian_id=?
        AND i.consent_version=? AND i.verified_at IS NOT NULL AND i.revoked_at IS NULL AND i.expires_at>?
        AND r.owner_id=i.coach_id AND r.admission_paused=0
        AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=i.coach_id)
        ON CONFLICT DO NOTHING RETURNING id`).bind(nickname, band, ageReviewAt(input.birthDate, age, now), id, user, consentVersion, now).first();
      return row ? json({ id, ageBand: band }, 201) : error("invitation_unavailable", 409);
    }
  }
  if (path === `${base}/profiles` && method === "GET") {
    const { results } = await db.prepare(`SELECT p.id,p.nickname,p.age_band ageBand,r.title team,
      CASE WHEN i.guardian_id=? THEN 'guardian' ELSE 'coach' END viewer FROM junior_profiles p
      JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id WHERE ${viewerAccess}
      ORDER BY p.nickname LIMIT 100`).bind(user, user, user, now).all();
    return json({ profiles: results });
  }
  const profile = path.match(/^\/api\/v1\/junior\/profiles\/([0-9a-f-]{36})\/(activity|coach-support)$/);
  if (!profile) return error("missing", 404);
  const [, id, action] = profile;
  const selected = await db.prepare(`SELECT p.age_band ageBand,i.guardian_id guardianId,i.coach_id coachId
    FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id
    WHERE p.id=? AND ${viewerAccess}`).bind(id, user, user, now).first();
  if (!selected || (action === "coach-support" && selected.coachId !== user)) return error("missing", 404);
  if (method === "GET") {
    const { results } = await db.prepare(`SELECT a.activity,a.activity_day day FROM junior_activity a
      JOIN junior_profiles p ON p.id=a.profile_id JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id
      WHERE a.profile_id=? AND ${viewerAccess}
      ORDER BY a.activity_day DESC,a.id LIMIT 100`).bind(id, user, user, now).all();
    if (action === "activity") return json({ entries: results });
    const counts = Object.fromEntries(permittedActivities[selected.ageBand].map(kind => [kind, 0]));
    for (const { activity } of results) if (Object.hasOwn(counts, activity)) counts[activity]++;
    return json({ engine: "rules", ageBand: selected.ageBand, permittedActivities: permittedActivities[selected.ageBand],
      observations: observations[selected.ageBand], counts });
  }
  if (method !== "POST" || action !== "activity" || selected.coachId !== user) return error("missing", 404);
  const input = await read();
  const today = new Date(now).toISOString().slice(0, 10);
  if (!permittedActivities[selected.ageBand].includes(input.activity) || !validDate(input.day) || input.day > today) return error("invalid", 400);
  const result = await db.prepare(`INSERT INTO junior_activity(id,profile_id,activity,activity_day)
    SELECT ?,p.id,?,? FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id
    WHERE p.id=? AND ${consentActive} AND ${coachAccess} AND i.coach_id=? ON CONFLICT DO NOTHING`).bind(crypto.randomUUID(), input.activity, input.day, id, now, user).run();
  return result.meta.changes ? json({ ok: true }, 201) : error("activity_unavailable", 409);
}
