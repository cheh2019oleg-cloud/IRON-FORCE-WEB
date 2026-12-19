import { accountAge, ageOnDate } from "./age.mjs";
export { ageOnDate };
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
  "12-14": ["balance", "coordination", "controlled-movement", "endurance", "teamwork"],
  "15-17": ["balance", "coordination", "controlled-movement", "endurance", "teamwork"],
};
export const juniorBands = ["under6", "6-8", "9-11", "12-14", "15-17"];
const bandIndexOf = (band) => juniorBands.indexOf(band);
// Каталог вправ: ідентифікатори, вікові смуги, категорії та умови нагляду.
// Локалізовані назви/описи/техніка живуть у фронтенді (junior-catalog.ts);
// сервер є єдиним джерелом вікових смуг і придатності до програм.
const B = (from) => juniorBands.slice(bandIndexOf(from));
export const exerciseCatalog = [
  ["walk-line-relay", B("under6"), "balance", "none", "coach"],
  ["tiptoe-bridge", B("6-8"), "balance", "none", "coach"],
  ["one-leg-stand", B("6-8"), "balance", "none", "coach"],
  ["star-balance", B("9-11"), "balance", "none", "coach"],
  ["heel-raises", B("9-11"), "balance", "none", "coach"],
  ["teen-balance-pad", B("15-17"), "balance", "mat", "coach"],
  ["heel-toe-walk", B("under6"), "coordination", "none", "coach"],
  ["zigzag-cones", B("6-8"), "coordination", "cones", "coach"],
  ["mirror-moves", B("under6"), "coordination", "none", "coach"],
  ["rhythm-steps", B("9-11"), "coordination", "none", "coach"],
  ["balloon-keepup", B("under6"), "coordination", "ball", "adult"],
  ["ball-bounce-target", B("6-8"), "coordination", "ball", "coach"],
  ["mini-rope-skipping", B("9-11"), "coordination", "rope", "coach"],
  ["animal-walks", B("under6"), "general", "none", "coach"],
  ["obstacle-course", B("6-8"), "general", "cones", "coach"],
  ["standing-knee-lifts", B("under6"), "general", "none", "coach"],
  ["jumping-jacks-soft", B("9-11"), "general", "none", "coach"],
  ["teen-circuit-light", B("12-14"), "general", "mat", "coach"],
  ["squat-and-reach", B("9-11"), "bodyweight", "none", "coach"],
  ["wall-pushups", B("9-11"), "bodyweight", "none", "coach"],
  ["bear-crawl", B("9-11"), "bodyweight", "mat", "coach"],
  ["seated-towel-row", B("9-11"), "bodyweight", "mat", "coach"],
  ["glute-bridge", B("12-14"), "bodyweight", "mat", "coach"],
  ["plank-knees", B("12-14"), "bodyweight", "mat", "coach"],
  ["cat-cow", B("under6"), "mobility", "mat", "coach"],
  ["shoulder-rolls", B("under6"), "mobility", "none", "coach"],
  ["ankle-circles", B("6-8"), "mobility", "none", "coach"],
  ["neck-half-circles", B("9-11"), "mobility", "none", "coach"],
  ["teen-mobility-flow", B("12-14"), "mobility", "mat", "coach"],
  ["wrist-shakes", B("under6"), "warmup", "none", "coach"],
  ["march-in-place", B("under6"), "warmup", "none", "coach"],
  ["arm-swings", B("6-8"), "warmup", "none", "coach"],
  ["side-steps", B("under6"), "warmup", "none", "coach"],
  ["breathing-balloon", B("under6"), "recovery", "none", "adult"],
  ["lying-relax-scan", B("6-8"), "recovery", "mat", "adult"],
  ["child-pose", B("under6"), "recovery", "mat", "adult"],
  ["stretch-after-play", B("9-11"), "recovery", "mat", "coach"],
  ["freeze-dance", B("under6"), "games", "none", "coach"],
  ["tag-team", B("6-8"), "games", "none", "coach"],
  ["parachute-games", B("6-8"), "games", "ball", "coach"],
  ["relay-scarf", B("under6"), "games", "none", "coach"],
  ["catch-circle", B("6-8"), "games", "ball", "coach"],
  ["treasure-hunt", B("9-11"), "games", "none", "coach"],
  ["corridor-parade", B("under6"), "games", "none", "adult"],
  ["pair-mirror", B("9-11"), "team", "none", "coach"],
  ["circle-pass-ball", B("6-8"), "team", "ball", "coach"],
  ["cooperative-target", B("9-11"), "team", "ball", "coach"],
  ["teen-team-relay", B("12-14"), "team", "cones", "coach"],
].map(([id, bands, category, equipment, supervision]) => ({ id, bands, category, equipment, supervision }));
const exerciseById = new Map(exerciseCatalog.map((e) => [e.id, e]));
const badProgramWords = ["weight loss", "fat loss", "diet", "fasting", "calorie", "through pain", "bodybuilding", "steroid",
  "схуднення", "дієт", "дієта", "голод", "калорій", "через біль", "бодибилдинг", "стероїд",
  "похудени", "диет", "голодан", "калорий", "через боль", "бодибилдинг", "стероид", "减肥", "节食", "热量", "健美"];
