// ADMIN CENTER FINAL 1.0.0 sidecar. Mounted at /api/v1/admin/cabinet/*
// before the legacy owner console (admin() in worker.mjs), which keeps
// serving TOTP unlock and the old owner endpoints for compatibility.
// FINAL STABILIZATION: authorization is owner (implicit all permissions) or a
// delegated grant in admin_grants carrying an explicit JSON permission list
// (default: none). Grant roles remain as labels/presets only. Cabinet unlock
// requires the account password plus a TOTP code when the administrator has
// one (owner: IRON_ADMIN_TOTP_SECRET; delegated admins: own enrolled secret,
// encrypted at rest). Cabinet sessions live in admin_cabinet_sessions and
// never satisfy the legacy TOTP-backed admin() endpoints. Every critical
// action is audited in admin_audit.
// Child data: JUNIOR administration exposes aggregates and consent metadata
// only — never bulk child profiles, never age edits, never revoked-consent
// restoration.
import { accountAge } from "./age.mjs";
import { exerciseCatalog } from "./junior.mjs";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const grantRoles = ["admin", "moderator", "support", "junior_operator", "observer"];
const modules10 = ["athlete", "ai", "zero", "will", "social", "arena", "eco", "coach", "room", "junior"];
const caseSources = ["post", "comment", "profile", "message", "room", "arena", "eco", "privacy", "junior"];
const caseStatuses = ["new", "in_progress", "needs_info", "upheld", "rejected", "closed", "appealed"];

const PERMISSION_KEYS = [
  "dashboard.view", "users.view", "users.edit", "coaches.view", "rooms.view", "rooms.edit",
  "junior.view", "junior.edit", "moderation.view", "moderation.edit", "support.view", "support.edit",
  "arena.view", "arena.edit", "eco.view", "eco.edit", "ai.view", "ai.edit", "modules.view", "modules.edit",
  "catalogs.view", "analytics.view", "infra.view", "mail.view", "mail.edit", "security.view",
  "audit.view", "backups.view", "backups.edit", "settings.view", "settings.edit", "grants.view", "grants.edit",
];
const permissionPresets = {
  admin: PERMISSION_KEYS.filter((k) => !k.startsWith("grants.")),
  moderator: ["dashboard.view", "users.view", "moderation.view", "moderation.edit", "support.view", "audit.view"],
  support: ["dashboard.view", "users.view", "support.view", "support.edit"],
  junior_operator: ["dashboard.view", "junior.view", "junior.edit"],
  observer: ["dashboard.view", "analytics.view", "infra.view", "audit.view", "security.view", "catalogs.view", "modules.view"],
};
const validPermissions = (list) => [...new Set((Array.isArray(list) ? list : []).filter((k) => PERMISSION_KEYS.includes(k)))];
const parsePermissions = (raw) => { try { return validPermissions(JSON.parse(raw ?? "[]")); } catch { return []; } };

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow", ...headers } });
}
const fail = (code, status) => json({ error: code }, status);
const text = (v) => typeof v === "string" ? v.trim() : "";
const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

