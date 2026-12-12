// IRON ROOM FINAL 1.0.0 sidecar. Mounted at /api/v1/room-center/*.
// Existing legacy ROOM tables and handlers (rooms, room_members,
// room_sessions, room_attendance, room_coach_consents, legacy
// /api/v1/rooms/* and community room feed) are reused, not replaced:
// membership itself still lives in room_members, so every legacy access
// check keeps working. This sidecar adds presentation profiles with
// personal slugs, expiring/limited invite links (codes stored only as
// SHA-256 hashes), join requests for approval/discoverable rooms,
// room-scoped roles (owner/coach/assistant/athlete), explicit blocks,
// membership history, a sports materials library, room feed pinning and
// moderation, schedule notifications and an audit log for critical
// actions. No room role ever grants IRON FORCE admin powers. Leaving,
// removal or blocking deletes the membership row (and its coach consent
// via FK), so legacy feed/schedule access ends immediately, while the
// athlete's own workout journal is untouched.
import { accountAge } from "./age.mjs";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const accessModes = ["private", "approval", "discoverable"];
const materialKinds = ["guide", "instruction", "exercise", "complex", "recovery", "photo", "link", "program", "tip"];
const managerRoles = ["owner", "coach", "assistant"];
const photoPattern = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/;
const slugPattern = /^[a-z0-9][a-z0-9-]{2,59}$/;
const exercisePattern = /^[a-z0-9][a-z0-9-]{1,59}$/;

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
}
function fail(error, status) { return json({ error }, status); }
function text(value) { return typeof value === "string" ? value.trim() : ""; }
function isUuid(v) { return typeof v === "string" && uuidPattern.test(v); }
function whole(value, min, max) { return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max; }
function dayOk(value) { return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value; }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function dayTs(day) { return Date.parse(day + "T00:00:00Z"); }
async function limited(db, user, action, max) {
  const now = Date.now();
  const row = await db.prepare(`INSERT INTO coach_limits VALUES (?,1,?) ON CONFLICT(bucket)
    DO UPDATE SET n=CASE WHEN reset_at<=? THEN 1 ELSE n+1 END,
    reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING n`)
    .bind(`room:${user}:${action}`, now + 60000, now, now, now + 60000).first();
  return !!row && row.n <= max;
}
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function randomCode() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function notify(db, recipient, actor, targetType, targetId) {
  if (!recipient || recipient === actor) return;
  await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
    .bind(crypto.randomUUID(), recipient, actor, "event", targetType, targetId, Date.now()).run();
}
async function notifyMembers(db, roomId, actor, targetType, targetId) {
  const { results } = await db.prepare("SELECT user_id FROM room_members WHERE room_id=? LIMIT 250").bind(roomId).all();
  for (const r of results) await notify(db, r.user_id, actor, targetType, targetId);
}
async function isSuspended(db, userId) {
  const row = await db.prepare("SELECT 1 FROM account_suspensions WHERE user_id=?").bind(userId).first();
  return !!row;
}
async function ageInfo(db, userId) {
  const a = await accountAge(db, userId);
  return { birthYear: a.birthYear, ageGroup: a.isMinor ? "minor" : a.ageUnknown ? "unknown" : "adult", category: a.category, isMinor: a.isMinor, ageUnknown: a.ageUnknown };
}
async function audit(db, roomId, actorId, action, targetUserId, details) {
  await db.prepare("INSERT INTO room_audit_log (id,room_id,actor_id,action,target_user_id,details,created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(), roomId, actorId, action, targetUserId || null, text(details).slice(0, 300), Date.now()).run();
}
function slugify(title, roomId) {
  const map = { а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ya", ы: "y", э: "e", ё: "yo", ъ: "" };
  let out = "";
  for (const ch of String(title || "").toLowerCase()) out += map[ch] ?? ch;
  out = out.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  if (out.length < 3) out = "room";
  return out + "-" + String(roomId || "").replace(/[^a-z0-9]/gi, "").slice(0, 6).toLowerCase();
}
async function ensureProfile(db, room) {
  await db.prepare("INSERT OR IGNORE INTO coach_room_meta (room_id,archived,direction,level,updated_at) VALUES (?,0,'','',?)").bind(room.id, Date.now()).run();
  let profile = await db.prepare("SELECT * FROM room_center_profiles WHERE room_id=?").bind(room.id).first();
  if (!profile) {
    let slug = slugify(room.title, room.id);
    for (let attempt = 0; attempt < 5; attempt++) {
      const taken = await db.prepare("SELECT 1 FROM room_center_profiles WHERE slug=? AND room_id<>?").bind(slug, room.id).first();
      if (!taken) break;
      slug = slugify(room.title, room.id) + "-" + randomCode().slice(0, 4);
    }
    await db.prepare("INSERT OR IGNORE INTO room_center_profiles (room_id,slug,access_mode,rules,welcome_message,contacts,updated_at) VALUES (?,?,'private','','','',?)")
      .bind(room.id, slug, Date.now()).run();
    profile = await db.prepare("SELECT * FROM room_center_profiles WHERE room_id=?").bind(room.id).first();
  }
  return profile;
}
async function roomJoined(db, roomId, profile, meta, ownerRow) {
  const [metaRow, owner] = await db.batch([
    db.prepare("SELECT archived,direction,level FROM coach_room_meta WHERE room_id=?").bind(roomId),
    db.prepare("SELECT u.name,u.role,p.specialty FROM users u LEFT JOIN coach_profiles p ON p.user_id=u.id WHERE u.id=?").bind(ownerRow.owner_id),
  ]);
  const m = metaRow.results[0];
  return {
    id: roomId, title: room_row_title(roomId, ownerRow), description: ownerRow.description, accent: ownerRow.accent,
    slug: profile?.slug ?? "", accessMode: profile?.access_mode ?? "private",
    rules: profile?.rules ?? "", welcomeMessage: profile?.welcome_message ?? "", contacts: profile?.contacts ?? "",
    logoData: profile?.logo_data ?? null, coverData: profile?.cover_data ?? null,
    direction: m?.direction ?? "", level: m?.level ?? "", archived: (m?.archived ?? 0) === 1,
    admissionPaused: (ownerRow.admission_paused ?? 0) === 1,
    ownerId: ownerRow.owner_id, ownerName: owner.results[0]?.name ?? "", ownerRole: owner.results[0]?.role ?? "",
    ownerSpecialty: owner.results[0]?.specialty ?? "",
  };
}
function room_row_title(roomId, ownerRow) { return ownerRow.title; }
async function getRoom(db, roomId) {
  return await db.prepare("SELECT id,owner_id,title,description,invite,accent,admission_paused FROM rooms WHERE id=?").bind(roomId).first();
}
async function roleOf(db, room, userId) {
  if (!room) return null;
  if (room.owner_id === userId) return { role: "owner", meta: null };
  const member = await db.prepare("SELECT 1 FROM room_members WHERE room_id=? AND user_id=?").bind(room.id, userId).first();
  if (!member) return null;
  const meta = await db.prepare("SELECT role,status,joined_at joinedAt FROM room_memberships_meta WHERE room_id=? AND user_id=?").bind(room.id, userId).first();
  return { role: meta?.role ?? "athlete", meta };
}
function isManager(role) { return managerRoles.includes(role); }
async function blockedRow(db, roomId, userId) {
  return await db.prepare("SELECT 1 FROM room_blocks WHERE room_id=? AND user_id=?").bind(roomId, userId).first();
}
async function upsertMeta(db, roomId, userId, role, status, joinedAt) {
  const now = Date.now();
  await db.prepare(`INSERT INTO room_memberships_meta (room_id,user_id,role,status,joined_at,updated_at) VALUES (?,?,?,?,?,?)
    ON CONFLICT(room_id,user_id) DO UPDATE SET role=excluded.role,status=excluded.status,
    joined_at=CASE WHEN room_memberships_meta.status<>'active' THEN excluded.joined_at ELSE room_memberships_meta.joined_at END,updated_at=excluded.updated_at`)
    .bind(roomId, userId, role, status, joinedAt || now, now).run();
}
async function resolveInvite(db, code) {
  const normalized = text(code).toLowerCase();
  if (!/^[a-f0-9]{32}$/.test(normalized)) return { status: "invalid" };
  const hash = await sha256Hex(normalized);
  const link = await db.prepare("SELECT * FROM room_invite_links WHERE code_hash=?").bind(hash).first();
  if (link) {
    if (link.revoked_at) return { status: "revoked" };
    if (link.expires_at && link.expires_at <= Date.now()) return { status: "expired" };
    if (link.max_uses !== null && link.used_count >= link.max_uses) return { status: "exhausted" };
    const room = await getRoom(db, link.room_id);
    return room ? { status: "ok", room, link, legacy: false } : { status: "invalid" };
  }
  const room = await db.prepare("SELECT id,owner_id,title,description,invite,accent,admission_paused FROM rooms WHERE invite=?").bind(normalized).first();
  return room ? { status: "ok", room, link: null, legacy: true } : { status: "invalid" };
}
async function presentation(db, room) {
  const profile = await ensureProfile(db, room);
  const view = await roomJoined(db, room.id, profile, null, room);
  const count = await db.prepare("SELECT COUNT(*) n FROM room_members WHERE room_id=?").bind(room.id).first();
  const { slug, accessMode, rules, ...rest } = view;
  return { ...rest, slug, accessMode, rules, membersCount: count?.n ?? 0 };
}
function validPhoto(value) {
  return value === null || value === undefined || value === "" ? null
    : (typeof value === "string" && value.length <= 262144 && photoPattern.test(value) ? value : undefined);
}
const youtubeIdPattern = /^[A-Za-z0-9_-]{11}$/;
function parseYouTubeId(value) {
  const raw = text(value);
  if (!raw || raw.length > 500) return null;
  if (youtubeIdPattern.test(raw)) return raw;
  let parsed;
  try { parsed = new URL(raw); } catch { return null; }
  if (!["http:", "https:"].includes(parsed.protocol)) return null;
  const host = parsed.hostname.toLowerCase();
  const parts = parsed.pathname.split("/").filter(Boolean);
  let candidate = null;
  if (host === "youtu.be" || host === "www.youtu.be") candidate = parts[0] ?? null;
  else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"].includes(host)) {
    if (parts[0] === "watch") candidate = parsed.searchParams.get("v");
    else if (["shorts", "embed", "live", "v"].includes(parts[0])) candidate = parts[1] ?? null;
  }
  return candidate && youtubeIdPattern.test(candidate) ? candidate : null;
}
function parseRoomVideo(input, existing) {
  const merged = { ...existing, ...input };
  const youtubeId = parseYouTubeId(merged.youtubeUrl ?? merged.youtubeId);
  const title = text(merged.title);
  const description = text(merged.description);
  const category = text(merged.category);
  const durationSec = merged.durationSec === undefined || merged.durationSec === null || merged.durationSec === "" ? null : merged.durationSec;
  if (!youtubeId || !title || title.length > 200 || description.length > 2000 || category.length > 60) return null;
  if (durationSec !== null && !whole(durationSec, 0, 86400)) return null;
  if (merged.pinned !== undefined && typeof merged.pinned !== "boolean") return null;
  return { youtubeId, title, description, category, durationSec, pinned: merged.pinned === true ? 1 : 0 };
}

export async function roomCenterRoute(context, url) {
  const { db, account, path, method, read } = context;
  if (!path.startsWith("/api/v1/room-center/")) return null;

  const publicToken = path.match(/^\/api\/v1\/room-center\/public\/token\/([a-f0-9]{32})$/i);
  if (publicToken && method === "GET") {
    const resolved = await resolveInvite(db, publicToken[1]);
    if (resolved.status !== "ok") return fail("missing", 404);
    return json({ room: await presentation(db, resolved.room) });
  }
  const publicSlug = path.match(/^\/api\/v1\/room-center\/public\/slug\/([a-z0-9-]{3,60})$/);
  if (publicSlug && method === "GET") {
    const profile = await db.prepare("SELECT room_id,access_mode FROM room_center_profiles WHERE slug=?").bind(publicSlug[1]).first();
    if (!profile || profile.access_mode !== "discoverable") return fail("missing", 404);
    const room = await getRoom(db, profile.room_id);
    if (!room) return fail("missing", 404);
    const meta = await db.prepare("SELECT archived FROM coach_room_meta WHERE room_id=?").bind(room.id).first();
    if (meta?.archived === 1) return fail("missing", 404);
    return json({ room: await presentation(db, room) });
  }

  if (!account) return fail("unauthorized", 401);
  const me = account.id;
  if (await isSuspended(db, me)) return fail("role", 403);
  const isCoach = account.role === "coach";
  const age = await ageInfo(db, me);

  const roomMatch = path.match(/^\/api\/v1\/room-center\/rooms\/([0-9a-f-]{36})(?:\/(.+))?$/);
  const loadAccess = async (roomId) => {
    const room = await getRoom(db, roomId);
    if (!room) return null;
    const access = await roleOf(db, room, me);
    if (!access) return null;
    const profile = await ensureProfile(db, room);
    return { room, profile, role: access.role, meta: access.meta };
  };
  const managerDenied = (access) => !access || !isManager(access.role) ? fail("role", 403) : null;

  // ---------- Discover (known adults only) ----------
  if (path === "/api/v1/room-center/discover" && method === "GET") {
    if (age.isMinor || age.ageUnknown) return json({ rooms: [] });
    const q = text(url.searchParams.get("q")).slice(0, 80);
    const { results } = await db.prepare(`SELECT r.id,r.title,r.description,r.accent,p.slug,p.access_mode accessMode,
      m.direction,m.level,u.name ownerName,(SELECT COUNT(*) FROM room_members WHERE room_id=r.id) membersCount
      FROM room_center_profiles p JOIN rooms r ON r.id=p.room_id JOIN users u ON u.id=r.owner_id
      LEFT JOIN coach_room_meta m ON m.room_id=r.id
      WHERE p.access_mode='discoverable' AND COALESCE(m.archived,0)=0 AND r.admission_paused=0
      AND (?='' OR instr(lower(r.title),lower(?))>0) ORDER BY r.title LIMIT 50`).bind(q, q).all();
    return json({ rooms: results });
  }

  // ---------- Invite links (resolve/revoke by id) ----------
  const inviteRevoke = path.match(/^\/api\/v1\/room-center\/invites\/([0-9a-f-]{36})\/revoke$/);
  if (inviteRevoke && method === "POST") {
    const link = await db.prepare("SELECT * FROM room_invite_links WHERE id=?").bind(inviteRevoke[1]).first();
    if (!link) return fail("missing", 404);
    const access = await loadAccess(link.room_id);
    if (!access || !(access.role === "owner" || access.role === "coach")) return fail("role", 403);
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    if (!link.revoked_at) {
      await db.prepare("UPDATE room_invite_links SET revoked_at=? WHERE id=?").bind(Date.now(), link.id).run();
      await audit(db, link.room_id, me, "invite_revoked", null, link.label);
    }
    return json({ ok: true });
  }

  // ---------- Join by invite code ----------
  if (path === "/api/v1/room-center/join" && method === "POST") {
    if (!await limited(db, me, "join", 20)) return fail("rate", 429);
    const input = await read();
    const resolved = await resolveInvite(db, input.code);
    if (resolved.status === "expired") return fail("expired", 410);
    if (resolved.status !== "ok") return fail("missing", 404);
    const { room, link } = resolved;
    const profile = await ensureProfile(db, room);
    const meta = await db.prepare("SELECT archived FROM coach_room_meta WHERE room_id=?").bind(room.id).first();
    if (meta?.archived === 1) return fail("archived", 403);
    if (room.admission_paused === 1) return fail("join_closed", 403);
    if (room.owner_id === me) return json({ ok: true, owner: true, roomId: room.id, status: "owner" });
    if (await blockedRow(db, room.id, me)) return fail("role", 403);
    const existing = await db.prepare("SELECT 1 FROM room_members WHERE room_id=? AND user_id=?").bind(room.id, me).first();
    if (existing) return json({ ok: true, alreadyMember: true, roomId: room.id, status: "member" });
    const mode = profile.access_mode;
    if (mode === "approval" || mode === "discoverable") {
      const pending = await db.prepare("SELECT id FROM room_join_requests WHERE room_id=? AND user_id=? AND status='pending'").bind(room.id, me).first();
      if (pending) return json({ ok: true, status: "pending", requestId: pending.id, roomId: room.id });
      const requestId = crypto.randomUUID();
      await db.prepare("INSERT INTO room_join_requests (id,room_id,user_id,status,source,invite_id,note,created_at) VALUES (?,?,?,'pending','invite',?,'',?)")
        .bind(requestId, room.id, me, link?.id ?? null, Date.now()).run();
      await notify(db, room.owner_id, me, "room_join_request", requestId);
      await audit(db, room.id, me, "join_requested", me, "invite");
      return json({ ok: true, status: "pending", requestId, roomId: room.id });
    }
    await db.batch([
      db.prepare("INSERT INTO room_members (room_id,user_id) VALUES (?,?) ON CONFLICT DO NOTHING").bind(room.id, me),
    ]);
    if (link) await db.prepare("UPDATE room_invite_links SET used_count=used_count+1 WHERE id=?").bind(link.id).run();
    await upsertMeta(db, room.id, me, "athlete", "active");
    await notify(db, room.owner_id, me, "room_member_joined", room.id);
    await audit(db, room.id, me, "member_joined", me, link ? "invite_link" : "legacy_invite");
    return json({ ok: true, status: "member", roomId: room.id });
  }

  // ---------- Rooms collection ----------
  if (path === "/api/v1/room-center/rooms" && method === "GET") {
    const { results } = await db.prepare(`SELECT r.id,r.owner_id,r.title,r.description,r.accent,r.admission_paused,
      (r.owner_id=?) owned,mm.role roomRole,mm.status memberStatus,p.slug,p.access_mode accessMode,
      m.direction,m.level,m.archived,(SELECT COUNT(*) FROM room_members WHERE room_id=r.id) membersCount
      FROM rooms r LEFT JOIN room_memberships_meta mm ON mm.room_id=r.id AND mm.user_id=?
      LEFT JOIN room_center_profiles p ON p.room_id=r.id LEFT JOIN coach_room_meta m ON m.room_id=r.id
      WHERE r.owner_id=? OR EXISTS (SELECT 1 FROM room_members WHERE room_id=r.id AND user_id=?)
      ORDER BY m.archived ASC,r.title`).bind(me, me, me, me).all();
    const rooms = [];
    for (const row of results) {
      if (!row.slug) {
        const room = await getRoom(db, row.id);
        const ensured = await ensureProfile(db, room);
        row.slug = ensured.slug;
        row.accessMode = ensured.access_mode;
      }
      rooms.push(row);
    }
    return json({ rooms });
  }
  if (path === "/api/v1/room-center/rooms" && method === "POST") {
    if (!isCoach) return fail("role", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const title = text(input.title), description = text(input.description);
    const direction = text(input.direction).slice(0, 80), level = text(input.level).slice(0, 40);
    const rules = text(input.rules).slice(0, 1000), welcome = text(input.welcomeMessage).slice(0, 600);
    const contacts = text(input.contacts).slice(0, 300);
    const accessMode = text(input.accessMode) || "private";
    const accent = input.accent === undefined ? "orange" : text(input.accent);
    const logoData = validPhoto(input.logoData), coverData = validPhoto(input.coverData);
    if (!title || title.length > 80 || description.length > 500 || !accessModes.includes(accessMode)
      || !["orange", "green", "blue"].includes(accent) || logoData === undefined || coverData === undefined) return fail("invalid", 400);
    const id = crypto.randomUUID();
    const invite = randomCode();
    let slug = text(input.slug).toLowerCase();
    if (slug) {
      if (!slugPattern.test(slug)) return fail("invalid", 400);
      const taken = await db.prepare("SELECT 1 FROM room_center_profiles WHERE slug=?").bind(slug).first();
      if (taken) return fail("slug_taken", 409);
    } else {
      slug = slugify(title, id);
      const taken = await db.prepare("SELECT 1 FROM room_center_profiles WHERE slug=?").bind(slug).first();
      if (taken) slug = slug + "-" + randomCode().slice(0, 4);
    }
    await db.batch([
      db.prepare("INSERT INTO rooms (id,owner_id,title,description,invite,accent) VALUES (?,?,?,?,?,?)").bind(id, me, title, description, invite, accent),
      db.prepare("INSERT INTO coach_room_meta (room_id,archived,direction,level,updated_at) VALUES (?,0,?,?,?)").bind(id, direction, level, Date.now()),
      db.prepare("INSERT INTO room_center_profiles (room_id,slug,access_mode,rules,welcome_message,contacts,logo_data,cover_data,updated_at) VALUES (?,?,?,?,?,?,?,?,?)")
        .bind(id, slug, accessMode, rules, welcome, contacts, logoData, coverData, Date.now()),
      db.prepare("INSERT INTO room_memberships_meta (room_id,user_id,role,status,joined_at,updated_at) VALUES (? ,?,'owner','active',?,?)").bind(id, me, Date.now(), Date.now()),
    ]);
    await audit(db, id, me, "room_created", null, title);
    const room = await getRoom(db, id);
    const profile = await ensureProfile(db, room);
    return json({ room: await roomJoined(db, id, profile, null, room), legacyInvite: invite }, 201);
  }
  if (!roomMatch) return null;
  const [, roomId, tail] = roomMatch;

  // ---------- Join request from discoverable presentation ----------
  if (tail === "request" && method === "POST") {
    const room = await getRoom(db, roomId);
    if (!room) return fail("missing", 404);
    const profile = await ensureProfile(db, room);
    if (profile.access_mode !== "discoverable") return fail("join_closed", 403);
    if (age.isMinor || age.ageUnknown) return fail("minor", 403);
    if (!await limited(db, me, "join", 20)) return fail("rate", 429);
    if (room.owner_id === me) return json({ ok: true, owner: true, status: "owner" });
    if (await blockedRow(db, roomId, me)) return fail("role", 403);
    const meta = await db.prepare("SELECT archived FROM coach_room_meta WHERE room_id=?").bind(roomId).first();
    if (meta?.archived === 1 || room.admission_paused === 1) return fail("join_closed", 403);
    const existing = await db.prepare("SELECT 1 FROM room_members WHERE room_id=? AND user_id=?").bind(roomId, me).first();
    if (existing) return json({ ok: true, alreadyMember: true, status: "member" });
    const pending = await db.prepare("SELECT id FROM room_join_requests WHERE room_id=? AND user_id=? AND status='pending'").bind(roomId, me).first();
    if (pending) return json({ ok: true, status: "pending", requestId: pending.id });
    const input = await read();
    const requestId = crypto.randomUUID();
    await db.prepare("INSERT INTO room_join_requests (id,room_id,user_id,status,source,invite_id,note,created_at) VALUES (?,?,?,'pending','discoverable',NULL,?,?)")
      .bind(requestId, roomId, me, text(input.note).slice(0, 300), Date.now()).run();
    await notify(db, room.owner_id, me, "room_join_request", requestId);
    await audit(db, roomId, me, "join_requested", me, "discoverable");
    return json({ ok: true, status: "pending", requestId });
  }

  // ---------- Leave ----------
  if (tail === "leave" && method === "POST") {
    const access = await loadAccess(roomId);
    if (!access) return fail("missing", 404);
    if (access.role === "owner") return fail("owner", 409);
    if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
    await db.prepare("DELETE FROM room_members WHERE room_id=? AND user_id=?").bind(roomId, me).run();
    await db.prepare("UPDATE room_memberships_meta SET status='left',updated_at=? WHERE room_id=? AND user_id=?").bind(Date.now(), roomId, me).run();
    await audit(db, roomId, me, "member_left", me, "");
    await notify(db, access.room.owner_id, me, "room_member_left", roomId);
    return json({ ok: true });
  }

  const access = await loadAccess(roomId);
  if (!access) return fail("missing", 404);
  const { room, profile } = access;
  const view = await roomJoined(db, roomId, profile, null, room);
  const archived = view.archived;

  // ---------- Room detail / settings / archive ----------
  if (!tail && method === "GET") {
    const [members, materials, upcoming, completed] = await db.batch([
      db.prepare("SELECT COUNT(*) n FROM room_members WHERE room_id=?").bind(roomId),
      db.prepare("SELECT COUNT(*) n FROM room_materials WHERE room_id=? AND archived_at IS NULL").bind(roomId),
      db.prepare("SELECT COUNT(*) n FROM room_sessions WHERE room_id=? AND starts_at>? AND cancelled_at IS NULL").bind(roomId, Date.now()),
      db.prepare("SELECT COUNT(*) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id WHERE a.room_id=? AND r.status IN ('done','partial')").bind(roomId),
    ]);
    return json({
      room: { ...view, logoData: profile.logo_data ?? null, coverData: profile.cover_data ?? null, myRole: access.role, membersCount: members.results[0]?.n ?? 0 },
      counts: {
        members: members.results[0]?.n ?? 0, materials: materials.results[0]?.n ?? 0,
        upcomingSessions: upcoming.results[0]?.n ?? 0, completedAssignments: completed.results[0]?.n ?? 0,
      },
      ...(access.role === "owner" ? { legacyInvite: room.invite } : {}),
    });
  }
  if (!tail && method === "PUT") {
    if (access.role !== "owner") return fail("role", 403);
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const input = await read();
    const has = (k) => Object.prototype.hasOwnProperty.call(input, k);
    const updates = [];
    if (has("title")) { const v = text(input.title); if (!v || v.length > 80) return fail("invalid", 400); updates.push(["title", v]); }
    if (has("description")) { const v = text(input.description); if (v.length > 500) return fail("invalid", 400); updates.push(["description", v]); }
    if (has("accent")) { const v = text(input.accent); if (!["orange", "green", "blue"].includes(v)) return fail("invalid", 400); updates.push(["accent", v]); }
    for (const [key, column] of updates) await db.prepare(`UPDATE rooms SET ${column}=? WHERE id=?`).bind(key === "title" ? text(input.title) : key === "description" ? text(input.description) : text(input.accent), roomId).run();
    if (has("admissionPaused")) await db.prepare("UPDATE rooms SET admission_paused=? WHERE id=?").bind(input.admissionPaused === true ? 1 : 0, roomId).run();
    if (has("direction") || has("level")) {
      const direction = has("direction") ? text(input.direction).slice(0, 80) : view.direction;
      const level = has("level") ? text(input.level).slice(0, 40) : view.level;
      await db.prepare("UPDATE coach_room_meta SET direction=?,level=?,updated_at=? WHERE room_id=?").bind(direction, level, Date.now(), roomId).run();
    }
    const pSets = [], pBinds = [];
    if (has("accessMode")) { const v = text(input.accessMode); if (!accessModes.includes(v)) return fail("invalid", 400); pSets.push("access_mode=?"); pBinds.push(v); }
    if (has("rules")) { pSets.push("rules=?"); pBinds.push(text(input.rules).slice(0, 1000)); }
    if (has("welcomeMessage")) { pSets.push("welcome_message=?"); pBinds.push(text(input.welcomeMessage).slice(0, 600)); }
    if (has("contacts")) { pSets.push("contacts=?"); pBinds.push(text(input.contacts).slice(0, 300)); }
    if (has("logoData")) { const v = validPhoto(input.logoData); if (v === undefined) return fail("invalid", 400); pSets.push("logo_data=?"); pBinds.push(v); }
    if (has("coverData")) { const v = validPhoto(input.coverData); if (v === undefined) return fail("invalid", 400); pSets.push("cover_data=?"); pBinds.push(v); }
    if (has("slug")) {
      const v = text(input.slug).toLowerCase();
      if (!slugPattern.test(v)) return fail("invalid", 400);
      const taken = await db.prepare("SELECT 1 FROM room_center_profiles WHERE slug=? AND room_id<>?").bind(v, roomId).first();
      if (taken) return fail("slug_taken", 409);
      pSets.push("slug=?"); pBinds.push(v);
    }
    if (pSets.length) {
      pSets.push("updated_at=?"); pBinds.push(Date.now(), roomId);
      await db.prepare(`UPDATE room_center_profiles SET ${pSets.join(",")} WHERE room_id=?`).bind(...pBinds).run();
    }
    await audit(db, roomId, me, "room_updated", null, updates.map(([, c]) => c).concat(pSets).join(",").slice(0, 300));
    const fresh = await getRoom(db, roomId);
    return json({ room: await roomJoined(db, roomId, await ensureProfile(db, fresh), null, fresh) });
  }
  if (tail === "archive" && method === "POST") {
    if (access.role !== "owner") return fail("role", 403);
    if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
    const input = await read();
    const archived = input.archived === true ? 1 : 0;
    await db.prepare("UPDATE coach_room_meta SET archived=?,updated_at=? WHERE room_id=?").bind(archived, Date.now(), roomId).run();
    await audit(db, roomId, me, archived ? "room_archived" : "room_restored", null, "");
    return json({ ok: true, archived: archived === 1 });
  }

  // ---------- Members ----------
  if (tail === "members" && method === "GET") {
    const manager = isManager(access.role);
    const { results } = await db.prepare(`SELECT u.id,u.name,u.role accountRole,mm.role roomRole,mm.joined_at joinedAt,c.status clientStatus
      FROM room_members m JOIN users u ON u.id=m.user_id
      LEFT JOIN room_memberships_meta mm ON mm.room_id=m.room_id AND mm.user_id=m.user_id
      LEFT JOIN coach_clients c ON c.coach_id=? AND c.athlete_id=m.user_id
      WHERE m.room_id=? ORDER BY u.name,u.id LIMIT 250`).bind(room.owner_id, roomId).all();
    const members = [];
    for (const row of results) {
      const base = { id: row.id, name: row.name, roomRole: row.roomRole ?? "athlete", joinedAt: row.joinedAt };
      if (!manager && row.id !== me) { members.push(base); continue; }
      const out = { ...base, accountRole: row.accountRole, clientStatus: row.clientStatus ?? null };
      if (manager || row.id === me) {
        const gatedFor = row.id === me || access.role === "owner" || access.role === "coach";
        const consent = gatedFor && row.id !== me ? await db.prepare("SELECT categories FROM coach_client_consents WHERE coach_id=? AND athlete_id=? AND revoked_at IS NULL").bind(room.owner_id, row.id).first().catch(() => null) : null;
        const cats = consent ? safeCats(consent.categories) : (row.id === me ? ["training", "body", "recovery"] : []);
        if (cats.includes("training")) {
          const stats = await db.prepare("SELECT COUNT(*) sessions,COALESCE(SUM(minutes),0) minutes FROM workouts WHERE user_id=? AND completed_on>=?").bind(row.id, daysAgoDate(30)).first();
          out.training30 = { sessions: stats?.sessions ?? 0, minutes: stats?.minutes ?? 0 };
        }
        if (cats.includes("body")) {
          const meas = await db.prepare("SELECT weight_g weightG,waist_mm waistMm,chest_mm chestMm,hips_mm hipsMm,day measuredAt FROM athlete_measurements WHERE user_id=? ORDER BY day DESC,created_at DESC LIMIT 1").bind(row.id).first();
          if (meas) out.bodyLatest = meas;
        }
      }
      members.push(out);
    }
    let blocked = [], history = [];
    if (manager) {
      blocked = (await db.prepare(`SELECT b.user_id userId,u.name,b.reason,b.created_at createdAt FROM room_blocks b JOIN users u ON u.id=b.user_id WHERE b.room_id=? ORDER BY b.created_at DESC LIMIT 100`).bind(roomId).all()).results;
      history = (await db.prepare(`SELECT mm.user_id userId,u.name,mm.role,mm.status,mm.updated_at updatedAt FROM room_memberships_meta mm JOIN users u ON u.id=mm.user_id
        WHERE mm.room_id=? AND mm.status<>'active' ORDER BY mm.updated_at DESC LIMIT 50`).bind(roomId).all()).results;
    }
    return json({ members, blocked, history, myRole: access.role });
  }
  const memberAction = tail?.match(/^members\/([0-9a-f-]{36})\/(role|block|unblock|remove)$/);
  if (memberAction && method === "POST") {
    const targetId = memberAction[1], actionName = memberAction[2];
    if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
    const anyManager = managerDenied(access);
    if (anyManager) return anyManager;
    if (targetId === room.owner_id) return fail("role", 403);
    const input = await read();
    const targetMeta = await db.prepare("SELECT role FROM room_memberships_meta WHERE room_id=? AND user_id=?").bind(roomId, targetId).first();
    const targetRole = targetMeta?.role ?? "athlete";
    if (actionName === "role") {
      if (access.role !== "owner") return fail("role", 403);
      const role = text(input.role);
      if (!["coach", "assistant", "athlete"].includes(role)) return fail("invalid", 400);
      const member = await db.prepare("SELECT 1 FROM room_members WHERE room_id=? AND user_id=?").bind(roomId, targetId).first();
      if (!member) return fail("missing", 404);
      if (targetId === me) return fail("invalid", 400);
      await upsertMeta(db, roomId, targetId, role, "active");
      await audit(db, roomId, me, "member_role_changed", targetId, role);
      await notify(db, targetId, me, "room_role_changed", roomId);
      return json({ ok: true, role });
    }
    if (targetId === me) return fail("invalid", 400);
    if (isManager(targetRole) && access.role !== "owner") return fail("role", 403);
    if (actionName === "block" || actionName === "remove") {
      await db.prepare("DELETE FROM room_members WHERE room_id=? AND user_id=?").bind(roomId, targetId).run();
      if (actionName === "block") {
        await db.prepare("INSERT INTO room_blocks (room_id,user_id,blocked_by,reason,created_at) VALUES (?,?,?,?,?) ON CONFLICT(room_id,user_id) DO UPDATE SET blocked_by=excluded.blocked_by,reason=excluded.reason,created_at=excluded.created_at")
          .bind(roomId, targetId, me, text(input.reason).slice(0, 300), Date.now()).run();
        await upsertMeta(db, roomId, targetId, "athlete", "blocked");
        await audit(db, roomId, me, "member_blocked", targetId, text(input.reason).slice(0, 300));
      } else {
        await upsertMeta(db, roomId, targetId, "athlete", "removed");
        await audit(db, roomId, me, "member_removed", targetId, "");
        await notify(db, targetId, me, "room_member_removed", roomId);
      }
      return json({ ok: true });
    }
    if (actionName === "unblock") {
      if (access.role !== "owner" && access.role !== "coach") return fail("role", 403);
      await db.prepare("DELETE FROM room_blocks WHERE room_id=? AND user_id=?").bind(roomId, targetId).run();
      await db.prepare("UPDATE room_memberships_meta SET status='removed',updated_at=? WHERE room_id=? AND user_id=?").bind(Date.now(), roomId, targetId).run();
      await audit(db, roomId, me, "member_unblocked", targetId, "");
      return json({ ok: true });
    }
  }

  // ---------- Join requests ----------
  if (tail === "requests" && method === "GET") {
    const denied = managerDenied(access); if (denied) return denied;
    const status = text(url.searchParams.get("status")) || "pending";
    if (!["pending", "approved", "rejected", "cancelled"].includes(status)) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT r.id,r.user_id userId,u.name,r.status,r.source,r.note,r.created_at createdAt,r.decided_at decidedAt
      FROM room_join_requests r JOIN users u ON u.id=r.user_id WHERE r.room_id=? AND r.status=? ORDER BY r.created_at DESC LIMIT 100`).bind(roomId, status).all();
    return json({ requests: results });
  }
  const requestDecide = tail?.match(/^requests\/([0-9a-f-]{36})\/decide$/);
  if (requestDecide && method === "POST") {
    const denied = managerDenied(access); if (denied) return denied;
    if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
    const req = await db.prepare("SELECT * FROM room_join_requests WHERE id=? AND room_id=?").bind(requestDecide[1], roomId).first();
    if (!req || req.status !== "pending") return fail("missing", 404);
    const input = await read();
    const accept = input.accept === true;
    if (!accept) {
      await db.prepare("UPDATE room_join_requests SET status='rejected',decided_at=?,decided_by=? WHERE id=?").bind(Date.now(), me, req.id).run();
      await audit(db, roomId, me, "join_request_rejected", req.user_id, req.source);
      return json({ ok: true, status: "rejected" });
    }
    if (await blockedRow(db, roomId, req.user_id)) return fail("role", 403);
    if (archived || room.admission_paused === 1) return fail("join_closed", 403);
    if (req.invite_id) {
      const link = await db.prepare("SELECT * FROM room_invite_links WHERE id=?").bind(req.invite_id).first();
      if (!link || link.revoked_at || (link.expires_at && link.expires_at <= Date.now()) || (link.max_uses !== null && link.used_count >= link.max_uses)) {
        await db.prepare("UPDATE room_join_requests SET status='cancelled',decided_at=?,decided_by=? WHERE id=?").bind(Date.now(), me, req.id).run();
        return fail("expired", 410);
      }
      await db.prepare("UPDATE room_invite_links SET used_count=used_count+1 WHERE id=?").bind(link.id).run();
    }
    await db.batch([
      db.prepare("INSERT INTO room_members (room_id,user_id) VALUES (?,?) ON CONFLICT DO NOTHING").bind(roomId, req.user_id),
      db.prepare("UPDATE room_join_requests SET status='approved',decided_at=?,decided_by=? WHERE id=?").bind(Date.now(), me, req.id),
    ]);
    await upsertMeta(db, roomId, req.user_id, "athlete", "active");
    await notify(db, req.user_id, me, "room_request_approved", req.id);
    await audit(db, roomId, me, "join_request_approved", req.user_id, req.source);
    return json({ ok: true, status: "approved" });
  }

  // ---------- Invite links ----------
  if (tail === "invites" && method === "GET") {
    if (!(access.role === "owner" || access.role === "coach")) return fail("role", 403);
    const { results } = await db.prepare("SELECT id,label,expires_at expiresAt,max_uses maxUses,used_count usedCount,revoked_at revokedAt,created_at createdAt FROM room_invite_links WHERE room_id=? ORDER BY created_at DESC LIMIT 50").bind(roomId).all();
    return json({ invites: results, legacyInvite: access.role === "owner" ? room.invite : null });
  }
  if (tail === "invites" && method === "POST") {
    if (!(access.role === "owner" || access.role === "coach")) return fail("role", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const label = text(input.label).slice(0, 80);
    let expiresAt = null;
    if (input.expiresInDays !== undefined && input.expiresInDays !== null) {
      if (!whole(input.expiresInDays, 0, 365)) return fail("invalid", 400);
      expiresAt = Date.now() + input.expiresInDays * 864e5;
    }
    let maxUses = null;
    if (input.oneTime === true) maxUses = 1;
    else if (input.maxUses !== undefined && input.maxUses !== null) {
      if (!whole(input.maxUses, 1, 10000)) return fail("invalid", 400);
      maxUses = input.maxUses;
    }
    const code = randomCode();
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO room_invite_links (id,room_id,code_hash,label,expires_at,max_uses,used_count,revoked_at,created_by,created_at) VALUES (?,?,?,?,?,?,0,NULL,?,?)")
      .bind(id, roomId, await sha256Hex(code), label, expiresAt, maxUses, me, Date.now()).run();
    await audit(db, roomId, me, "invite_created", null, label);
    return json({ invite: { id, label, expiresAt, maxUses, usedCount: 0, revokedAt: null }, code }, 201);
  }

  // ---------- Room feed ----------
  if (tail === "feed" && method === "GET") {
    const { results } = await db.prepare(`SELECT p.id,p.author_id authorId,u.name author,p.body,p.created_at createdAt,p.pinned,
      img.data photoData,(SELECT COUNT(*) FROM post_reactions WHERE post_id=p.id) reactions,
      EXISTS (SELECT 1 FROM post_reactions WHERE post_id=p.id AND user_id=?) reacted,
      (SELECT COUNT(*) FROM community_comments WHERE post_id=p.id AND hidden_at IS NULL) comments
      FROM community_posts p JOIN users u ON u.id=p.author_id LEFT JOIN post_images img ON img.post_id=p.id
      WHERE p.room_id=? AND p.hidden_at IS NULL ORDER BY p.pinned DESC,p.created_at DESC,p.id DESC LIMIT 50`).bind(me, roomId).all();
    return json({ posts: results });
  }
  if (tail === "feed" && method === "POST") {
    if (archived) return fail("archived", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const body = text(input.body), photoData = validPhoto(input.photoData);
    if (!body || body.length > 600 || photoData === undefined) return fail("invalid", 400);
    const announce = input.announce === true;
    if (announce && !isManager(access.role)) return fail("role", 403);
    const postId = crypto.randomUUID();
    await db.batch([
      db.prepare("INSERT INTO community_posts (id,author_id,room_id,body,created_at,pinned) VALUES (?,?,?,?,?,?)").bind(postId, me, roomId, body, Date.now(), announce ? 1 : 0),
      ...(photoData ? [db.prepare("INSERT INTO post_images (post_id,data,created_at) VALUES (?,?,?)").bind(postId, photoData, Date.now())] : []),
    ]);
    if (announce) {
      await audit(db, roomId, me, "announcement_created", null, body.slice(0, 300));
      await notifyMembers(db, roomId, me, "room_announcement", postId);
    }
    return json({ postId }, 201);
  }
  const feedPost = tail?.match(/^feed\/([0-9a-f-]{36})$/);
  if (feedPost && (method === "PUT" || method === "DELETE")) {
    const postId = feedPost[1];
    const post = await db.prepare("SELECT author_id FROM community_posts WHERE id=? AND room_id=?").bind(postId, roomId).first();
    if (!post) return fail("missing", 404);
    if (method === "PUT") {
      if (post.author_id !== me) return fail("role", 403);
      if (archived) return fail("archived", 403);
      const body = text((await read()).body);
      if (!body || body.length > 600) return fail("invalid", 400);
      await db.prepare("UPDATE community_posts SET body=? WHERE id=?").bind(body, postId).run();
      return json({ ok: true });
    }
    if (!await limited(db, me, "transitions", 30)) return fail("rate", 429);
    if (post.author_id === me) {
      await db.prepare("DELETE FROM community_posts WHERE id=?").bind(postId).run();
      return json({ ok: true });
    }
    if (!isManager(access.role)) return fail("role", 403);
    await db.prepare("UPDATE community_posts SET hidden_at=? WHERE id=?").bind(Date.now(), postId).run();
    await audit(db, roomId, me, "post_hidden", post.author_id, postId);
    return json({ ok: true });
  }
  const feedPin = tail?.match(/^feed\/([0-9a-f-]{36})\/pin$/);
  if (feedPin && method === "POST") {
    if (!isManager(access.role)) return fail("role", 403);
       const input = await read();
    const pinned = input.pinned === true ? 1 : 0;
    const changed = await db.prepare("UPDATE community_posts SET pinned=? WHERE id=? AND room_id=? AND hidden_at IS NULL").bind(pinned, feedPin[1], roomId).run();
    if (!changed.meta.changes) return fail("missing", 404);
    await audit(db, roomId, me, pinned ? "post_pinned" : "post_unpinned", null, feedPin[1]);
    return json({ ok: true, pinned: pinned === 1 });
  }
  const commentHide = tail?.match(/^feed\/([0-9a-f-]{36})\/comments\/([0-9a-f-]{36})$/);
  if (commentHide && method === "DELETE") {
    const comment = await db.prepare("SELECT author_id FROM community_comments WHERE id=? AND post_id=?").bind(commentHide[2], commentHide[1]).first();
    if (!comment) return fail("missing", 404);
    if (comment.author_id !== me && !isManager(access.role)) return fail("role", 403);
    await db.prepare("UPDATE community_comments SET hidden_at=? WHERE id=?").bind(Date.now(), commentHide[2]).run();
    if (comment.author_id !== me) await audit(db, roomId, me, "comment_hidden", comment.author_id, commentHide[2]);
    return json({ ok: true });
  }

  // ---------- Materials ----------
  if (tail === "materials" && method === "GET") {
    const category = text(url.searchParams.get("category")).slice(0, 60);
    const q = text(url.searchParams.get("q")).slice(0, 80);
    const showArchived = text(url.searchParams.get("archived")) === "1" && isManager(access.role);
    const { results } = await db.prepare(`SELECT m.id,m.author_id authorId,u.name authorName,m.kind,m.title,m.body,m.category,m.url,
      m.exercise_id exerciseId,m.program_id programId,m.photo_data photoData,m.pinned,m.archived_at archivedAt,m.created_at createdAt,m.updated_at updatedAt
      FROM room_materials m JOIN users u ON u.id=m.author_id WHERE m.room_id=?
      AND (?=1 OR m.archived_at IS NULL)
      AND (?='' OR m.category=?) AND (?='' OR instr(lower(m.title),lower(?))>0 OR instr(lower(m.body),lower(?))>0)
      ORDER BY m.pinned DESC,m.created_at DESC LIMIT 100`).bind(roomId, showArchived ? 1 : 0, category, category, q, q, q).all();
    return json({ materials: results });
  }
  if (tail === "materials" && method === "POST") {
    if (!isManager(access.role)) return fail("role", 403);
    if (archived) return fail("archived", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const parsed = await parseMaterial(db, input, room);
    if (!parsed) return fail("invalid", 400);
    const id = crypto.randomUUID();
    const now = Date.now();
    await db.prepare("INSERT INTO room_materials (id,room_id,author_id,kind,title,body,category,url,exercise_id,program_id,photo_data,pinned,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, roomId, me, parsed.kind, parsed.title, parsed.body, parsed.category, parsed.url, parsed.exerciseId, parsed.programId, parsed.photoData, parsed.pinned, now, now).run();
    await audit(db, roomId, me, "material_created", null, parsed.title);
    await notifyMembers(db, roomId, me, "room_material", id);
    return json({ materialId: id }, 201);
  }
  const materialMatch = tail?.match(/^materials\/([0-9a-f-]{36})$/);
  if (materialMatch && method === "PUT") {
    const mat = await db.prepare("SELECT * FROM room_materials WHERE id=? AND room_id=?").bind(materialMatch[1], roomId).first();
    if (!mat) return fail("missing", 404);
    if (mat.author_id !== me && !isManager(access.role)) return fail("role", 403);
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const input = await read();
    const parsed = await parseMaterial(db, { kind: mat.kind, title: mat.title, body: mat.body, category: mat.category, url: mat.url, exerciseId: mat.exercise_id, programId: mat.program_id, photoData: mat.photo_data, pinned: mat.pinned === 1, ...input }, room);
    if (!parsed) return fail("invalid", 400);
    await db.prepare("UPDATE room_materials SET kind=?,title=?,body=?,category=?,url=?,exercise_id=?,program_id=?,photo_data=?,pinned=?,updated_at=? WHERE id=?")
      .bind(parsed.kind, parsed.title, parsed.body, parsed.category, parsed.url, parsed.exerciseId, parsed.programId, parsed.photoData, parsed.pinned, Date.now(), mat.id).run();
    await audit(db, roomId, me, "material_updated", mat.author_id, parsed.title);
    return json({ ok: true });
  }
  const materialArchive = tail?.match(/^materials\/([0-9a-f-]{36})\/archive$/);
  if (materialArchive && method === "POST") {
    const mat = await db.prepare("SELECT * FROM room_materials WHERE id=? AND room_id=?").bind(materialArchive[1], roomId).first();
    if (!mat) return fail("missing", 404);
    if (mat.author_id !== me && !isManager(access.role)) return fail("role", 403);
    const input = await read();
    await db.prepare("UPDATE room_materials SET archived_at=?,updated_at=? WHERE id=?").bind(input.archived === false ? null : Date.now(), Date.now(), mat.id).run();
    await audit(db, roomId, me, input.archived === false ? "material_restored" : "material_archived", mat.author_id, mat.title);
    return json({ ok: true });
  }

  // ---------- Video room (YouTube Unlisted metadata only) ----------
  // Access originates from loadAccess above: the room owner and current
  // room_members only. Removed/blocked athletes lose their room_members row,
  // so video access is revoked immediately; non-members receive 404 and
  // never learn video ids, titles or descriptions of another team.
  const canPublishVideo = () => access.role === "owner" || access.role === "coach";
  if (tail === "videos" && method === "GET") {
    const category = text(url.searchParams.get("category")).slice(0, 60);
    const q = text(url.searchParams.get("q")).slice(0, 80);
    const { results } = await db.prepare(`SELECT v.id,v.coach_id coachId,u.name coachName,v.youtube_id youtubeId,v.title,v.description,v.category,
      v.duration_sec durationSec,v.pinned,v.created_at createdAt,v.updated_at updatedAt
      FROM room_videos v JOIN users u ON u.id=v.coach_id WHERE v.room_id=?
      AND (?='' OR v.category=?) AND (?='' OR instr(lower(v.title),lower(?))>0 OR instr(lower(v.description),lower(?))>0)
      ORDER BY v.pinned DESC,v.created_at DESC LIMIT 100`).bind(roomId, category, category, q, q, q).all();
    return json({ videos: results });
  }
  if (tail === "videos" && method === "POST") {
    if (!canPublishVideo()) return fail("role", 403);
    if (archived) return fail("archived", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const parsed = parseRoomVideo(await read(), {});
    if (!parsed) return fail("invalid", 400);
    const id = crypto.randomUUID(), now = Date.now();
    await db.prepare("INSERT INTO room_videos (id,room_id,coach_id,youtube_id,title,description,category,duration_sec,pinned,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(id, roomId, me, parsed.youtubeId, parsed.title, parsed.description, parsed.category, parsed.durationSec, parsed.pinned, now, now).run();
    await audit(db, roomId, me, "video_created", null, parsed.title);
    await notifyMembers(db, roomId, me, "room_video", id);
    return json({ videoId: id, youtubeId: parsed.youtubeId }, 201);
  }
  const videoMatch = tail?.match(/^videos\/([0-9a-f-]{36})$/);
  if (videoMatch && method === "PUT") {
    if (!canPublishVideo()) return fail("role", 403);
    if (!await limited(db, me, "write", 60)) return fail("rate", 429);
    const vid = await db.prepare("SELECT * FROM room_videos WHERE id=? AND room_id=?").bind(videoMatch[1], roomId).first();
    if (!vid) return fail("missing", 404);
    const input = await read();
    const parsed = parseRoomVideo(input, { youtubeId: vid.youtube_id, title: vid.title, description: vid.description, category: vid.category, durationSec: vid.duration_sec, pinned: vid.pinned === 1 });
    if (!parsed) return fail("invalid", 400);
    await db.prepare("UPDATE room_videos SET youtube_id=?,title=?,description=?,category=?,duration_sec=?,pinned=?,updated_at=? WHERE id=?")
      .bind(parsed.youtubeId, parsed.title, parsed.description, parsed.category, parsed.durationSec, parsed.pinned, Date.now(), vid.id).run();
    await audit(db, roomId, me, "video_updated", vid.coach_id, parsed.title);
    return json({ ok: true });
  }
  if (videoMatch && method === "DELETE") {
    if (!canPublishVideo()) return fail("role", 403);
    const vid = await db.prepare("SELECT * FROM room_videos WHERE id=? AND room_id=?").bind(videoMatch[1], roomId).first();
    if (!vid) return fail("missing", 404);
    await db.prepare("DELETE FROM room_videos WHERE id=?").bind(vid.id).run();
    await audit(db, roomId, me, "video_deleted", vid.coach_id, vid.title);
    return json({ ok: true });
  }

  // ---------- Sessions (notifying wrappers over legacy schedule) ----------
  if (tail === "sessions" && method === "POST") {
    if (!isManager(access.role)) return fail("role", 403);
    if (archived) return fail("archived", 403);
    if (!await limited(db, me, "create", 30)) return fail("rate", 429);
    const input = await read();
    const title = text(input.title), now = Date.now();
    if (!title || title.length > 120 || !whole(input.startsAt, now, now + 365 * 864e5) || !whole(input.durationMinutes, 10, 240)) return fail("invalid", 400);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO room_sessions (id,room_id,title,starts_at,duration_minutes) VALUES (?,?,?,?,?)").bind(id, roomId, title, input.startsAt, input.durationMinutes).run();
    await audit(db, roomId, me, "session_created", null, title);
    await notifyMembers(db, roomId, me, "room_schedule", id);
    return json({ sessionId: id }, 201);
  }
  const sessionCancel = tail?.match(/^sessions\/([0-9a-f-]{36})\/cancel$/);
  if (sessionCancel && method === "POST") {
    if (!isManager(access.role)) return fail("role", 403);
    const changed = await db.prepare("UPDATE room_sessions SET cancelled_at=? WHERE id=? AND room_id=? AND starts_at>? AND cancelled_at IS NULL")
      .bind(Date.now(), sessionCancel[1], roomId, Date.now()).run();
    if (!changed.meta.changes) return fail("missing", 404);
    await audit(db, roomId, me, "session_cancelled", null, sessionCancel[1]);
    await notifyMembers(db, roomId, me, "room_schedule_cancelled", sessionCancel[1]);
    return json({ ok: true });
  }

  // ---------- Calendar aggregate ----------
  if (tail === "calendar" && method === "GET") {
    const from = text(url.searchParams.get("from")) || todayStr();
    const to = text(url.searchParams.get("to")) || todayStr();
    if (!dayOk(from) || !dayOk(to) || dayTs(to) < dayTs(from)) return fail("invalid", 400);
    const start = dayTs(from), end = dayTs(to) + 864e5;
    const manager = isManager(access.role);
    const [sessions, events, assignments, arena, eco] = await db.batch([
      db.prepare(`SELECT id,'session' kind,title,starts_at startsAt,starts_at+duration_minutes*60000 endsAt,cancelled_at cancelledAt
        FROM room_sessions WHERE room_id=? AND starts_at>=? AND starts_at<? AND (cancelled_at IS NULL OR ?=1) ORDER BY starts_at LIMIT 100`).bind(roomId, start, end, manager ? 1 : 0),
      db.prepare(`SELECT id,kind,title,starts_at startsAt,ends_at endsAt,athlete_id athleteId FROM coach_calendar_events
        WHERE cancelled_at IS NULL AND starts_at>=? AND starts_at<? AND (room_id=? OR athlete_id=?) ORDER BY starts_at LIMIT 100`).bind(start, end, roomId, me),
      db.prepare(`SELECT id,title,scheduled_on scheduledOn,status FROM coach_assignments
        WHERE room_id=? AND scheduled_on>=? AND scheduled_on<=? AND (?=1 OR athlete_id IS NULL OR athlete_id=?) ORDER BY scheduled_on LIMIT 100`).bind(roomId, from, to, manager ? 1 : 0, me),
      db.prepare(`SELECT id,title,starts_on startsOn,ends_on endsOn,status FROM arena_events
        WHERE room_id=? AND starts_on<=? AND ends_on>=? AND (?=1 OR status<>'draft') ORDER BY starts_on LIMIT 50`).bind(roomId, to, from, manager ? 1 : 0),
      db.prepare(`SELECT id,title,event_day eventDay,status FROM eco_events
        WHERE room_id=? AND event_day>=? AND event_day<=? AND (?=1 OR status<>'draft') ORDER BY event_day LIMIT 50`).bind(roomId, from, to, manager ? 1 : 0),
    ]);
    return json({ items: { sessions: sessions.results, events: events.results, assignments: assignments.results, arena: arena.results, eco: eco.results } });
  }

  // ---------- Achievements (factual aggregates only) ----------
  if (tail === "achievements" && method === "GET") {
    const [completed, athletes, arenaFinished, verified, ecoRecords, ownCompleted, arenaMine, ecoMine] = await db.batch([
      db.prepare("SELECT COUNT(*) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id WHERE a.room_id=? AND r.status IN ('done','partial')").bind(roomId),
      db.prepare("SELECT COUNT(DISTINCT r.athlete_id) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id WHERE a.room_id=? AND r.status IN ('done','partial')").bind(roomId),
      db.prepare("SELECT COUNT(*) n FROM arena_events WHERE room_id=? AND status='finished'").bind(roomId),
      db.prepare("SELECT COUNT(*) n FROM arena_results r JOIN arena_events e ON e.id=r.event_id WHERE e.room_id=? AND r.state='verified'").bind(roomId),
      db.prepare("SELECT COUNT(*) n FROM eco_records WHERE user_id=?").bind(me),
      db.prepare("SELECT COUNT(*) n FROM coach_assignment_results r JOIN coach_assignments a ON a.id=r.assignment_id WHERE a.room_id=? AND r.athlete_id=? AND r.status IN ('done','partial')").bind(roomId, me),
      db.prepare("SELECT kind,event_id eventId,created_at createdAt FROM arena_achievements WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(me),
      db.prepare("SELECT kind,ref_id refId,created_at createdAt FROM eco_achievements WHERE user_id=? ORDER BY created_at DESC LIMIT 20").bind(me),
    ]);
    return json({
      totals: {
        completedAssignments: completed.results[0]?.n ?? 0, activeAthletes: athletes.results[0]?.n ?? 0,
        finishedArenaEvents: arenaFinished.results[0]?.n ?? 0, verifiedArenaResults: verified.results[0]?.n ?? 0,
      },
      mine: { completedAssignments: ownCompleted.results[0]?.n ?? 0, ecoRecords: ecoRecords.results[0]?.n ?? 0, arena: arenaMine.results, eco: ecoMine.results },
    });
  }

  // ---------- Audit (owner only) ----------
  if (tail === "audit" && method === "GET") {
    if (access.role !== "owner") return fail("role", 403);
    const { results } = await db.prepare(`SELECT a.id,a.action,a.details,a.created_at createdAt,au.name actorName,tu.name targetName
      FROM room_audit_log a LEFT JOIN users au ON au.id=a.actor_id LEFT JOIN users tu ON tu.id=a.target_user_id
      WHERE a.room_id=? ORDER BY a.created_at DESC,a.id DESC LIMIT 100`).bind(roomId).all();
    return json({ audit: results });
  }

  return fail("missing", 404);
}

function safeCats(raw) {
  try { const v = JSON.parse(raw ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
function daysAgoDate(n) {
  const d = new Date(); d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
async function parseMaterial(db, input, room) {
  const kind = text(input.kind);
  if (!materialKinds.includes(kind)) return null;
  const title = text(input.title);
  if (!title || title.length > 120) return null;
  const body = text(input.body).slice(0, 4000);
  const url = text(input.url).slice(0, 500);
  if (kind === "link" && !/^https?:\/\//i.test(url)) return null;
  const exerciseId = text(input.exerciseId);
  if (exerciseId && !exercisePattern.test(exerciseId)) return null;
  const photoData = validPhoto(input.photoData);
  if (photoData === undefined) return null;
  let programId = null;
  if (input.programId) {
    if (!isUuid(input.programId)) return null;
    programId = input.programId;
    const program = await db.prepare("SELECT id FROM coach_programs WHERE id=? AND owner_id=?").bind(programId, room.owner_id).first();
    if (!program) return null;
  }
  if (kind === "program" && !programId) return null;
  return { kind, title, body, category: text(input.category).slice(0, 60), url, exerciseId, programId, photoData, pinned: input.pinned === true ? 1 : 0 };
}