const consentCategories = ["profile", "attendance", "progress", "coach-notes", "achievements", "schedule"];

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function parsePermissions(raw) {
  if (!raw) return null;
  try { const p = JSON.parse(raw); return p && typeof p === "object" ? p : null; } catch { return null; }
}

async function awardCheck(db, profileId, now) {
  const { results } = await db.prepare("SELECT activity,activity_day FROM junior_activity WHERE profile_id=?").bind(profileId).all();
  if (!results.length) return;
  const kinds = new Set(results.map((r) => r.activity));
  const days = new Set(results.map((r) => r.activity_day));
  const weekStart = now - 7 * dayMs;
  const recentDays = new Set(results.filter((r) => Date.parse(r.activity_day) >= weekStart).map((r) => r.activity_day));
  const coordinationCount = results.filter((r) => r.activity === "coordination").length;
  const awards = [];
  if (results.length >= 1) awards.push("first-step");
  if (recentDays.size >= 4) awards.push("active-week");
  if (coordinationCount >= 5) awards.push("balance-master");
  if (kinds.size >= 3) awards.push("new-move");
  if (results.length >= 10) awards.push("friend-of-sport");
  if (results.length >= 20) awards.push("persistence");
  for (const badge of awards) {
    await db.prepare("INSERT INTO junior_achievements(id,profile_id,badge,awarded_at) VALUES (?,?,?,?) ON CONFLICT(profile_id,badge) DO NOTHING")
      .bind(crypto.randomUUID(), profileId, badge, now).run();
  }
  void days;
}