async function passwordHash(password, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function resolveAdmin(db, account, adminUserId) {
  if (!account) return null;
  if (adminUserId && account.id === adminUserId.trim()) return { role: "owner", userId: account.id, isOwner: true, permissions: new Set(PERMISSION_KEYS) };
  const g = await db.prepare("SELECT role,permissions FROM admin_grants WHERE user_id=? AND revoked_at IS NULL AND suspended_at IS NULL").bind(account.id).first().catch(() => null);
  return g ? { role: g.role, userId: account.id, isOwner: false, permissions: new Set(parsePermissions(g.permissions)) } : null;
}

export async function hasAdminGrant(db, userId, roles) {
  const row = await db.prepare("SELECT role,permissions FROM admin_grants WHERE user_id=? AND revoked_at IS NULL AND suspended_at IS NULL").bind(userId).first().catch(() => null);
  return !!row && (roles.includes(row.role) || parsePermissions(row.permissions).some((p) => roles.includes(p)));
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Decode(input) {
  const clean = String(input).toUpperCase().replace(/=+$/, "").replace(/\s/g, "");
  let bits = 0, value = 0; const out = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) return null;
    value = (value << 5) | idx; bits += 5;
    if (bits >= 8) { out.push((value >> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
function base32Encode(bytes) {
  let bits = 0, value = 0, out = "";
  for (const b of bytes) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
async function totpVerify(secret, code, now) {
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return null;
  const keyBytes = base32Decode(secret);
  if (!keyBytes) return null;
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const step = Math.floor(now / 30000);
  for (const candidate of [step, step - 1, step + 1]) {
    const buf = new ArrayBuffer(8);
    new DataView(buf).setUint32(4, candidate >>> 0);
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, buf));
    const offset = mac[19] & 15;
    const binary = ((mac[offset] & 127) << 24) | ((mac[offset + 1] & 255) << 16) | ((mac[offset + 2] & 255) << 8) | (mac[offset + 3] & 255);
    const digits = String(binary % 1000000).padStart(6, "0");
    let mismatch = 0;
    for (let i = 0; i < 6; i++) mismatch |= digits.charCodeAt(i) ^ code.charCodeAt(i);
    if (!mismatch) return candidate;
  }
  return null;
}
async function totpConsume(db, userId, step) {
  const consumed = await db.prepare("INSERT INTO admin_totp_steps VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET last_step=excluded.last_step WHERE last_step<excluded.last_step").bind(userId, step).run().catch(() => null);
  return !!consumed?.meta?.changes;
}
async function encryptionKey(context) {
  const raw = context.totpEncryptionKey;
  if (!raw) return null;
  try {
    const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
    const derived = await crypto.subtle.digest("SHA-256", bytes);
    return crypto.subtle.importKey("raw", derived, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  } catch { return null; }
}
async function encryptTotp(context, secret) {
  const key = await encryptionKey(context);
  if (!key) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(secret)));
  const all = new Uint8Array(iv.length + ct.length);
  all.set(iv); all.set(ct, iv.length);
  return btoa(String.fromCharCode(...all));
}
async function decryptTotp(context, stored) {
  const key = await encryptionKey(context);
  if (!key || !stored) return null;
  try {
    const all = Uint8Array.from(atob(stored), (c) => c.charCodeAt(0));
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, key, all.slice(12));
    return new TextDecoder().decode(pt);
  } catch { return null; }
}
async function adminTotpSecret(context, admin) {
  if (admin.isOwner) return context.totpSecret || null;
  const row = await context.db.prepare("SELECT secret_enc,confirmed_at FROM admin_totp_secrets WHERE user_id=?").bind(admin.userId).first().catch(() => null);
  if (!row?.confirmed_at) return null;
  return decryptTotp(context, row.secret_enc);
}
async function mustChangePassword(db, userId) {
  const row = await db.prepare("SELECT must_change_password FROM account_settings WHERE user_id=?").bind(userId).first().catch(() => null);
  return row?.must_change_password === 1;
}
async function killAdminSessions(db, userId) {
  await db.prepare("DELETE FROM admin_cabinet_sessions WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=?)").bind(userId).run().catch(() => {});
  await db.prepare("DELETE FROM admin_sessions WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=?)").bind(userId).run().catch(() => {});
}

async function audit(db, actorId, action, targetId, now, detail, reason) {
  await db.prepare("INSERT INTO admin_audit(id,actor_id,action,target_id,created_at,detail,reason) VALUES (?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(), actorId, action, String(targetId ?? ""), now, detail ? String(detail).slice(0, 500) : null, reason ? String(reason).slice(0, 500) : null).run().catch(() => {});
}

async function notify(db, recipient, actor, targetType, targetId, now) {
  if (!recipient || recipient === actor) return;
  await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
    .bind(crypto.randomUUID(), recipient, actor, "moderation", targetType, targetId, now).run().catch(() => {});
}

export async function adminCenterRoute(context, url) {
  const { db, account, path, method, read, adminUserId } = context;
  // Mobile clients authenticate with a Bearer access token instead of the
  // iron_session cookie, so tokenHash is null for them. Cabinet sessions are
  // keyed by sha256 of the bearer token in that case (same digest the Worker
  // uses for cookie tokens); rotation of the access token ends the cabinet
  // session and the administrator unlocks again.
  let tokenHash = context.tokenHash ?? null;
  if (!tokenHash) {
    const bearer = /^Bearer (if_a_[a-f0-9]{64})$/i.exec(context.authorization ?? "")?.[1];
    if (bearer) {
      const bits = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(bearer));
      tokenHash = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  }
  const base = "/api/v1/admin/cabinet";
  if (!path.startsWith(`${base}/`)) return null;
  const admin = await resolveAdmin(db, account, adminUserId);
  if (!admin) return fail("missing", 404);
  const now = Date.now();
  const can = (perm) => admin.isOwner || admin.permissions.has(perm);
  const denied = (perm) => !can(perm) ? fail("role", 403) : null;
  const forceChange = await mustChangePassword(db, admin.userId);
  const unlocked = async () => {
    if (!tokenHash) return false;
    if (await db.prepare("SELECT 1 FROM admin_cabinet_sessions WHERE session_hash=? AND expires_at>?").bind(tokenHash, now).first().catch(() => null)) return true;
    return !!(await db.prepare("SELECT 1 FROM admin_sessions WHERE session_hash=? AND expires_at>?").bind(tokenHash, now).first().catch(() => null));
  };

  if (path === `${base}/access` && method === "GET") {
    return json({ role: admin.role, unlocked: !forceChange && await unlocked(), permissions: [...admin.permissions], mustChangePassword: forceChange, totpRequired: !!(await adminTotpSecret(context, admin)), sportsRole: account.role });
  }
  if (path === `${base}/change-password` && method === "POST") {
    if (!tokenHash) return fail("missing", 404);
    const input = await read();
    const current = typeof input?.currentPassword === "string" ? input.currentPassword : "";
    const next = typeof input?.newPassword === "string" ? input.newPassword : "";
    if (next.length < 8 || next.length > 128 || next === current) return fail("invalid", 400);
    const user = await db.prepare("SELECT salt,password_hash FROM users WHERE id=?").bind(admin.userId).first();
    const supplied = await passwordHash(current, user?.salt ?? "invalid-salt");
    if (!user || supplied.length !== user.password_hash.length || supplied.split("").some((c, i) => c !== user.password_hash[i])) return fail("credentials", 401);
    const salt = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const hash = await passwordHash(next, salt);
    await db.batch([
      db.prepare("UPDATE users SET password_hash=?,salt=? WHERE id=?").bind(hash, salt, admin.userId),
      db.prepare("UPDATE account_settings SET must_change_password=0 WHERE user_id=?").bind(admin.userId),
    ]);
    await killAdminSessions(db, admin.userId);
    await audit(db, admin.userId, "admin_password_changed", admin.userId, now, admin.role, null);
    return json({ ok: true, mustChangePassword: false });
  }
  if (forceChange) return fail("password_change_required", 403);
  if (path === `${base}/unlock-password` && method === "POST") {
    if (!tokenHash) return fail("missing", 404);
    const bucket = `cabinet-pw:${admin.userId}`;
    const budget = await db.prepare("INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,6) END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts")
      .bind(bucket, now + 10 * 60000, now, now).first().catch(() => null);
    if ((budget?.attempts ?? 6) > 5) return fail("rate", 429);
    const input = await read();
    const user = await db.prepare("SELECT salt,password_hash FROM users WHERE id=?").bind(admin.userId).first();
    const supplied = typeof input?.password === "string" ? await passwordHash(input.password, user?.salt ?? "invalid-salt") : "";
    if (!user || supplied.length !== user.password_hash.length || supplied.split("").some((c, i) => c !== user.password_hash[i])) return fail("credentials", 401);
    const secret = await adminTotpSecret(context, admin);
    if (secret) {
      const step = await totpVerify(secret, text(input?.code) || text(input?.totpCode), now);
      if (step === null || !(await totpConsume(db, admin.userId, step))) return fail("totp", 401);
    }
    await db.prepare("INSERT INTO admin_cabinet_sessions VALUES (?,?) ON CONFLICT(session_hash) DO UPDATE SET expires_at=excluded.expires_at").bind(tokenHash, now + 15 * 60000).run();
    await audit(db, admin.userId, "admin_cabinet_unlock", admin.userId, now, admin.role, null);
    return json({ unlocked: true, role: admin.role });
  }
  if (!await unlocked()) return fail("unauthorized", 401);
  const mailConfigured = !!(context.mail?.key || context.mail?.transport);
  let r;

  if (path === `${base}/profile` && method === "GET") {
    let totp = { enrolled: false, confirmed: false, pending: false, ownerManaged: admin.isOwner, available: false };
    if (admin.isOwner) {
      totp = { ...totp, enrolled: !!context.totpSecret, confirmed: !!context.totpSecret, available: true };
    } else {
      const row = await db.prepare("SELECT confirmed_at FROM admin_totp_secrets WHERE user_id=?").bind(admin.userId).first().catch(() => null);
      totp = { ...totp, enrolled: !!row?.confirmed_at, confirmed: !!row?.confirmed_at, pending: !!row && !row.confirmed_at, available: !!(await encryptionKey(context)) };
    }
    return json({
      userId: admin.userId, name: account.name, email: account.email, sportsRole: account.role,
      role: admin.role, isOwner: admin.isOwner, permissions: [...admin.permissions],
      mustChangePassword: false, totp,
      ageCategory: (await accountAge(db, admin.userId, now).catch(() => ({ category: "unknown" }))).category,
    });
  }

  if (path === `${base}/totp/status` && method === "GET") {
    if (admin.isOwner) return json({ enrolled: !!context.totpSecret, confirmed: !!context.totpSecret, pending: false, ownerManaged: true, available: true });
    const row = await db.prepare("SELECT confirmed_at,created_at FROM admin_totp_secrets WHERE user_id=?").bind(admin.userId).first().catch(() => null);
    return json({ enrolled: !!row?.confirmed_at, confirmed: !!row?.confirmed_at, pending: !!row && !row.confirmed_at, ownerManaged: false, available: !!(await encryptionKey(context)) });
  }
  if (path === `${base}/totp/enroll/start` && method === "POST") {
    if (admin.isOwner) return fail("owner_managed", 400);
    if (!(await encryptionKey(context))) return fail("totp_unavailable", 503);
    const secret = base32Encode(crypto.getRandomValues(new Uint8Array(20)));
    const enc = await encryptTotp(context, secret);
    if (!enc) return fail("totp_unavailable", 503);
    await db.prepare("INSERT INTO admin_totp_secrets(user_id,secret_enc,confirmed_at,created_at) VALUES (?,?,NULL,?) ON CONFLICT(user_id) DO UPDATE SET secret_enc=excluded.secret_enc,confirmed_at=NULL,created_at=excluded.created_at")
      .bind(admin.userId, enc, now).run();
    await db.prepare("DELETE FROM admin_totp_steps WHERE user_id=?").bind(admin.userId).run().catch(() => {});
    await audit(db, admin.userId, "admin_totp_enroll_start", admin.userId, now, admin.role, null);
    const label = encodeURIComponent(`Iron Force Web:${account.email}`);
    return json({ secret, otpauthUrl: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent("Iron Force Web")}&digits=6&period=30` }, 201);
  }
  if (path === `${base}/totp/enroll/confirm` && method === "POST") {
    if (admin.isOwner) return fail("owner_managed", 400);
    const input = await read();
    const row = await db.prepare("SELECT secret_enc,confirmed_at FROM admin_totp_secrets WHERE user_id=?").bind(admin.userId).first().catch(() => null);
    if (!row || row.confirmed_at) return fail("missing", 404);
    const secret = await decryptTotp(context, row.secret_enc);
    if (!secret) return fail("totp_unavailable", 503);
    const step = await totpVerify(secret, text(input?.code), now);
    if (step === null || !(await totpConsume(db, admin.userId, step))) return fail("totp", 401);
    await db.prepare("UPDATE admin_totp_secrets SET confirmed_at=? WHERE user_id=?").bind(now, admin.userId).run();
    await audit(db, admin.userId, "admin_totp_enroll_confirm", admin.userId, now, admin.role, null);
    return json({ enrolled: true, confirmed: true });
  }
  if (path === `${base}/totp/disable` && method === "POST") {
    if (admin.isOwner) return fail("owner_managed", 400);
    const input = await read().catch(() => ({}));
    const row = await db.prepare("SELECT secret_enc,confirmed_at FROM admin_totp_secrets WHERE user_id=?").bind(admin.userId).first().catch(() => null);
    if (!row) return fail("missing", 404);
    if (row.confirmed_at) {
      const secret = await decryptTotp(context, row.secret_enc);
      const step = secret ? await totpVerify(secret, text(input?.code), now) : null;
      if (step === null || !(await totpConsume(db, admin.userId, step))) return fail("totp", 401);
    }
    await db.batch([
      db.prepare("DELETE FROM admin_totp_secrets WHERE user_id=?").bind(admin.userId),
      db.prepare("DELETE FROM admin_totp_steps WHERE user_id=?").bind(admin.userId),
    ]).catch(() => {});
    await audit(db, admin.userId, "admin_totp_disable", admin.userId, now, admin.role, text(input?.reason));
    return json({ enrolled: false, confirmed: false });
  }

  const canManageGrantsView = () => admin.isOwner || admin.permissions.has("grants.view") || admin.permissions.has("grants.edit");
  if (path === `${base}/admins/candidates` && method === "GET") {
    if (!canManageGrantsView()) return fail("role", 403);
    const q = text(url.searchParams.get("q")).slice(0, 80);
    if (q.length < 2) return json({ candidates: [] });
    const { results } = await db.prepare(`SELECT u.id,u.name,u.email,u.role sportsRole,
      EXISTS(SELECT 1 FROM admin_grants g WHERE g.user_id=u.id AND g.revoked_at IS NULL) hasGrant
      FROM users u WHERE instr(lower(u.name),lower(?))>0 OR instr(lower(u.email),lower(?))>0 ORDER BY u.name LIMIT 20`).bind(q, q).all();
    return json({ candidates: results });
  }
  if (path === `${base}/admins` && method === "GET") {
    if (!canManageGrantsView()) return fail("role", 403);
    const { results } = await db.prepare(`SELECT g.user_id userId,u.name,u.email,u.role sportsRole,g.role,g.permissions,g.suspended_at suspendedAt,
      g.granted_by grantedBy,g.granted_at grantedAt,g.revoked_at revokedAt,
      EXISTS(SELECT 1 FROM admin_totp_secrets t WHERE t.user_id=g.user_id AND t.confirmed_at IS NOT NULL) totpEnrolled
      FROM admin_grants g JOIN users u ON u.id=g.user_id ORDER BY g.granted_at DESC LIMIT 100`).all().catch(() => ({ results: [] }));
    const ownerRow = adminUserId ? await db.prepare("SELECT id userId,name,email,role sportsRole FROM users WHERE id=?").bind(adminUserId.trim()).first().catch(() => null) : null;
    return json({
      admins: results.map((g) => ({ ...g, permissions: parsePermissions(g.permissions), suspended: !!g.suspendedAt, revoked: !!g.revokedAt, isOwner: false })),
      owner: ownerRow ? { ...ownerRow, role: "owner", isOwner: true, permissions: [...PERMISSION_KEYS], suspended: false, revoked: false } : null,
      permissionKeys: PERMISSION_KEYS,
      presets: Object.fromEntries(Object.entries(permissionPresets).map(([k, v]) => [k, [...v]])),
      grantRoles,
    });
  }
  if (path === `${base}/admins` && method === "POST") {
    if (!admin.isOwner) return fail("role", 403);
    const input = await read();
    const userId = text(input?.userId), role = text(input?.role) || "admin";
    if (!uuidPattern.test(userId) || !grantRoles.includes(role)) return fail("invalid", 400);
    if (input?.permissions !== undefined && !Array.isArray(input.permissions)) return fail("invalid", 400);
    if (userId === adminUserId?.trim()) return fail("account_protected", 403);
    if (userId === admin.userId) return fail("forbidden", 403);
    const target = await db.prepare("SELECT id FROM users WHERE id=?").bind(userId).first();
    if (!target) return fail("missing", 404);
    const permissions = JSON.stringify(Array.isArray(input?.permissions) ? validPermissions(input.permissions) : []);
    const existing = await db.prepare("SELECT revoked_at FROM admin_grants WHERE user_id=?").bind(userId).first().catch(() => null);
    if (existing && existing.revoked_at === null) return fail("grant_exists", 409);
    if (existing) {
      await db.prepare("UPDATE admin_grants SET role=?,permissions=?,granted_by=?,granted_at=?,revoked_at=NULL,suspended_at=NULL WHERE user_id=?").bind(role, permissions, admin.userId, now, userId).run();
    } else {
      await db.prepare("INSERT INTO admin_grants(user_id,role,permissions,granted_by,granted_at) VALUES (?,?,?,?,?)").bind(userId, role, permissions, admin.userId, now).run();
    }
    await audit(db, admin.userId, "grant_admin", userId, now, role, text(input?.reason).slice(0, 500) || null);
    await notify(db, userId, admin.userId, "admin_grant", userId, now);
    return json({ ok: true, userId, role, permissions: JSON.parse(permissions) }, 201);
  }
  const adminMatch = path.match(/^\/api\/v1\/admin\/cabinet\/admins\/([0-9a-f-]{36})$/);
  if (adminMatch && method === "PUT") {
    if (!admin.isOwner) return fail("role", 403);
    const userId = adminMatch[1];
    if (userId === adminUserId?.trim()) return fail("account_protected", 403);
    const input = await read();
    const existing = await db.prepare("SELECT role,suspended_at FROM admin_grants WHERE user_id=? AND revoked_at IS NULL").bind(userId).first().catch(() => null);
    if (!existing) return fail("missing", 404);
    const sets = [], binds = [];
    let detail = existing.role;
    if (input?.role !== undefined) {
      if (!grantRoles.includes(text(input.role))) return fail("invalid", 400);
      sets.push("role=?"); binds.push(text(input.role)); detail = text(input.role);
    }
    if (input?.permissions !== undefined) {
      if (!Array.isArray(input.permissions)) return fail("invalid", 400);
      sets.push("permissions=?"); binds.push(JSON.stringify(validPermissions(input.permissions)));
    }
    if (input?.suspended !== undefined) {
      if (typeof input.suspended !== "boolean") return fail("invalid", 400);
      sets.push("suspended_at=?"); binds.push(input.suspended ? now : null);
    }
    if (!sets.length) return fail("invalid", 400);
    binds.push(userId);
    await db.prepare(`UPDATE admin_grants SET ${sets.join(",")} WHERE user_id=? AND revoked_at IS NULL`).bind(...binds).run();
    if (input?.suspended === true) await killAdminSessions(db, userId);
    const action = input?.suspended === true ? "suspend_admin_access" : input?.suspended === false ? "unsuspend_admin_access" : "update_admin_grant";
    await audit(db, admin.userId, action, userId, now, detail, text(input?.reason).slice(0, 500) || null);
    await notify(db, userId, admin.userId, "admin_grant", userId, now);
    return json({ ok: true, userId });
  }
  if (adminMatch && method === "DELETE") {
    if (!admin.isOwner) return fail("role", 403);
    const userId = adminMatch[1];
    if (userId === adminUserId?.trim()) return fail("account_protected", 403);
    const result = await db.prepare("UPDATE admin_grants SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, userId).run();
    if (!result.meta.changes) return fail("missing", 404);
    await killAdminSessions(db, userId);
    await audit(db, admin.userId, "revoke_admin", userId, now, null, text((await read().catch(() => ({})))?.reason).slice(0, 500) || null);
    await notify(db, userId, admin.userId, "admin_grant", userId, now);
    return json({ ok: true, userId });
  }

  if (path === `${base}/dashboard` && method === "GET") {
    if ((r = denied("dashboard.view"))) return r;
    const [counts, aiUsage, mailCfg] = await db.batch([
      db.prepare(`SELECT
        (SELECT COUNT(*) FROM users) accounts,
        (SELECT COUNT(*) FROM users WHERE role='coach') coaches,
        (SELECT COUNT(*) FROM users JOIN account_settings s ON s.user_id=users.id WHERE s.email_verified_at IS NOT NULL) verified,
        (SELECT COUNT(*) FROM account_suspensions) suspended,
        (SELECT COUNT(*) FROM rooms) rooms,
        (SELECT COUNT(*) FROM junior_profiles) juniorProfiles,
        (SELECT COUNT(*) FROM workouts) workouts,
        (SELECT COUNT(*) FROM arena_events WHERE status IN ('registration','active','reviewing')) arenaActive,
        (SELECT COUNT(*) FROM eco_records) ecoRecords,
        (SELECT COUNT(*) FROM community_posts WHERE hidden_at IS NULL AND room_id IS NULL) socialPosts,
        (SELECT COUNT(*) FROM post_reports WHERE reviewed_at IS NULL) openPostReports,
        (SELECT COUNT(*) FROM comment_reports WHERE reviewed_at IS NULL) openCommentReports,
        (SELECT COUNT(*) FROM social_reports WHERE reviewed_at IS NULL) openSocialReports,
        (SELECT COUNT(*) FROM admin_moderation_cases WHERE status IN ('new','in_progress','needs_info','appealed')) openCases,
        (SELECT COUNT(*) FROM support_requests WHERE closed_at IS NULL) openSupport,
        (SELECT COUNT(*) FROM admin_grants WHERE revoked_at IS NULL) grants`),
      db.prepare("SELECT attempts FROM auth_budget WHERE bucket='model:cloud' AND expires_at>?").bind(now),
      db.prepare("SELECT attempts FROM auth_budget WHERE bucket LIKE 'mail%' LIMIT 1"),
    ]).catch(() => [null, null, null]);
    const tables = await db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='table'").first().catch(() => null);
    return json({
      counts: counts?.results?.[0] ?? null,
      database: "ok",
      tables: tables?.n ?? null,
      productionVersion: null,
      productionVersionNote: "version id is not exposed to the Worker runtime",
      ai: { cloudConfigured: !!context.cloudAI, model: context.modelGateway ?? null, callsInWindow: Number(aiUsage?.results?.[0]?.attempts ?? 0) },
      mailConfigured,
      note: "juniorProfiles is an aggregate count only",
    });
  }

  if (path === `${base}/users` && method === "GET") {
    if ((r = denied("users.view"))) return r;
    const q = text(url.searchParams.get("q")).slice(0, 80);
    const role = text(url.searchParams.get("role"));
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const clauses = [], binds = [];
    if (q) { clauses.push("(instr(lower(u.name),lower(?))>0 OR instr(lower(u.email),lower(?))>0)"); binds.push(q, q); }
    if (role && ["athlete", "coach"].includes(role)) { clauses.push("u.role=?"); binds.push(role); }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { results } = await db.prepare(`SELECT u.id,u.name,u.email,u.role,s.email_verified_at verifiedAt,
      EXISTS(SELECT 1 FROM account_suspensions x WHERE x.user_id=u.id) suspended,
      EXISTS(SELECT 1 FROM admin_restrictions x WHERE x.user_id=u.id AND x.expires_at>?) restricted,
      EXISTS(SELECT 1 FROM admin_grants g WHERE g.user_id=u.id AND g.revoked_at IS NULL) hasGrant
      FROM users u LEFT JOIN account_settings s ON s.user_id=u.id ${where} ORDER BY u.name,u.id LIMIT 50 OFFSET ?`)
      .bind(...binds, now, (page - 1) * 50).all();
    const enriched = [];
    for (const u of results) {
      const a = await accountAge(db, u.id, now).catch(() => ({ category: "unknown" }));
      enriched.push({ ...u, verified: !!u.verifiedAt, verifiedAt: undefined, ageCategory: a.category });
    }
    return json({ users: enriched, page });
  }
  const userMatch = path.match(/^\/api\/v1\/admin\/cabinet\/users\/([0-9a-f-]{36})\/(suspend|restore|revoke-sessions|warning|restriction|unrestrict|history)$/);
  if (userMatch && method === "POST") {
    const [, targetId, op] = userMatch;
    if (op === "history") {
      if ((r = denied("users.view"))) return r;
      const { results } = await db.prepare("SELECT id,actor_id actorId,action,target_id targetId,detail,reason,created_at createdAt FROM admin_audit WHERE target_id=? ORDER BY created_at DESC LIMIT 100").bind(targetId).all();
      return json({ history: results });
    }
    if ((r = denied("users.edit"))) return r;
    if (targetId === adminUserId?.trim()) return fail("account_protected", 403);
    const input = await read();
    const reason = text(input?.reason).slice(0, 500);
    const target = await db.prepare("SELECT id FROM users WHERE id=?").bind(targetId).first();
    if (!target) return fail("missing", 404);
    if (op === "suspend" || op === "restore") {
      const suspend = op === "suspend";
      await db.batch([
        suspend ? db.prepare("INSERT INTO account_suspensions SELECT id,? FROM users WHERE id=? ON CONFLICT DO NOTHING").bind(now, targetId) : db.prepare("DELETE FROM account_suspensions WHERE user_id=?").bind(targetId),
        ...(suspend ? [db.prepare("DELETE FROM sessions WHERE user_id=?").bind(targetId), db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, targetId)] : []),
      ]);
      await audit(db, admin.userId, suspend ? "suspend_account" : "restore_account", targetId, now, null, reason);
      await notify(db, targetId, admin.userId, "account", targetId, now);
      return json({ ok: true });
    }
    if (op === "revoke-sessions") {
      const [a, b] = await db.batch([
        db.prepare("DELETE FROM sessions WHERE user_id=?").bind(targetId),
        db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, targetId),
      ]);
      await audit(db, admin.userId, "revoke_sessions", targetId, now, `${a.meta.changes + b.meta.changes}`, reason);
      return json({ ok: true });
    }
    if (op === "warning") {
      if (!reason) return fail("invalid", 400);
      const days = whole(input.days, 1, 365) ? input.days : null;
      await db.prepare("INSERT INTO admin_warnings(id,user_id,issued_by,reason,created_at,expires_at) VALUES (?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), targetId, admin.userId, reason, now, days ? now + days * 86400000 : null).run();
      await audit(db, admin.userId, "warn_account", targetId, now, null, reason);
      await notify(db, targetId, admin.userId, "warning", targetId, now);
      return json({ ok: true }, 201);
    }
    if (op === "restriction") {
      if (!reason || !whole(input.days, 1, 90)) return fail("invalid", 400);
      await db.prepare("INSERT INTO admin_restrictions(user_id,reason,starts_at,expires_at,created_by) VALUES (?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET reason=excluded.reason,starts_at=excluded.starts_at,expires_at=excluded.expires_at,created_by=excluded.created_by")
        .bind(targetId, reason, now, now + input.days * 86400000, admin.userId).run();
      await audit(db, admin.userId, "restrict_account", targetId, now, `${input.days}d`, reason);
      await notify(db, targetId, admin.userId, "restriction", targetId, now);
      return json({ ok: true }, 201);
    }
    if (op === "unrestrict") {
      await db.prepare("DELETE FROM admin_restrictions WHERE user_id=?").bind(targetId).run();
      await audit(db, admin.userId, "unrestrict_account", targetId, now, null, reason);
      return json({ ok: true });
    }
  }

  if (path === `${base}/grants` && method === "GET") {
    if ((r = denied("grants.view"))) return r;
    const { results } = await db.prepare(`SELECT g.user_id userId,u.name,u.email,g.role,g.permissions,g.suspended_at suspendedAt,g.granted_by grantedBy,g.granted_at grantedAt,g.revoked_at revokedAt
      FROM admin_grants g JOIN users u ON u.id=g.user_id ORDER BY g.granted_at DESC LIMIT 100`).all().catch(() => ({ results: [] }));
    return json({ grants: results.map((g) => ({ ...g, permissions: parsePermissions(g.permissions), suspended: !!g.suspendedAt })) });
  }
  if (path === `${base}/grants` && method === "POST") {
    if (!admin.isOwner) return fail("role", 403);
    const input = await read();
    const userId = text(input?.userId), role = text(input?.role);
    if (!uuidPattern.test(userId) || !grantRoles.includes(role)) return fail("invalid", 400);
    if (userId === adminUserId?.trim()) return fail("account_protected", 403);
    if (userId === admin.userId) return fail("forbidden", 403);
    const target = await db.prepare("SELECT role FROM users WHERE id=?").bind(userId).first();
    if (!target) return fail("missing", 404);
    const permissions = JSON.stringify(Array.isArray(input?.permissions) ? validPermissions(input.permissions) : (permissionPresets[role] ?? []));
    const existing = await db.prepare("SELECT revoked_at FROM admin_grants WHERE user_id=?").bind(userId).first();
    if (existing && existing.revoked_at === null) return fail("grant_exists", 409);
    if (existing) {
      await db.prepare("UPDATE admin_grants SET role=?,permissions=?,granted_by=?,granted_at=?,revoked_at=NULL,suspended_at=NULL WHERE user_id=?").bind(role, permissions, admin.userId, now, userId).run().catch(async () => {
        await db.prepare("UPDATE admin_grants SET role=?,granted_by=?,granted_at=?,revoked_at=NULL WHERE user_id=?").bind(role, admin.userId, now, userId).run();
      });
    } else {
      await db.prepare("INSERT INTO admin_grants(user_id,role,permissions,granted_by,granted_at) VALUES (?,?,?,?,?)").bind(userId, role, permissions, admin.userId, now).run().catch(async () => {
        await db.prepare("INSERT INTO admin_grants(user_id,role,granted_by,granted_at) VALUES (?,?,?,?)").bind(userId, role, admin.userId, now).run();
      });
    }
    await audit(db, admin.userId, "grant_admin_role", userId, now, role, text(input?.reason));
    return json({ ok: true, role }, 201);
  }
  const grantMatch = path.match(/^\/api\/v1\/admin\/cabinet\/grants\/([0-9a-f-]{36})$/);
  if (grantMatch && method === "DELETE") {
    if (!admin.isOwner) return fail("role", 403);
    const userId = grantMatch[1];
    if (userId === adminUserId?.trim()) return fail("account_protected", 403);
    const result = await db.prepare("UPDATE admin_grants SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, userId).run();
    if (!result.meta.changes) return fail("missing", 404);
    await db.prepare("DELETE FROM admin_sessions WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=?)").bind(userId).run().catch(() => {});
    await db.prepare("DELETE FROM admin_cabinet_sessions WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=?)").bind(userId).run().catch(() => {});
    await audit(db, admin.userId, "revoke_admin_role", userId, now, null, text((await read().catch(() => ({})))?.reason));
    return json({ ok: true });
  }

  if (path === `${base}/coaches` && method === "GET") {
    if ((r = denied("coaches.view"))) return r;
    const { results } = await db.prepare(`SELECT u.id,u.name,u.email,
      EXISTS(SELECT 1 FROM account_suspensions x WHERE x.user_id=u.id) suspended,
      (SELECT COUNT(*) FROM coach_clients c WHERE c.coach_id=u.id AND c.status='active') activeClients,
      (SELECT COUNT(*) FROM rooms r WHERE r.owner_id=u.id) rooms,
      (SELECT COUNT(*) FROM admin_moderation_cases mc WHERE mc.source='profile' AND mc.source_id=u.id) cases,
      cp.specialty FROM users u LEFT JOIN coach_profiles cp ON cp.user_id=u.id
      WHERE u.role='coach' ORDER BY u.name LIMIT 200`).all();
    return json({ coaches: results });
  }

  if (path === `${base}/rooms` && method === "GET") {
    if ((r = denied("rooms.view"))) return r;
    const { results } = await db.prepare(`SELECT r.id,r.title,r.admission_paused admissionPaused,u.name owner,
      p.access_mode accessMode,COALESCE(m.archived,0) archived,
      (SELECT COUNT(*) FROM room_members x WHERE x.room_id=r.id) members
      FROM rooms r JOIN users u ON u.id=r.owner_id
      LEFT JOIN room_center_profiles p ON p.room_id=r.id LEFT JOIN coach_room_meta m ON m.room_id=r.id
      ORDER BY r.title LIMIT 200`).all();
    return json({ rooms: results });
  }
  const roomMatch = path.match(/^\/api\/v1\/admin\/cabinet\/rooms\/([0-9a-f-]{36})\/(admission|archive)$/);
  if (roomMatch && method === "POST") {
    if ((r = denied("rooms.edit"))) return r;
    const [, roomId, op] = roomMatch;
    const input = await read();
    const room = await db.prepare("SELECT 1 FROM rooms WHERE id=?").bind(roomId).first();
    if (!room) return fail("missing", 404);
    if (op === "admission") {
      if (typeof input?.paused !== "boolean") return fail("invalid", 400);
      await db.prepare("UPDATE rooms SET admission_paused=? WHERE id=?").bind(input.paused ? 1 : 0, roomId).run();
      await audit(db, admin.userId, input.paused ? "pause_room_admission" : "open_room_admission", roomId, now, null, text(input.reason));
    } else {
      if (typeof input?.archived !== "boolean") return fail("invalid", 400);
      await db.batch([
        db.prepare("INSERT OR IGNORE INTO coach_room_meta (room_id,archived,direction,level,updated_at) VALUES (?,0,'','',?)").bind(roomId, now),
        db.prepare("UPDATE coach_room_meta SET archived=?,updated_at=? WHERE room_id=?").bind(input.archived ? 1 : 0, now, roomId),
      ]);
      await audit(db, admin.userId, input.archived ? "archive_room" : "unarchive_room", roomId, now, null, text(input.reason));
    }
    return json({ ok: true });
  }

  if (path === `${base}/junior/stats` && method === "GET") {
    if ((r = denied("junior.view"))) return r;
    const [agg, states, events, corrections] = await db.batch([
      db.prepare(`SELECT (SELECT COUNT(*) FROM junior_profiles) profiles,
        (SELECT COUNT(*) FROM junior_invitations WHERE revoked_at IS NOT NULL) revokedInvitations,
        (SELECT COUNT(*) FROM junior_invitations WHERE verified_at IS NOT NULL AND revoked_at IS NULL) activeConsents`),
      db.prepare("SELECT CASE WHEN verified_at IS NOT NULL THEN 'verified' WHEN consent_at IS NOT NULL THEN 'review' WHEN revoked_at IS NOT NULL THEN 'revoked' ELSE 'invited' END state,COUNT(*) n FROM junior_invitations GROUP BY state"),
      db.prepare("SELECT kind,COUNT(*) n FROM junior_consent_events GROUP BY kind"),
      db.prepare("SELECT COUNT(*) n FROM account_age_changes WHERE kind='correction'"),
    ]).catch(() => [null, null, null, null]);
    return json({ aggregate: agg?.results?.[0] ?? null, invitationStates: states?.results ?? [], consentEvents: events?.results ?? [], ageCorrections: corrections?.results?.[0]?.n ?? null, note: "aggregate metadata only; no child profile data" });
  }
  if (path === `${base}/junior/reviews` && method === "GET") {
    if ((r = denied("junior.view"))) return r;
    const { results } = await db.prepare(`SELECT i.id,r.title team,i.guardian_id guardianId,i.coach_id coachId,i.jurisdiction,i.consent_at consentAt,i.permissions
      FROM junior_invitations i JOIN rooms r ON r.id=i.room_id WHERE i.consent_at IS NOT NULL AND i.verified_at IS NULL
      AND i.revoked_at IS NULL AND i.expires_at>? AND r.owner_id=i.coach_id ORDER BY i.consent_at LIMIT 50`).bind(now).all();
    return json({ reviews: results.map((x) => ({ ...x, permissions: x.permissions ? JSON.parse(x.permissions) : null })) });
  }

  if (path === `${base}/moderation/queue` && method === "GET") {
    if ((r = denied("moderation.view"))) return r;
    const [cases, postReports, commentReports, socialReports] = await db.batch([
      db.prepare("SELECT id,source,source_id sourceId,status,assignee_id assigneeId,detail,reason,decision,created_at createdAt,updated_at updatedAt FROM admin_moderation_cases ORDER BY updated_at DESC LIMIT 100"),
      db.prepare("SELECT r.post_id sourceId,r.reason,r.created_at createdAt FROM post_reports r WHERE r.reviewed_at IS NULL ORDER BY r.created_at LIMIT 100"),
      db.prepare("SELECT r.comment_id sourceId,r.reason,r.created_at createdAt,c.body FROM comment_reports r JOIN community_comments c ON c.id=r.comment_id WHERE r.reviewed_at IS NULL ORDER BY r.created_at LIMIT 100"),
      db.prepare("SELECT r.id,r.target_type targetType,r.target_id targetId,r.category,r.reason,r.created_at createdAt,u.name reporter FROM social_reports r JOIN users u ON u.id=r.reporter_id WHERE r.reviewed_at IS NULL ORDER BY r.created_at LIMIT 100"),
    ]);
    return json({ cases: cases.results, pendingPosts: postReports.results, pendingComments: commentReports.results, pendingSocial: socialReports.results });
  }
  if (path === `${base}/moderation/cases` && method === "POST") {
    if ((r = denied("moderation.edit"))) return r;
    const input = await read();
    const source = text(input?.source), sourceId = text(input?.sourceId);
    if (!caseSources.includes(source) || !sourceId || sourceId.length > 80) return fail("invalid", 400);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO admin_moderation_cases(id,source,source_id,created_by,created_at,updated_at,detail) VALUES (?,?,?,?,?,?,?)")
      .bind(id, source, sourceId, admin.userId, now, now, text(input.detail).slice(0, 500)).run();
    await audit(db, admin.userId, "open_moderation_case", id, now, `${source}:${sourceId}`, text(input.detail));
    return json({ id }, 201);
  }
  const caseMatch = path.match(/^\/api\/v1\/admin\/cabinet\/moderation\/cases\/([0-9a-f-]{36})$/);
  if (caseMatch && method === "PUT") {
    if ((r = denied("moderation.edit"))) return r;
    const input = await read();
    const kase = await db.prepare("SELECT id FROM admin_moderation_cases WHERE id=?").bind(caseMatch[1]).first();
    if (!kase) return fail("missing", 404);
    const sets = [], binds = [];
    if (input?.status && caseStatuses.includes(input.status)) { sets.push("status=?"); binds.push(input.status); }
    if (input?.assigneeId === null) { sets.push("assignee_id=NULL"); }
    else if (typeof input?.assigneeId === "string" && uuidPattern.test(input.assigneeId)) { sets.push("assignee_id=?"); binds.push(input.assigneeId); }
    if (!sets.length) return fail("invalid", 400);
    sets.push("updated_at=?"); binds.push(now);
    await db.prepare(`UPDATE admin_moderation_cases SET ${sets.join(",")} WHERE id=?`).bind(...binds, caseMatch[1]).run();
    await audit(db, admin.userId, "update_moderation_case", caseMatch[1], now, JSON.stringify(input).slice(0, 300), null);
    return json({ ok: true });
  }
  const decideMatch = path.match(/^\/api\/v1\/admin\/cabinet\/moderation\/cases\/([0-9a-f-]{36})\/decide$/);
  if (decideMatch && method === "POST") {
    if ((r = denied("moderation.edit"))) return r;
    const input = await read();
    const decision = text(input?.decision), action = text(input?.action) || "none", reason = text(input?.reason).slice(0, 500);
    if (!["upheld", "rejected"].includes(decision) || !reason || !["none", "hide", "restore", "warn", "suspend", "delete"].includes(action)) return fail("invalid", 400);
    const kase = await db.prepare("SELECT source,source_id sourceId FROM admin_moderation_cases WHERE id=?").bind(decideMatch[1]).first();
    if (!kase) return fail("missing", 404);
    const { source, sourceId } = kase;
    const stmts = [];
    if (action === "hide" && source === "post") stmts.push(db.prepare("UPDATE community_posts SET hidden_at=? WHERE id=? AND hidden_at IS NULL").bind(now, sourceId));
    if (action === "restore" && source === "post") stmts.push(db.prepare("UPDATE community_posts SET hidden_at=NULL WHERE id=?").bind(sourceId));
    if (action === "hide" && source === "comment") stmts.push(db.prepare("UPDATE community_comments SET hidden_at=? WHERE id=? AND hidden_at IS NULL").bind(now, sourceId));
    if (action === "restore" && source === "comment") stmts.push(db.prepare("UPDATE community_comments SET hidden_at=NULL WHERE id=?").bind(sourceId));
    if (action === "delete" && source === "message") stmts.push(db.prepare("DELETE FROM social_messages WHERE id=?").bind(sourceId));
    if (action === "suspend" && source === "profile") {
      if (sourceId === adminUserId?.trim()) return fail("account_protected", 403);
      stmts.push(db.prepare("INSERT INTO account_suspensions SELECT id,? FROM users WHERE id=? ON CONFLICT DO NOTHING").bind(now, sourceId),
        db.prepare("DELETE FROM sessions WHERE user_id=?").bind(sourceId),
        db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, sourceId));
    }
    if (action === "hide" && source === "room") stmts.push(db.prepare("UPDATE rooms SET admission_paused=1 WHERE id=?").bind(sourceId));
    if (action === "hide" && source === "arena") stmts.push(db.prepare("UPDATE arena_events SET status='cancelled' WHERE id=? AND status<>'finished'").bind(sourceId));
    if (action === "hide" && source === "eco") stmts.push(db.prepare("UPDATE eco_events SET status='cancelled' WHERE id=? AND status<>'finished'").bind(sourceId));
    if (action === "warn" && uuidPattern.test(sourceId)) stmts.push(db.prepare("INSERT INTO admin_warnings(id,user_id,issued_by,reason,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), sourceId, admin.userId, reason, now));
    if (stmts.length) await db.batch(stmts).catch(() => {});
    if (source === "post") await db.prepare("UPDATE post_reports SET reviewed_at=? WHERE post_id=? AND reviewed_at IS NULL").bind(now, sourceId).run().catch(() => {});
    if (source === "comment") await db.prepare("UPDATE comment_reports SET reviewed_at=? WHERE comment_id=? AND reviewed_at IS NULL").bind(now, sourceId).run().catch(() => {});
    await db.prepare("UPDATE admin_moderation_cases SET status=?,reason=?,decision=?,decided_by=?,decided_at=?,updated_at=? WHERE id=?")
      .bind(decision, reason, action, admin.userId, now, now, decideMatch[1]).run();
    await audit(db, admin.userId, "decide_moderation_case", decideMatch[1], now, `${source}:${sourceId}:${action}`, reason);
    if (uuidPattern.test(sourceId)) await notify(db, sourceId, admin.userId, "moderation_case", decideMatch[1], now);
    return json({ ok: true });
  }

  if (path === `${base}/arena` && method === "GET") {
    if ((r = denied("arena.view"))) return r;
    const { results } = await db.prepare(`SELECT e.id,e.title,e.status,e.owner_id ownerId,u.name owner,
      (SELECT COUNT(*) FROM arena_entries x WHERE x.event_id=e.id) participants
      FROM arena_events e JOIN users u ON u.id=e.owner_id ORDER BY e.created_at DESC LIMIT 200`).all();
    return json({ events: results });
  }
  const arenaMatch = path.match(/^\/api\/v1\/admin\/cabinet\/arena\/([0-9a-f-]{36})\/cancel$/);
  if (arenaMatch && method === "POST") {
    if ((r = denied("arena.edit"))) return r;
    const reason = text((await read())?.reason).slice(0, 500);
    if (!reason) return fail("invalid", 400);
    const result = await db.prepare("UPDATE arena_events SET status='cancelled' WHERE id=? AND status<>'finished' AND status<>'cancelled' RETURNING id").bind(arenaMatch[1]).first();
    if (!result) return fail("missing", 404);
    await audit(db, admin.userId, "cancel_arena_event", arenaMatch[1], now, null, reason);
    return json({ ok: true });
  }
  if (path === `${base}/eco` && method === "GET") {
    if ((r = denied("eco.view"))) return r;
    const [events, agg] = await db.batch([
      db.prepare("SELECT id,title,status,created_at createdAt FROM eco_events ORDER BY created_at DESC LIMIT 200"),
      db.prepare("SELECT (SELECT COUNT(*) FROM eco_records) records,(SELECT COUNT(*) FROM eco_challenges) challenges,(SELECT COUNT(*) FROM eco_task_progress) taskProgress"),
    ]);
    return json({ events: events.results, aggregate: agg.results[0] ?? null });
  }
  const ecoMatch = path.match(/^\/api\/v1\/admin\/cabinet\/eco\/([0-9a-f-]{36})\/cancel$/);
  if (ecoMatch && method === "POST") {
    if ((r = denied("eco.edit"))) return r;
    const reason = text((await read())?.reason).slice(0, 500);
    if (!reason) return fail("invalid", 400);
    const result = await db.prepare("UPDATE eco_events SET status='cancelled' WHERE id=? AND status<>'finished' AND status<>'cancelled' RETURNING id").bind(ecoMatch[1]).first().catch(() => null);
    if (!result) return fail("missing", 404);
    await audit(db, admin.userId, "cancel_eco_event", ecoMatch[1], now, null, reason);
    return json({ ok: true });
  }

  if (path === `${base}/ai` && method === "GET") {
    if ((r = denied("ai.view"))) return r;
    const [cfg, usage] = await db.batch([
      db.prepare("SELECT key,value FROM admin_ai_config"),
      db.prepare("SELECT attempts FROM auth_budget WHERE bucket='model:cloud' AND expires_at>?").bind(now),
    ]);
    const map = Object.fromEntries(cfg.results.map((x) => [x.key, x.value]));
    return json({
      cloudConfigured: !!context.cloudAI,
      directModel: context.modelGateway ?? null,
      allowedModels: context.aiModels ?? null,
      dailyLimitEnv: context.cloudAIDailyLimit ?? null,
      callsInWindow: Number(usage.results[0]?.attempts ?? 0),
      config: map,
      sportEngine: "deterministic (always available)",
      safetyEngine: "always-on (cannot be disabled)",
      fallbackNote: "cloud failures fall back to the deterministic Sport Engine",
    });
  }
  if (path === `${base}/ai/config` && method === "POST") {
    if ((r = denied("ai.edit"))) return r;
    const input = await read();
    const key = text(input?.key), value = input?.value;
    if (!["cloud_enabled", "daily_limit", "fallback_enabled"].includes(key)) return fail("invalid", 400);
    if (key === "daily_limit" && !whole(value, 0, 100000)) return fail("invalid", 400);
    if (key !== "daily_limit" && !["0", "1"].includes(value)) return fail("invalid", 400);
    await db.prepare("INSERT INTO admin_ai_config(key,value,updated_by,updated_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
      .bind(key, String(value), admin.userId, now).run();
    await audit(db, admin.userId, "set_ai_config", key, now, String(value), text(input?.reason));
    return json({ ok: true, key, value: String(value) });
  }
  if (path === `${base}/ai/test` && method === "POST") {
    if ((r = denied("ai.edit"))) return r;
    const available = !!context.cloudAI;
    await audit(db, admin.userId, "test_ai_configuration", "ai", now, available ? "configured" : "not_configured", null);
    return json({ configured: available, note: "configuration check only; no model call is performed from the admin center" });
  }

  if (path === `${base}/modules` && method === "GET") {
    if ((r = denied("modules.view"))) return r;
    const { results } = await db.prepare(`SELECT f.module,f.maintenance,f.note,f.updated_at updatedAt,u.name updatedByName
      FROM admin_module_flags f LEFT JOIN users u ON u.id=f.updated_by ORDER BY f.module`).all();
    const flags = Object.fromEntries(results.map((x) => [x.module, x]));
    return json({ modules: modules10.map((m) => ({ name: m, maintenance: flags[m]?.maintenance === 1, note: flags[m]?.note ?? "", updatedAt: flags[m]?.updatedAt ?? null, updatedBy: flags[m]?.updatedByName ?? null })) });
  }
  const moduleMatch = path.match(/^\/api\/v1\/admin\/cabinet\/modules\/([a-z]+)$/);
  if (moduleMatch && method === "PUT") {
    if ((r = denied("modules.edit"))) return r;
    const mod = moduleMatch[1];
    if (!modules10.includes(mod)) return fail("missing", 404);
    const input = await read();
    if (typeof input?.maintenance !== "boolean") return fail("invalid", 400);
    await db.prepare("UPDATE admin_module_flags SET maintenance=?,note=?,updated_by=?,updated_at=? WHERE module=?")
      .bind(input.maintenance ? 1 : 0, text(input.note).slice(0, 500), admin.userId, now, mod).run();
    await audit(db, admin.userId, input.maintenance ? "module_maintenance_on" : "module_maintenance_off", mod, now, text(input.note), text(input.reason));
    return json({ ok: true });
  }

  if (path === `${base}/catalogs` && method === "GET") {
    if ((r = denied("catalogs.view"))) return r;
    const [ecoTasks, arenaDisciplines] = await Promise.all([
      db.prepare("SELECT COUNT(*) n FROM eco_task_progress").first().catch(() => ({ n: null })),
      db.prepare("SELECT COUNT(DISTINCT discipline) n FROM arena_events").first().catch(() => ({ n: null })),
    ]);
    return json({
      juniorExercises: exerciseCatalog.length,
      ecoTaskProgressRows: ecoTasks?.n ?? null,
      arenaDisciplinesUsed: arenaDisciplines?.n ?? null,
      note: "sport and ZERO EQUIPMENT catalogs are static in code; changes require a deployment (no duplicate admin system)",
    });
  }

  if (path === `${base}/analytics` && method === "GET") {
    if ((r = denied("analytics.view"))) return r;
    const range = text(url.searchParams.get("range")) || "month";
    const span = { day: 86400000, week: 7 * 86400000, month: 30 * 86400000, "90d": 90 * 86400000, all: null }[range];
    const since = span ? now - span : 0;
    const count = async (sql, binds = []) => (await db.prepare(sql).bind(...binds).first().catch(() => null))?.n ?? null;
    return json({
      range,
      registrations: null,
      registrationsNote: "users table stores no registration timestamp",
      workouts: await count("SELECT COUNT(*) n FROM workouts WHERE completed_on>=? AND completed_on<=?", [new Date(since).toISOString().slice(0, 10), new Date(now).toISOString().slice(0, 10)]),
      socialPosts: await count("SELECT COUNT(*) n FROM community_posts WHERE created_at>=?", [since]),
      ecoRecords: await count("SELECT COUNT(*) n FROM eco_records WHERE created_at>=?", [since]),
      arenaResults: await count("SELECT COUNT(*) n FROM arena_results WHERE submitted_at>=?", [since]),
      reports: await count("SELECT (SELECT COUNT(*) FROM post_reports WHERE created_at>=?) + (SELECT COUNT(*) FROM comment_reports WHERE created_at>=?) + (SELECT COUNT(*) FROM social_reports WHERE created_at>=?) n", [since, since, since]),
      aiCallsWindow: Number((await db.prepare("SELECT attempts FROM auth_budget WHERE bucket='model:cloud' AND expires_at>?").bind(now).first().catch(() => null))?.attempts ?? 0),
    });
  }

  if (path === `${base}/infra` && method === "GET") {
    if ((r = denied("infra.view"))) return r;
    const tables = await db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='table'").first().catch(() => null);
    return json({
      database: "ok",
      tables: tables?.n ?? null,
      productionVersion: null,
      productionVersionNote: "not exposed to Worker runtime",
      mailConfigured,
      aiConfigured: !!context.cloudAI,
      quotas: "Cloudflare Free limits are managed in the Cloudflare dashboard; the Worker exposes no quota API",
    });
  }

  if (path === `${base}/mail` && method === "GET") {
    if ((r = denied("mail.view"))) return r;
    return json({ configured: mailConfigured, transport: context.mail?.transport ? "service binding" : (context.mail?.key ? "api key (hidden)" : "unset"), note: "no mailbox reading; no OAuth tokens are exposed" });
  }
  if (path === `${base}/mail/test` && method === "POST") {
    if ((r = denied("mail.edit"))) return r;
    const input = await read();
    const to = text(input?.to).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to) || to.length > 254) return fail("invalid", 400);
    const mail = context.mail;
    if (!mail || (!mail.key && !mail.transport)) return fail("unavailable", 503);
    const payload = { from: mail.sender, to: [to], subject: "Iron Force — admin mail test", text: "This is an administrator-triggered delivery test from the Admin Center." };
    try {
      const request = new Request(mail.transport ? "https://iron-mail.internal/send" : "https://api.resend.com/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...!mail.transport ? { Authorization: `Bearer ${mail.key}` } : {} },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(8000),
      });
      const result = mail.transport ? await mail.transport.fetch(request) : await fetch(request);
      await audit(db, admin.userId, "mail_test", to, now, result.ok ? "sent" : `http_${result.status}`, null);
      return result.ok ? json({ sent: true }) : fail("mail_rejected", 502);
    } catch {
      await audit(db, admin.userId, "mail_test", to, now, "transport_error", null);
      return fail("mail_unavailable", 502);
    }
  }

  if (path === `${base}/security` && method === "GET") {
    if ((r = denied("security.view"))) return r;
    const [sessions, grants, totp, restrictions] = await db.batch([
      db.prepare("SELECT (SELECT COUNT(*) FROM admin_sessions WHERE expires_at>?) + (SELECT COUNT(*) FROM admin_cabinet_sessions WHERE expires_at>?) n").bind(now, now),
      db.prepare("SELECT COUNT(*) n FROM admin_grants WHERE revoked_at IS NULL AND suspended_at IS NULL"),
      db.prepare("SELECT attempts FROM auth_budget WHERE bucket LIKE 'totp:%' ORDER BY attempts DESC LIMIT 1"),
      db.prepare("SELECT COUNT(*) n FROM admin_restrictions WHERE expires_at>?").bind(now),
    ]).catch(() => [null, null, null, null]);
    return json({
      activeAdminSessions: sessions?.results?.[0]?.n ?? null,
      activeGrants: grants?.results?.[0]?.n ?? null,
      maxTotpAttemptsInWindow: totp?.results?.[0]?.attempts ?? null,
      activeRestrictions: restrictions?.results?.[0]?.n ?? null,
      csrf: "same-origin Origin required for mutations (existing platform policy)",
      note: "critical mutations require explicit reason and are audited",
    });
  }

  if (path === `${base}/audit` && method === "GET") {
    const mine = url.searchParams.get("actor") === "me";
    if (!mine && (r = denied("audit.view"))) return r;
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const q = text(url.searchParams.get("q")).slice(0, 80);
    const clauses = [], binds = [];
    if (mine) { clauses.push("a.actor_id=?"); binds.push(admin.userId); }
    if (q) { clauses.push("(instr(lower(a.action),lower(?))>0 OR instr(lower(a.target_id),lower(?))>0 OR instr(lower(u.name),lower(?))>0)"); binds.push(q, q, q); }
    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const { results } = await db.prepare(`SELECT a.id,a.actor_id actorId,u.name actorName,a.action,a.target_id targetId,a.detail,a.reason,a.created_at createdAt
      FROM admin_audit a LEFT JOIN users u ON u.id=a.actor_id ${where} ORDER BY a.created_at DESC LIMIT 100 OFFSET ?`).bind(...binds, (page - 1) * 100).all();
    return json({ audit: results, page });
  }

  if (path === `${base}/backups` && method === "GET") {
    if ((r = denied("backups.view"))) return r;
    const { results } = await db.prepare("SELECT id,label,size_bytes sizeBytes,sha256,status,note,recorded_by recordedBy,created_at createdAt FROM admin_backups ORDER BY created_at DESC LIMIT 50").all();
    return json({ backups: results, restoreNote: "restore is an operator procedure with wrangler/D1 export; no one-click production restore is performed from the browser" });
  }
  if (path === `${base}/backups` && method === "POST") {
    if ((r = denied("backups.edit"))) return r;
    const input = await read();
    const label = text(input?.label).slice(0, 120), sha = text(input?.sha256).toLowerCase();
    if (!label || !/^[0-9a-f]{64}$/.test(sha) || !whole(input?.sizeBytes, 0, 10000000000) || !["recorded", "verified", "failed"].includes(input?.status)) return fail("invalid", 400);
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO admin_backups(id,label,size_bytes,sha256,status,note,recorded_by,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(id, label, input.sizeBytes, sha, input.status, text(input.note).slice(0, 500), admin.userId, now).run();
    await audit(db, admin.userId, "record_backup", id, now, label, text(input.note));
    return json({ id }, 201);
  }

  if (path === `${base}/settings` && method === "GET") {
    if ((r = denied("settings.view"))) return r;
    const { results } = await db.prepare("SELECT key,value FROM admin_settings").all();
    return json({ settings: Object.fromEntries(results.map((x) => [x.key, x.value])) });
  }
  if (path === `${base}/settings` && method === "PUT") {
    if ((r = denied("settings.edit"))) return r;
    const input = await read();
    const settings = input?.settings && typeof input.settings === "object" ? input.settings : {};
    const allowed = ["platform_name", "contact_email", "announcement", "registration_open", "maintenance_global"];
    for (const [key, value] of Object.entries(settings)) {
      if (!allowed.includes(key) || typeof value !== "string" || value.length > 2000) return fail("invalid", 400);
      if (key === "registration_open" && !["0", "1"].includes(value)) return fail("invalid", 400);
      if (key === "maintenance_global" && !["0", "1"].includes(value)) return fail("invalid", 400);
      await db.prepare("INSERT INTO admin_settings(key,value,updated_by,updated_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
        .bind(key, value, admin.userId, now).run();
      await audit(db, admin.userId, "set_setting", key, now, value.slice(0, 120), null);
    }
    return json({ ok: true });
  }

  if (path === `${base}/support` && method === "GET") {
    if ((r = denied("support.view"))) return r;
    const { results } = await db.prepare("SELECT id,subject,body,created_at createdAt,user_id userId FROM support_requests WHERE closed_at IS NULL ORDER BY created_at LIMIT 50").all();
    return json({ requests: results });
  }
  const supportMatch = path.match(/^\/api\/v1\/admin\/cabinet\/support\/([0-9a-f-]{36})\/close$/);
  if (supportMatch && method === "POST") {
    if ((r = denied("support.edit"))) return r;
    const result = await db.prepare("UPDATE support_requests SET closed_at=? WHERE id=? AND closed_at IS NULL RETURNING id").bind(now, supportMatch[1]).first();
    if (!result) return fail("missing", 404);
    await audit(db, admin.userId, "close_support", supportMatch[1], now, null, text((await read().catch(() => ({})))?.reason));
    return json({ ok: true });
  }

  return fail("missing", 404);
}