async function consentEvent(db, invitationId, kind, actorId, permissions, now) {
  await db.prepare("INSERT INTO junior_consent_events(id,invitation_id,kind,actor_id,permissions,consent_version,at) VALUES (?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(), invitationId, kind, actorId ?? null, permissions ? JSON.stringify(permissions) : null, consentVersion, now).run();
}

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
  if (!account || !tokenHash) return false;
  const isOwner = !!adminUserId && account.id === adminUserId.trim();
  if (!isOwner) {
    let grant = await db.prepare("SELECT role,permissions FROM admin_grants WHERE user_id=? AND revoked_at IS NULL AND suspended_at IS NULL").bind(account.id).first().catch(() => "lookup_failed");
    if (grant === "lookup_failed") {
      const fallback = await db.prepare("SELECT role FROM admin_grants WHERE user_id=? AND revoked_at IS NULL").bind(account.id).first().catch(() => null);
      grant = fallback && ["admin", "junior_operator"].includes(fallback.role) ? fallback : null;
    }
    if (!grant) return false;
    let permissions = [];
    try { permissions = JSON.parse(grant.permissions ?? "[]"); } catch { permissions = []; }
    if (!["admin", "junior_operator"].includes(grant.role) && !permissions.includes("junior.view") && !permissions.includes("junior.edit")) return false;
  }
  const row = await db.prepare("SELECT 1 FROM admin_sessions WHERE session_hash=? AND expires_at>? UNION ALL SELECT 1 FROM admin_cabinet_sessions WHERE session_hash=? AND expires_at>? LIMIT 1").bind(tokenHash, now, tokenHash, now).first().catch(() => null);
  return !!row;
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
    const coachView = account.role === "coach";
    const { results } = await db.prepare(`SELECT i.id,r.title team,i.expires_at expiresAt,i.permissions,
      i.link_token_hash IS NOT NULL hasLink,i.jurisdiction,i.consent_at consentAt,i.consent_version consentVersion,
      CASE WHEN i.verified_at IS NOT NULL THEN 'verified' WHEN i.consent_at IS NOT NULL THEN 'review' ELSE 'invited' END state
      FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE (i.guardian_id=?${coachView ? " OR i.coach_id=?" : ""})
      AND i.revoked_at IS NULL AND i.expires_at>? AND r.owner_id=i.coach_id
      AND NOT EXISTS(SELECT 1 FROM junior_profiles p WHERE p.id=i.id) ORDER BY i.expires_at LIMIT 50`).bind(...(coachView ? [user, user, now] : [user, now])).all();
    return json({ invitations: results.map((r) => ({ ...r, permissions: parsePermissions(r.permissions) })) });
  }
  const linkResolve = path.match(/^\/api\/v1\/junior\/invitations\/link\/([0-9a-f]{32})$/);
  if (linkResolve && method === "GET") {
    const hash = await sha256Hex(linkResolve[1]);
    const row = await db.prepare(`SELECT i.id,r.title team,i.guardian_id guardianId,
      CASE WHEN i.verified_at IS NOT NULL THEN 'verified' WHEN i.consent_at IS NOT NULL THEN 'review' ELSE 'invited' END state
      FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE i.link_token_hash=? AND i.revoked_at IS NULL
      AND i.expires_at>? AND r.owner_id=i.coach_id`).bind(hash, now).first();
    if (!row || row.guardianId !== user) return error("missing", 404);
    await consentEvent(db, row.id, "link_used", user, null, now).catch(() => {});
    return json({ invitation: { id: row.id, team: row.team, state: row.state } });
  }
  if (path === `${base}/catalog` && method === "GET") {
    return json({ exercises: exerciseCatalog, bands: juniorBands });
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
    if (result.meta.changes) await consentEvent(db, id, "invited", user, null, now).catch(() => {});
    return result.meta.changes ? json({ id, expiresAt }, 201) : error("invitation_unavailable", 409);
  }
  if (path === `${base}/reviews` && method === "GET") {
    if (!await moderator(context, now)) return error("missing", 404);
    const { results } = await db.prepare(`SELECT i.id,r.title team,i.guardian_id guardianId,i.coach_id coachId,i.jurisdiction,i.consent_at consentAt
      FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE i.consent_at IS NOT NULL AND i.verified_at IS NULL
      AND i.revoked_at IS NULL AND i.expires_at>? AND r.owner_id=i.coach_id ORDER BY i.consent_at LIMIT 50`).bind(now).all();
    return json({ reviews: results });
  }
  const invitation = path.match(/^\/api\/v1\/junior\/invitations\/([0-9a-f-]{36})(?:\/(consent|approve|profile|link))?$/);
  if (invitation) {
    const [, id, action] = invitation;
    if (method === "DELETE" && !action) {
      const [revoked] = await db.batch([
        db.prepare(`UPDATE junior_invitations SET revoked_at=? WHERE id=? AND guardian_id=?
          AND revoked_at IS NULL`).bind(now, id, user),
        db.prepare(`DELETE FROM junior_achievements WHERE profile_id=? AND EXISTS(SELECT 1 FROM junior_invitations
          WHERE id=? AND guardian_id=? AND revoked_at=?)`).bind(id, id, user, now),
        db.prepare(`DELETE FROM junior_observations WHERE profile_id=? AND EXISTS(SELECT 1 FROM junior_invitations
          WHERE id=? AND guardian_id=? AND revoked_at=?)`).bind(id, id, user, now),
        db.prepare(`DELETE FROM junior_programs WHERE profile_id=? AND EXISTS(SELECT 1 FROM junior_invitations
          WHERE id=? AND guardian_id=? AND revoked_at=?)`).bind(id, id, user, now),
        db.prepare(`DELETE FROM junior_group_members WHERE member_kind='profile' AND member_id=? AND EXISTS(SELECT 1 FROM junior_invitations
          WHERE id=? AND guardian_id=? AND revoked_at=?)`).bind(id, id, user, now),
        db.prepare(`DELETE FROM junior_profiles WHERE id=? AND EXISTS(SELECT 1 FROM junior_invitations
          WHERE id=? AND guardian_id=? AND revoked_at=?)`).bind(id, id, user, now),
      ]);
      if (revoked.meta.changes) await consentEvent(db, id, "revoked", user, null, now).catch(() => {});
      return revoked.meta.changes ? json({ ok: true }) : error("missing", 404);
    }
    if (method !== "POST") return error("missing", 404);
    if (action === "link") {
      const token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const hash = await sha256Hex(token);
      const result = await db.prepare(`UPDATE junior_invitations SET link_token_hash=? WHERE id=? AND coach_id=?
        AND revoked_at IS NULL AND expires_at>? RETURNING id`).bind(hash, id, user, now).first();
      if (!result) return error("missing", 404);
      await consentEvent(db, id, "link_created", user, null, now).catch(() => {});
      return json({ token, path: `/junior?guardianInvite=${token}` });
    }
    if (action === "consent") {
      const input = await read();
      if (input.consentVersion !== consentVersion || input.consent !== true || typeof input.jurisdiction !== "string" ||
          !regionPattern.test(input.jurisdiction)) return error("invalid", 400);
      let permissions = null;
      if (input.permissions !== undefined) {
        if (!input.permissions || typeof input.permissions !== "object" || Array.isArray(input.permissions)) return error("invalid", 400);
        permissions = {};
        for (const key of consentCategories) permissions[key] = input.permissions[key] === true;
        if (!Object.values(permissions).some(Boolean)) return error("invalid", 400);
      }
      const result = await db.prepare(`UPDATE junior_invitations SET consent_at=?,jurisdiction=?,consent_version=?,permissions=?
        WHERE id=? AND guardian_id=? AND consent_at IS NULL AND revoked_at IS NULL AND expires_at>?
        AND EXISTS(SELECT 1 FROM rooms r WHERE r.id=room_id AND r.owner_id=coach_id AND r.admission_paused=0) RETURNING id`).bind(now, input.jurisdiction, consentVersion, permissions ? JSON.stringify(permissions) : null, id, user, now).first();
      if (result) await consentEvent(db, id, "submitted", user, permissions, now).catch(() => {});
      return result ? json({ ok: true }) : error("missing", 404);
    }
    if (action === "approve") {
      if (!await moderator(context, now)) return error("missing", 404);
      const input = await read();
      if (input.guardianAndCoachVerified !== true) return error("invalid", 400);
      const result = await db.prepare(`UPDATE junior_invitations SET verified_at=?,verified_by=? WHERE id=?
        AND guardian_id<>? AND coach_id<>? AND consent_version=? AND verified_at IS NULL AND revoked_at IS NULL AND expires_at>?
        AND EXISTS(SELECT 1 FROM rooms r WHERE r.id=room_id AND r.owner_id=coach_id AND r.admission_paused=0)
        AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id IN (guardian_id,coach_id)) RETURNING id,permissions`).bind(now, user, id, user, user, consentVersion, now).first();
      if (result) {
        await consentEvent(db, id, "verified", user, parsePermissions(result.permissions), now).catch(() => {});
        await consentEvent(db, id, "granted", user, parsePermissions(result.permissions), now).catch(() => {});
      }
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
  if (path === `${base}/groups` && method === "GET") {
    const { results } = await db.prepare(`SELECT g.id,g.name,g.age_band ageBand,g.room_id roomId,g.created_at createdAt,
      (SELECT COUNT(*) FROM junior_group_members m WHERE m.group_id=g.id) members
      FROM junior_groups g WHERE g.coach_id=? OR EXISTS(SELECT 1 FROM junior_group_members m
      JOIN junior_profiles p ON p.id=m.member_id JOIN junior_invitations i ON i.id=p.id
      WHERE m.group_id=g.id AND m.member_kind='profile' AND i.guardian_id=?)
      ORDER BY g.created_at DESC LIMIT 100`).bind(user, user).all();
    return json({ groups: results });
  }
  if (path === `${base}/groups` && method === "POST") {
    if (account.role !== "coach") return error("role", 403);
    const input = await read();
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (!name || name.length > 80 || !juniorBands.includes(input.ageBand)) return error("invalid", 400);
    const roomId = typeof input.roomId === "string" && uuidPattern.test(input.roomId) ? input.roomId : null;
    if (input.roomId !== undefined && input.roomId !== null && !roomId) return error("invalid", 400);
    const id = crypto.randomUUID();
    const result = await db.prepare(`INSERT INTO junior_groups(id,coach_id,name,age_band,room_id,created_at)
      SELECT ?,r.owner_id,?,?,r.id,? FROM rooms r WHERE r.id=? AND r.owner_id=? RETURNING id`)
      .bind(id, name, input.ageBand, now, roomId ?? "", user).first().catch(() => null);
    if (roomId && !result) return error("missing", 404);
    if (!roomId) {
      await db.prepare("INSERT INTO junior_groups(id,coach_id,name,age_band,room_id,created_at) VALUES (?,?,?,?,NULL,?)")
        .bind(id, user, name, input.ageBand, now).run();
      return json({ id, name, ageBand: input.ageBand }, 201);
    }
    return json({ id, name, ageBand: input.ageBand }, 201);
  }
  const groupMembers = path.match(/^\/api\/v1\/junior\/groups\/([0-9a-f-]{36})\/members$/);
  if (groupMembers && (method === "POST" || method === "DELETE")) {
    if (account.role !== "coach") return error("role", 403);
    const groupId = groupMembers[1];
    const input = await read();
    const kind = input.kind, memberId = input.memberId;
    if (!["profile", "user"].includes(kind) || typeof memberId !== "string" || !uuidPattern.test(memberId)) return error("invalid", 400);
    const group = await db.prepare("SELECT age_band ageBand FROM junior_groups WHERE id=? AND coach_id=?").bind(groupId, user).first();
    if (!group) return error("missing", 404);
    if (method === "DELETE") {
      const r = await db.prepare("DELETE FROM junior_group_members WHERE group_id=? AND member_kind=? AND member_id=?").bind(groupId, kind, memberId).run();
      return r.meta.changes ? json({ ok: true }) : error("missing", 404);
    }
    if (kind === "profile") {
      const member = await db.prepare(`SELECT p.age_band ageBand FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id
        JOIN rooms r ON r.id=i.room_id WHERE p.id=? AND ${consentActive} AND ${coachAccess}`).bind(memberId, now).first();
      if (!member || member.ageBand !== group.ageBand) return error("invalid_member", 409);
    } else {
      const a = await accountAge(db, memberId, now);
      const inBand = group.ageBand === "12-14" ? a.age >= 12 && a.age <= 14 : group.ageBand === "15-17" ? a.age >= 15 && a.age <= 17 : false;
      if (!inBand || a.category !== "teen") return error("invalid_member", 409);
    }
    const r = await db.prepare("INSERT INTO junior_group_members(group_id,member_kind,member_id,created_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING")
      .bind(groupId, kind, memberId, now).run();
    return r.meta.changes ? json({ ok: true }, 201) : error("invalid_member", 409);
  }
  const groupList = path.match(/^\/api\/v1\/junior\/groups\/([0-9a-f-]{36})\/members$/);
  if (groupList && method === "GET") {
    const groupId = groupList[1];
    const owned = await db.prepare("SELECT 1 FROM junior_groups WHERE id=? AND coach_id=?").bind(groupId, user).first();
    if (!owned) return error("missing", 404);
    const { results } = await db.prepare("SELECT member_kind kind,member_id memberId FROM junior_group_members WHERE group_id=? ORDER BY created_at")
      .bind(groupId).all();
    return json({ members: results });
  }
  if (path === `${base}/programs` && method === "GET") {
    const { results } = await db.prepare(`SELECT pr.id,pr.title,pr.profile_id profileId,pr.group_id groupId,pr.exercise_ids exerciseIds,
      pr.age_band ageBand,pr.sessions_done sessionsDone,pr.created_at createdAt,p.nickname
      FROM junior_programs pr LEFT JOIN junior_profiles p ON p.id=pr.profile_id
      LEFT JOIN junior_invitations i ON i.id=pr.profile_id LEFT JOIN rooms r ON r.id=i.room_id
      WHERE pr.coach_id=? OR (i.guardian_id=? AND ${consentActive} AND ${coachAccess})
      ORDER BY pr.created_at DESC LIMIT 100`).bind(user, user, now).all();
    return json({ programs: results.map((r) => ({ ...r, exerciseIds: JSON.parse(r.exerciseIds) })) });
  }
  if (path === `${base}/programs` && method === "POST") {
    if (account.role !== "coach") return error("role", 403);
    const input = await read();
    const title = typeof input.title === "string" ? input.title.trim() : "";
    const exerciseIds = Array.isArray(input.exerciseIds) ? [...new Set(input.exerciseIds)] : [];
    if (!title || title.length > 120 || exerciseIds.length < 1 || exerciseIds.length > 20 ||
        exerciseIds.some((e) => typeof e !== "string" || !exerciseById.has(e))) return error("invalid", 400);
    const haystack = `${title} ${typeof input.note === "string" ? input.note : ""}`.toLowerCase();
    if (badProgramWords.some((w) => haystack.includes(w))) return error("unsafe_program", 400);
    let band = null;
    if (typeof input.profileId === "string" && uuidPattern.test(input.profileId)) {
      const member = await db.prepare(`SELECT p.age_band ageBand FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id
        JOIN rooms r ON r.id=i.room_id WHERE p.id=? AND ${consentActive} AND ${coachAccess}`).bind(input.profileId, now).first();
      if (!member) return error("missing", 404);
      band = member.ageBand;
    } else if (typeof input.groupId === "string" && uuidPattern.test(input.groupId)) {
      const group = await db.prepare("SELECT age_band ageBand FROM junior_groups WHERE id=? AND coach_id=?").bind(input.groupId, user).first();
      if (!group) return error("missing", 404);
      band = group.ageBand;
    } else return error("invalid", 400);
    if (exerciseIds.some((e) => !exerciseById.get(e).bands.includes(band))) return error("unsafe_program", 400);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO junior_programs(id,coach_id,profile_id,group_id,title,exercise_ids,age_band,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(id, user, input.profileId ?? null, input.groupId ?? null, title, JSON.stringify(exerciseIds), band, now).run();
    return json({ id, title, ageBand: band, exerciseIds }, 201);
  }
  const programSession = path.match(/^\/api\/v1\/junior\/programs\/([0-9a-f-]{36})\/session$/);
  if (programSession && method === "POST") {
    if (account.role !== "coach") return error("role", 403);
    const program = await db.prepare("SELECT profile_id profileId FROM junior_programs WHERE id=? AND coach_id=?").bind(programSession[1], user).first();
    if (!program) return error("missing", 404);
    const r = await db.prepare("UPDATE junior_programs SET sessions_done=sessions_done+1 WHERE id=? AND coach_id=? RETURNING sessions_done")
      .bind(programSession[1], user).first();
    if (program.profileId) {
      const today = new Date(now).toISOString().slice(0, 10);
      await db.prepare("INSERT INTO junior_activity(id,profile_id,activity,activity_day) VALUES (?,?,?,?) ON CONFLICT(profile_id,activity_day,activity) DO NOTHING")
        .bind(crypto.randomUUID(), program.profileId, "active-play", today).run().catch(() => {});
      await awardCheck(db, program.profileId, now);
    }
    return json({ ok: true, sessionsDone: r?.sessions_done ?? null });
  }
  if (path === `${base}/profiles` && method === "GET") {
    const { results } = await db.prepare(`SELECT p.id,p.nickname,p.age_band ageBand,r.title team,
      CASE WHEN i.guardian_id=? THEN 'guardian' ELSE 'coach' END viewer FROM junior_profiles p
      JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id WHERE ${viewerAccess}
      ORDER BY p.nickname LIMIT 100`).bind(user, user, user, now).all();
    return json({ profiles: results });
  }
  const profile = path.match(/^\/api\/v1\/junior\/profiles\/([0-9a-f-]{36})\/(activity|coach-support|observations|achievements|guardian-report)$/);
  if (!profile) return error("missing", 404);
  const [, id, action] = profile;
  const selected = await db.prepare(`SELECT p.age_band ageBand,p.nickname,i.guardian_id guardianId,i.coach_id coachId,i.room_id roomId,i.permissions
    FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id
    WHERE p.id=? AND ${viewerAccess}`).bind(id, user, user, now).first();
  if (!selected || (action === "coach-support" && selected.coachId !== user)) return error("missing", 404);
  const permissions = parsePermissions(selected.permissions);
  const denied = (category) => permissions && permissions[category] === false;
  if (action === "guardian-report") {
    if (selected.guardianId !== user || method !== "GET") return error("missing", 404);
    const [activity, achievements, observationRows, program, schedule] = await Promise.all([
      db.prepare("SELECT activity,activity_day day FROM junior_activity WHERE profile_id=? ORDER BY activity_day DESC LIMIT 100").bind(id).all(),
      db.prepare("SELECT badge,awarded_at awardedAt FROM junior_achievements WHERE profile_id=? ORDER BY awarded_at").bind(id).all(),
      denied("coach-notes") ? { results: [] } : db.prepare("SELECT kind,note,created_at createdAt FROM junior_observations WHERE profile_id=? ORDER BY created_at DESC LIMIT 20").bind(id).all(),
      db.prepare("SELECT id,title,exercise_ids exerciseIds,age_band ageBand,sessions_done sessionsDone FROM junior_programs WHERE profile_id=? ORDER BY created_at DESC LIMIT 1").bind(id).first(),
      db.prepare("SELECT id,title,starts_at startsAt FROM room_sessions WHERE room_id=? AND starts_at>=? AND cancelled_at IS NULL ORDER BY starts_at LIMIT 20").bind(selected.roomId, now).all().catch(() => ({ results: [] })),
    ]);
    const counts = {};
    for (const e of activity.results) counts[e.activity] = (counts[e.activity] ?? 0) + 1;
    return json({
      profile: { id, nickname: selected.nickname, ageBand: selected.ageBand },
      permissions: permissions ?? Object.fromEntries(consentCategories.map((c) => [c, true])),
      schedule: schedule.results,
      attendance: { total: activity.results.length, distinctDays: new Set(activity.results.map((e) => e.day)).size, counts, recent: activity.results.slice(0, 20) },
      program: program ? { ...program, exerciseIds: JSON.parse(program.exerciseIds) } : null,
      achievements: achievements.results,
      observations: observationRows.results,
    });
  }
  if (action === "achievements") {
    if (method === "GET") {
      if (denied("achievements") && selected.guardianId === user) return error("permission_denied", 403);
      const { results } = await db.prepare("SELECT badge,awarded_at awardedAt FROM junior_achievements WHERE profile_id=? ORDER BY awarded_at").bind(id).all();
      return json({ achievements: results });
    }
    if (method !== "POST" || selected.coachId !== user) return error("missing", 404);
    const input = await read();
    if (!["nature-guardian", "team-player"].includes(input.badge)) return error("invalid", 400);
    const r = await db.prepare("INSERT INTO junior_achievements(id,profile_id,badge,awarded_at) VALUES (?,?,?,?) ON CONFLICT(profile_id,badge) DO NOTHING")
      .bind(crypto.randomUUID(), id, input.badge, now).run();
    return r.meta.changes ? json({ ok: true }, 201) : error("already_awarded", 409);
  }
  if (action === "observations") {
    if (method === "GET") {
      if (denied("coach-notes") && selected.guardianId === user) return error("permission_denied", 403);
      const { results } = await db.prepare("SELECT kind,note,created_at createdAt FROM junior_observations WHERE profile_id=? ORDER BY created_at DESC LIMIT 50").bind(id).all();
      return json({ observations: results });
    }
    if (method !== "POST" || selected.coachId !== user) return error("missing", 404);
    const input = await read();
    if (!observations[selected.ageBand]?.includes(input.kind) && !["participation", "balance", "coordination", "mobility", "controlled-movement", "endurance", "teamwork"].includes(input.kind)) return error("invalid", 400);
    const note = typeof input.note === "string" ? input.note.trim().slice(0, 500) : "";
    const r = await db.prepare(`INSERT INTO junior_observations(id,profile_id,coach_id,kind,note,created_at)
      SELECT ?,p.id,i.coach_id,?,?,? FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id JOIN rooms r ON r.id=i.room_id
      WHERE p.id=? AND ${consentActive} AND ${coachAccess} AND i.coach_id=?`).bind(crypto.randomUUID(), input.kind, note, now, id, now, user).run();
    if (!r.meta.changes) return error("missing", 404);
    if (input.kind === "teamwork") awardCheck(db, id, now).catch(() => {});
    return json({ ok: true }, 201);
  }
  if (method === "GET") {
    if (action === "coach-support" && denied("progress") && selected.coachId === user) return error("permission_denied", 403);
    if (action === "activity" && denied("attendance") && selected.guardianId === user) return error("permission_denied", 403);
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
  if (!result.meta.changes) return error("activity_unavailable", 409);
  await awardCheck(db, id, now).catch(() => {});
  return json({ ok: true }, 201);
}
