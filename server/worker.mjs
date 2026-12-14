import { accountMailLocale, accountMailMessage } from "./mail/account-message.mjs";
import { accountAge, ageOnDate } from "./age.mjs";
import { adminCenterRoute } from "./admin-center.mjs";
import { juniorRoute, registrationAgeError } from "./junior.mjs";
import { socialRoute } from "./social.mjs";
import { arenaRoute } from "./arena.mjs";
import { ecoRoute } from "./eco.mjs";
import { coachRoute } from "./coach.mjs";
import { roomCenterRoute } from "./room.mjs";
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// ../../iron-force/server/http.ts
var json = /* @__PURE__ */ __name((body, status = 200, headers = {}) => Response.json(body, {
  status,
  headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow", ...headers }
}), "json");
var fail = /* @__PURE__ */ __name((error, status) => json({ error }, status), "fail");
var text = /* @__PURE__ */ __name((value) => typeof value === "string" ? value.trim() : "", "text");
var day = /* @__PURE__ */ __name((value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value, "day");
var whole = /* @__PURE__ */ __name((value, min, max) => typeof value === "number" && Number.isInteger(value) && value >= min && value <= max, "whole");

// ../../iron-force/server/mobile.ts
var encoder = new TextEncoder();
var hex = /* @__PURE__ */ __name((bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(""), "hex");
var digest = /* @__PURE__ */ __name(async (value) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))), "digest");
var opaque = /* @__PURE__ */ __name((prefix) => prefix + hex(crypto.getRandomValues(new Uint8Array(32))), "opaque");
var accessPattern = /^if_a_[a-f0-9]{64}$/;
var refreshPattern = /^if_r_[a-f0-9]{64}$/;
var accessSeconds = 900;
var refreshSeconds = 30 * 86400;
var active = "revoked_at IS NULL AND expires_at>? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=mobile_sessions.user_id)";
async function mobileAccount(db, authorization) {
  const token = authorization.match(/^Bearer (if_a_[a-f0-9]{64})$/i)?.[1] ?? "";
  if (!accessPattern.test(token)) return null;
  return db.prepare(`SELECT u.id,u.name,u.email,u.role FROM mobile_sessions m JOIN users u ON u.id=m.user_id
    WHERE m.access_hash=? AND m.access_expires_at>? AND m.expires_at>? AND m.revoked_at IS NULL
    AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=u.id)
    AND NOT EXISTS(SELECT 1 FROM admin_restrictions WHERE user_id=u.id AND expires_at>?)`).bind(await digest(token), Date.now(), Date.now(), Date.now()).first();
}
__name(mobileAccount, "mobileAccount");
var envelope = /* @__PURE__ */ __name((accessToken, refreshToken, refreshExpiry) => ({
  tokenType: "Bearer",
  accessToken,
  accessExpiresIn: accessSeconds,
  refreshToken,
  refreshExpiresAt: refreshExpiry
}), "envelope");
async function mobileLogin(db, account, device, authorizedHash) {
  if (!device || device.length > 80) return fail("invalid", 400);
  const now = Date.now(), expiry = now + refreshSeconds * 1e3, id = crypto.randomUUID();
  const access = opaque("if_a_"), refresh = opaque("if_r_");
  const [created] = await db.batch([
    db.prepare(`INSERT INTO mobile_sessions (id,user_id,device,access_hash,refresh_hash,access_expires_at,expires_at,last_used_at)
      SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=?) AND EXISTS(SELECT 1 FROM users WHERE id=? AND password_hash=?)`).bind(id, account.id, device, await digest(access), await digest(refresh), now + accessSeconds * 1e3, expiry, now, account.id, account.id, authorizedHash),
    db.prepare("DELETE FROM mobile_sessions WHERE expires_at<=?").bind(now)
  ]);
  return created.meta.changes ? json({ account, sessionId: id, ...envelope(access, refresh, expiry) }) : fail("credentials", 401);
}
__name(mobileLogin, "mobileLogin");
async function mobileRefresh(db, input) {
  const value = text(input.refreshToken);
  if (!refreshPattern.test(value)) return fail("invalid", 400);
  const hash = await digest(value);
  const now = Date.now(), access = opaque("if_a_"), refresh = opaque("if_r_");
  const [, , next] = await db.batch([
    db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE revoked_at IS NULL AND id=(SELECT session_id FROM mobile_used_refresh WHERE hash=?)").bind(now, hash),
    db.prepare(`INSERT INTO mobile_used_refresh SELECT refresh_hash,id FROM mobile_sessions WHERE refresh_hash=? AND ${active}`).bind(hash, now),
    db.prepare(`UPDATE mobile_sessions SET access_hash=?,refresh_hash=?,access_expires_at=MIN(?,expires_at),last_used_at=?
      WHERE refresh_hash=? AND ${active} RETURNING id,user_id,expires_at`).bind(await digest(access), await digest(refresh), now + accessSeconds * 1e3, now, hash, now)
  ]);
  const row = next.results[0];
  if (!row) return fail("credentials", 401);
  if (await tombstoned(db, row.user_id)) { await hardDeleteAccount(db, row.user_id).catch(() => null); return fail("credentials", 401); }
  return json({
    sessionId: row.id,
    ...envelope(access, refresh, row.expires_at),
    accessExpiresIn: Math.max(0, Math.min(accessSeconds, Math.floor((row.expires_at - now) / 1e3)))
  });
}
__name(mobileRefresh, "mobileRefresh");
async function mobileLogout(db, input) {
  const value = text(input.refreshToken);
  if (!refreshPattern.test(value)) return fail("invalid", 400);
  const hash = await digest(value);
  await db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE revoked_at IS NULL AND (refresh_hash=? OR id=(SELECT session_id FROM mobile_used_refresh WHERE hash=?))").bind(Date.now(), hash, hash).run();
  return json({ ok: true });
}
__name(mobileLogout, "mobileLogout");
async function mobileDevices(db, account, path, method) {
  if (path === "/api/v1/auth/devices" && method === "GET") {
    const { results } = await db.prepare("SELECT id,device,expires_at,last_used_at FROM mobile_sessions WHERE user_id=? AND revoked_at IS NULL AND expires_at>? ORDER BY last_used_at DESC,id").bind(account.id, Date.now()).all();
    return json({ devices: results });
  }
  const id = path.match(/^\/api\/v1\/auth\/devices\/([a-f0-9-]{36})$/)?.[1];
  if (id && method === "DELETE") {
    const result = await db.prepare("UPDATE mobile_sessions SET revoked_at=COALESCE(revoked_at,?) WHERE id=? AND user_id=?").bind(Date.now(), id, account.id).run();
    return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  return fail("missing", 404);
}
__name(mobileDevices, "mobileDevices");

// ../../iron-force/server/room-operations.ts
async function roomOperations({ db, account, path, method, read }) {
  const route = path.match(/^\/api\/v1\/rooms\/([a-f0-9-]{36})\/(roster|schedule|invite|consent|progress)(?:\/([a-f0-9-]{36})(?:\/attendance(?:\/([a-f0-9-]{36}))?)?)?$/);
  if (!route) return;
  if (!account) return fail("unauthorized", 401);
  const [, room, action, session, member] = route;
  const attendance = path.includes("/attendance");
  const user = account.id, now = Date.now();
  const owner = await db.prepare("SELECT owner_id FROM rooms WHERE id=?").bind(room).first();
  if (!owner) return fail("missing", 404);
  const owns = owner.owner_id === user;
  const membership = await db.prepare("SELECT 1 FROM room_members WHERE room_id=? AND user_id=?").bind(room, user).first();
  if (!owns && !membership) return fail("missing", 404);
  if (action === "invite" && method === "PUT" && !session) {
    if (!owns) return fail("role", 403);
    const invite = hex(crypto.getRandomValues(new Uint8Array(16)));
    await db.prepare("UPDATE rooms SET invite=? WHERE id=? AND owner_id=?").bind(invite, room, user).run();
    return json({ invite });
  }
  if (action === "roster" && method === "GET" && !session) {
    if (!owns) return fail("role", 403);
    const { results } = await db.prepare(`SELECT u.id,u.name,u.role,c.granted_at FROM room_members m
      JOIN users u ON u.id=m.user_id LEFT JOIN room_coach_consents c ON c.room_id=m.room_id AND c.user_id=m.user_id
      WHERE m.room_id=? ORDER BY u.name,u.id LIMIT 250`).bind(room).all();
    return json({ members: results });
  }
  if (action === "consent" && !session) {
    if (account.role !== "athlete" || !membership) return fail("role", 403);
    if (method === "GET") {
      const row = await db.prepare("SELECT granted_at FROM room_coach_consents WHERE room_id=? AND user_id=?").bind(room, user).first();
      return json({ granted: !!row });
    }
    if (method === "PUT" || method === "DELETE") {
      if (method === "PUT") await db.prepare(`INSERT INTO room_coach_consents SELECT room_id,user_id,? FROM room_members
        WHERE room_id=? AND user_id=? ON CONFLICT DO NOTHING`).bind(now, room, user).run();
      else await db.prepare("DELETE FROM room_coach_consents WHERE room_id=? AND user_id=?").bind(room, user).run();
      return json({ ok: true });
    }
  }
  if (action === "progress" && method === "GET" && !session) {
    if (!owns) return fail("role", 403);
    const { results } = await db.prepare(`SELECT u.id,u.name,COUNT(w.id) sessions,COALESCE(SUM(w.minutes),0) total_minutes
      FROM room_coach_consents c JOIN users u ON u.id=c.user_id
      LEFT JOIN plan_assignments a ON a.room_id=c.room_id AND a.athlete_id=c.user_id AND a.coach_id=?
      LEFT JOIN workouts w ON w.user_id=c.user_id AND w.source_id=a.id AND w.created_at>=c.granted_at
      WHERE c.room_id=? GROUP BY u.id ORDER BY u.name,u.id LIMIT 250`).bind(user, room).all();
    return json({ athletes: results });
  }
  if (action === "schedule" && !session) {
    if (method === "GET") {
      const { results } = await db.prepare(`SELECT s.id,s.title,s.starts_at,s.duration_minutes,s.cancelled_at,a.status
        FROM room_sessions s LEFT JOIN room_attendance a ON a.session_id=s.id AND a.user_id=?
        WHERE s.room_id=? AND EXISTS(SELECT 1 FROM rooms r WHERE r.id=s.room_id AND
          (r.owner_id=? OR EXISTS (SELECT 1 FROM room_members m WHERE m.room_id=r.id AND m.user_id=?)))
        AND s.starts_at>=? ORDER BY s.starts_at,s.id LIMIT 100`).bind(user, room, user, user, now - 30 * 864e5).all();
      return json({ sessions: results });
    }
    if (method === "POST") {
      if (!owns) return fail("role", 403);
      const input = await read(), title = text(input.title);
      if (!title || title.length > 120 || !whole(input.startsAt, now, now + 365 * 864e5) || !whole(input.durationMinutes, 10, 240)) return fail("invalid", 400);
      const id = crypto.randomUUID();
      const result = await db.prepare(`INSERT INTO room_sessions (id,room_id,title,starts_at,duration_minutes)
        SELECT ?,id,?,?,? FROM rooms WHERE id=? AND owner_id=?`).bind(id, title, input.startsAt, input.durationMinutes, room, user).run();
      return result.meta.changes ? json({ id }, 201) : fail("missing", 404);
    }
  }
  if (action === "schedule" && session) {
    if (!owns) return fail("role", 403);
    if (method === "DELETE" && !attendance) {
      const result = await db.prepare("UPDATE room_sessions SET cancelled_at=COALESCE(cancelled_at,?) WHERE id=? AND room_id=? AND starts_at>?").bind(now, session, room, now).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    if (attendance && method === "GET" && !member) {
      const sessionRow = await db.prepare("SELECT 1 FROM room_sessions WHERE id=? AND room_id=?").bind(session, room).first();
      if (!sessionRow) return fail("missing", 404);
      const { results } = await db.prepare(`SELECT u.id,u.name,a.status FROM room_members m
        JOIN users u ON u.id=m.user_id LEFT JOIN room_attendance a ON a.user_id=m.user_id AND a.session_id=?
        WHERE m.room_id=? ORDER BY u.name,u.id LIMIT 250`).bind(session, room).all();
      return json({ members: results });
    }
    if (attendance && method === "PUT" && member) {
      const status = text((await read()).status);
      if (!["present", "absent", "excused"].includes(status)) return fail("invalid", 400);
      const result = await db.prepare(`INSERT INTO room_attendance SELECT s.id,m.user_id,?,?
        FROM room_sessions s JOIN room_members m ON m.room_id=s.room_id
        WHERE s.id=? AND s.room_id=? AND m.user_id=? AND s.cancelled_at IS NULL AND s.starts_at<=?
        ON CONFLICT(session_id,user_id) DO UPDATE SET status=excluded.status,recorded_at=excluded.recorded_at`).bind(status, now, session, room, member, now).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }
  return fail("missing", 404);
}
__name(roomOperations, "roomOperations");

// ../../iron-force/server/community-interaction.ts
async function communityInteraction({ db, account, path, method, read }) {
  const comments = path.match(/^\/api\/v1\/community\/posts\/([a-f0-9-]{36})\/comments(?:\/([a-f0-9-]{36})(?:\/(report))?)?$/);
  const results = path.match(/^\/api\/v1\/community\/events\/([a-f0-9-]{36})\/(result|leaderboard|reviews)(?:\/([a-f0-9-]{36}))?$/);
  if (!comments && !results) return;
  if (!account) return fail("unauthorized", 401);
  const user = account.id;
  if (comments) {
    const [, post, id, report] = comments;
    const access = `SELECT 1 FROM community_posts p LEFT JOIN rooms r ON r.id=p.room_id
      WHERE p.id=? AND p.hidden_at IS NULL AND (p.room_id IS NULL OR r.owner_id=?
      OR EXISTS(SELECT 1 FROM room_members WHERE room_id=p.room_id AND user_id=?))`;
    const keys = [post, user, user];
    if (method === "GET" && !id) {
      const [allowed, thread] = await db.batch([
        db.prepare(access).bind(...keys),
        db.prepare(`SELECT c.id,c.body,c.created_at,u.name author,(c.author_id=?) owned
          FROM community_comments c JOIN users u ON u.id=c.author_id WHERE c.post_id=? AND c.hidden_at IS NULL AND EXISTS(${access})
          ORDER BY c.created_at DESC,c.id LIMIT 100`).bind(user, post, ...keys)
      ]);
      return allowed.results.length ? json({ comments: thread.results }) : fail("missing", 404);
    }
    if (method === "POST" && !id) {
      const body = text((await read()).body);
      if (!body || body.length > 500) return fail("invalid", 400);
      const result = await db.prepare(`INSERT INTO community_comments (id,post_id,author_id,body,created_at) SELECT ?,?,?,?,? WHERE EXISTS(${access})`).bind(crypto.randomUUID(), post, user, body, Date.now(), ...keys).run();
      return result.meta.changes ? json({ ok: true }, 201) : fail("missing", 404);
    }
    if (method === "POST" && id && report) {
      const reason = text((await read()).reason);
      if (!reason || reason.length > 240) return fail("invalid", 400);
      const eligible = `SELECT c.id FROM community_comments c WHERE c.id=? AND c.post_id=? AND c.author_id<>?
        AND c.hidden_at IS NULL AND EXISTS(${access})`;
      const target = [id, post, user, ...keys];
      const [allowed] = await db.batch([
        db.prepare(eligible).bind(...target),
        db.prepare(`INSERT INTO comment_reports (comment_id,reporter_id,reason,created_at)
          SELECT id,?,?,? FROM (${eligible}) WHERE 1 ON CONFLICT DO NOTHING`).bind(user, reason, Date.now(), ...target)
      ]);
      return allowed.results.length ? json({ ok: true }) : fail("missing", 404);
    }
    if (method === "DELETE" && id && !report) {
      const result = await db.prepare(`DELETE FROM community_comments WHERE id=? AND post_id=? AND author_id=? AND EXISTS(${access})`).bind(id, post, user, ...keys).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }
  if (results) {
    const [, event, action, participant] = results;
    const detail = await db.prepare("SELECT kind,owner_id,event_day FROM community_events WHERE id=? AND archived_at IS NULL").bind(event).first();
    if (!detail) return fail("missing", 404);
    const unit = detail.kind === "arena" ? "seconds" : "grams";
    if (action === "result" && !participant) {
      if (method === "GET") {
        return json({ unit, result: await db.prepare("SELECT value,state FROM event_results WHERE event_id=? AND user_id=?").bind(event, user).first() });
      }
      if (method === "PUT") {
        const value = (await read()).value;
        if (detail.owner_id === user) return fail("role", 403);
        if (!whole(value, 1, unit === "seconds" ? 86400 : 1e8)) return fail("invalid", 400);
        if (detail.event_day > (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) return fail("invalid", 400);
        const row = await db.prepare(`INSERT INTO event_results (event_id,user_id,value,unit,submitted_at)
          SELECT e.id,m.user_id,?,?,? FROM community_events e JOIN event_entries m ON m.event_id=e.id
          WHERE e.id=? AND e.archived_at IS NULL AND m.user_id=?
          ON CONFLICT(event_id,user_id) DO UPDATE SET value=excluded.value,state='submitted',
          submitted_at=excluded.submitted_at,reviewed_at=NULL WHERE event_results.state<>'verified'`).bind(value, unit, Date.now(), event, user).run();
        return row.meta.changes ? json({ ok: true }) : fail("conflict", 409);
      }
    }
    if (action === "leaderboard" && method === "GET" && !participant) {
      const { results: rows } = await db.prepare(`SELECT u.name,r.value,DENSE_RANK() OVER(ORDER BY CASE WHEN r.unit='seconds' THEN r.value ELSE -r.value END) rank
        FROM event_results r JOIN users u ON u.id=r.user_id WHERE r.event_id=? AND r.state='verified'
        ORDER BY rank,r.reviewed_at,r.user_id LIMIT 100`).bind(event).all();
      return json({ unit, rankings: rows });
    }
    if (action === "reviews") {
      if (detail.owner_id !== user) return fail("role", 403);
      if (method === "GET" && !participant) {
        const { results: rows } = await db.prepare(`SELECT r.user_id,u.name,r.value,r.state FROM event_results r JOIN users u ON u.id=r.user_id
          WHERE r.event_id=? ORDER BY r.submitted_at,r.user_id LIMIT 250`).bind(event).all();
        return json({ unit, results: rows });
      }
      if (method === "PUT" && participant) {
        const input = await read(), state = text(input.state);
        if (!["verified", "rejected"].includes(state) || !whole(input.value, 1, 1e8)) return fail("invalid", 400);
        const row = await db.prepare(`UPDATE event_results SET state=?,reviewed_at=? WHERE event_id=? AND user_id=? AND state='submitted' AND value=?
          AND EXISTS(SELECT 1 FROM community_events WHERE id=? AND owner_id=? AND archived_at IS NULL)`).bind(state, Date.now(), event, participant, input.value, event, user).run();
        return row.meta.changes ? json({ ok: true }) : fail("conflict", 409);
      }
    }
  }
  return fail("missing", 404);
}
__name(communityInteraction, "communityInteraction");

// ../../iron-force/src/copy.ts
var locales = ["uk", "en", "ru", "zh-Hant"];
var strings = {
  platform: ["\u041F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430", "Platform", "\u041F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430", "\u5E73\u53F0"],
  athlete: ["\u0421\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0430\u043C", "Athletes", "\u0421\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0430\u043C", "\u904B\u52D5\u54E1"],
  coach: ["\u0422\u0440\u0435\u043D\u0435\u0440\u0430\u043C", "Coaches", "\u0422\u0440\u0435\u043D\u0435\u0440\u0430\u043C", "\u6559\u7DF4"],
  community: ["\u0421\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0430", "Community", "\u0421\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E", "\u793E\u7FA4"],
  arena: ["\u0417\u043C\u0430\u0433\u0430\u043D\u043D\u044F", "Competition", "\u0421\u043E\u0440\u0435\u0432\u043D\u043E\u0432\u0430\u043D\u0438\u044F", "\u7AF6\u8CFD"],
  eco: ["\u0415\u043A\u043E\u043B\u043E\u0433\u0456\u044F", "Sustainability", "\u042D\u043A\u043E\u043B\u043E\u0433\u0438\u044F", "\u6C38\u7E8C\u767C\u5C55"],
  login: ["\u0423\u0432\u0456\u0439\u0442\u0438", "Sign in", "\u0412\u043E\u0439\u0442\u0438", "\u767B\u5165"],
  join: ["\u041F\u0440\u0438\u0454\u0434\u043D\u0430\u0442\u0438\u0441\u044F", "Join now", "\u041F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u0438\u0442\u044C\u0441\u044F", "\u7ACB\u5373\u52A0\u5165"],
  line1: ["\u0422\u0412\u041E\u042F \u0421\u0418\u041B\u0410.", "YOUR STRENGTH.", "\u0422\u0412\u041E\u042F \u0421\u0418\u041B\u0410.", "\u4F60\u7684\u529B\u91CF\u3002"],
  line2: ["\u0422\u0412\u041E\u0407 \u041F\u0420\u0410\u0412\u0418\u041B\u0410.", "YOUR RULES.", "\u0422\u0412\u041E\u0418 \u041F\u0420\u0410\u0412\u0418\u041B\u0410.", "\u4F60\u7684\u898F\u5247\u3002"],
  line3: ["\u0422\u0412\u041E\u042F \u041F\u0415\u0420\u0415\u041C\u041E\u0413\u0410.", "YOUR VICTORY.", "\u0422\u0412\u041E\u042F \u041F\u041E\u0411\u0415\u0414\u0410.", "\u4F60\u7684\u52DD\u5229\u3002"],
  hero: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F, \u0430\u043D\u0430\u043B\u0456\u0442\u0438\u043A\u0430 \u0442\u0430 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0430 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0430. \u0423\u0441\u0435, \u0449\u043E\u0431 \u0441\u0442\u0430\u0442\u0438 \u0441\u0438\u043B\u044C\u043D\u0456\u0448\u0438\u043C\u0438 \u043D\u0430 \u0432\u043B\u0430\u0441\u043D\u0438\u0445 \u0443\u043C\u043E\u0432\u0430\u0445.", "Training, analytics, and a sporting community. Everything you need to get stronger on your terms.", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438, \u0430\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430 \u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E. \u0412\u0441\u0451, \u0447\u0442\u043E\u0431\u044B \u0441\u0442\u0430\u0442\u044C \u0441\u0438\u043B\u044C\u043D\u0435\u0435 \u043D\u0430 \u0441\u0432\u043E\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445.", "\u8A13\u7DF4\u3001\u6578\u64DA\u5206\u6790\u8207\u904B\u52D5\u793E\u7FA4\u3002\u4F9D\u7167\u81EA\u5DF1\u7684\u6B65\u8ABF\u8B8A\u5F97\u66F4\u5F37\u3002"],
  start: ["\u041F\u043E\u0447\u0430\u0442\u0438 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F", "Start training", "\u041D\u0430\u0447\u0430\u0442\u044C \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0443", "\u958B\u59CB\u8A13\u7DF4"],
  iCoach: ["\u042F \u0442\u0440\u0435\u043D\u0435\u0440", "I\u2019m a coach", "\u042F \u0442\u0440\u0435\u043D\u0435\u0440", "\u6211\u662F\u6559\u7DF4"],
  explore: ["\u0414\u043E\u0441\u043B\u0456\u0434\u0438\u0442\u0438 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0443", "Explore the platform", "\u0418\u0437\u0443\u0447\u0438\u0442\u044C \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0443", "\u63A2\u7D22\u5E73\u53F0"],
  ecosystem: ["\u0415\u041A\u041E\u0421\u0418\u0421\u0422\u0415\u041C\u0410 IRON FORCE", "THE IRON FORCE ECOSYSTEM", "\u042D\u041A\u041E\u0421\u0418\u0421\u0422\u0415\u041C\u0410 IRON FORCE", "IRON FORCE \u751F\u614B\u7CFB"],
  all: ["\u0423\u0441\u0435 \u0434\u043B\u044F \u0442\u0432\u043E\u0433\u043E \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0443", "Built for your progress", "\u0412\u0441\u0451 \u0434\u043B\u044F \u0442\u0432\u043E\u0435\u0433\u043E \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441\u0430", "\u70BA\u4F60\u7684\u9032\u6B65\u800C\u6253\u9020"],
  available: ["\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E", "Available", "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E", "\u5DF2\u958B\u653E"],
  planned: ["\u0417\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u043E", "Planned", "\u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u043E", "\u898F\u5283\u4E2D"],
  ai: ["\u041F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u0456 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0456\u0457 \u0437 \u0443\u0440\u0430\u0445\u0443\u0432\u0430\u043D\u043D\u044F\u043C \u0442\u0432\u043E\u0457\u0445 \u0446\u0456\u043B\u0435\u0439.", "Personal sporting guidance tailored to your goals.", "\u041F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u0440\u0435\u043A\u043E\u043C\u0435\u043D\u0434\u0430\u0446\u0438\u0438 \u0441 \u0443\u0447\u0451\u0442\u043E\u043C \u0442\u0432\u043E\u0438\u0445 \u0446\u0435\u043B\u0435\u0439.", "\u4F9D\u64DA\u4F60\u7684\u76EE\u6A19\u63D0\u4F9B\u500B\u4EBA\u5316\u904B\u52D5\u5EFA\u8B70\u3002"],

  log: ["\u0417\u0430\u043F\u0438\u0441\u0443\u0439 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u0442\u0430 \u0432\u0456\u0434\u0441\u0442\u0435\u0436\u0443\u0439 \u0457\u0445 \u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C.", "Log your workouts and track training time.", "\u0417\u0430\u043F\u0438\u0441\u044B\u0432\u0430\u0439 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0438 \u043E\u0442\u0441\u043B\u0435\u0436\u0438\u0432\u0430\u0439 \u0438\u0445 \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C.", "\u8A18\u9304\u8A13\u7DF4\u4E26\u8FFD\u8E64\u904B\u52D5\u6642\u9593\u3002"],
  coachText: ["\u0420\u043E\u0431\u043E\u0447\u0438\u0439 \u043F\u0440\u043E\u0441\u0442\u0456\u0440 \u0434\u043B\u044F \u0432\u0435\u0434\u0435\u043D\u043D\u044F \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0456\u0432 \u0456 \u043F\u0440\u043E\u0433\u0440\u0430\u043C.", "A workspace for managing athletes and programs.", "\u0420\u0430\u0431\u043E\u0447\u0435\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0434\u043B\u044F \u0432\u0435\u0434\u0435\u043D\u0438\u044F \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u043E\u0432 \u0438 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C.", "\u7BA1\u7406\u904B\u52D5\u54E1\u8207\u8A13\u7DF4\u8A08\u756B\u7684\u5DE5\u4F5C\u5340\u3002"],
  room: ["\u041F\u0440\u0438\u0432\u0430\u0442\u043D\u0456 \u0442\u0440\u0435\u043D\u0435\u0440\u0441\u044C\u043A\u0456 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0438.", "Private coaching communities.", "\u0417\u0430\u043A\u0440\u044B\u0442\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430 \u0442\u0440\u0435\u043D\u0435\u0440\u043E\u0432.", "\u79C1\u4EBA\u6559\u7DF4\u793E\u7FA4\u3002"],
  social: ["IRON SOCIAL \u2014 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0430 \u0441\u043e\u0446\u0456\u0430\u043b\u044c\u043d\u0430 \u043c\u0435\u0440\u0435\u0436\u0430 \u0434\u043b\u044f \u0441\u043f\u043e\u0440\u0442\u0441\u043c\u0435\u043d\u0456\u0432 \u0456 \u0442\u0440\u0435\u043d\u0435\u0440\u0456\u0432. \u0421\u043f\u0456\u043b\u043a\u0443\u0432\u0430\u043d\u043d\u044f, \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0456 \u043f\u0443\u0431\u043b\u0456\u043a\u0430\u0446\u0456\u0457, \u0434\u043e\u0441\u044f\u0433\u043d\u0435\u043d\u043d\u044f, \u043f\u043e\u0448\u0443\u043a \u043e\u0434\u043d\u043e\u0434\u0443\u043c\u0446\u0456\u0432, \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u0456 \u043f\u043e\u0432\u0456\u0434\u043e\u043c\u043b\u0435\u043d\u043d\u044f \u0442\u0430 \u0440\u043e\u0437\u0432\u0438\u0442\u043e\u043a \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u043e\u0457 \u0441\u043f\u0456\u043b\u044c\u043d\u043e\u0442\u0438", "IRON SOCIAL \u2014 a sports social network for athletes and coaches. Communication, sports posts, achievements, finding like-minded people, personal messages and a growing sports community.", "IRON SOCIAL \u2014 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0430\u044f \u0441\u043e\u0446\u0438\u0430\u043b\u044c\u043d\u0430\u044f \u0441\u0435\u0442\u044c \u0434\u043b\u044f \u0441\u043f\u043e\u0440\u0442\u0441\u043c\u0435\u043d\u043e\u0432 \u0438 \u0442\u0440\u0435\u043d\u0435\u0440\u043e\u0432. \u041e\u0431\u0449\u0435\u043d\u0438\u0435, \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u044b\u0435 \u043f\u0443\u0431\u043b\u0438\u043a\u0430\u0446\u0438\u0438, \u0434\u043e\u0441\u0442\u0438\u0436\u0435\u043d\u0438\u044f, \u043f\u043e\u0438\u0441\u043a \u0435\u0434\u0438\u043d\u043e\u043c\u044b\u0448\u043b\u0435\u043d\u043d\u0438\u043a\u043e\u0432, \u043b\u0438\u0447\u043d\u044b\u0435 \u0441\u043e\u043e\u0431\u0449\u0435\u043d\u0438\u044f \u0438 \u0440\u0430\u0437\u0432\u0438\u0442\u0438\u0435 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u043e\u0433\u043e \u0441\u043e\u043e\u0431\u0449\u0435\u0441\u0442\u0432\u0430", "IRON SOCIAL \u2014 \u9ad4\u80b2\u793e\u4ea4\u7db2\u8def\uff0c\u9023\u7d50\u904b\u52d5\u54e1\u8207\u6559\u7df4\u3002\u6e9d\u901a\u3001\u9ad4\u80b2\u8cbc\u6587\u3001\u6210\u5c31\u3001\u5c0b\u627e\u5fd7\u540c\u9053\u5408\u8005\u3001\u500b\u4eba\u8a0a\u606f\u8207\u9ad4\u80b2\u793e\u7fa4\u767c\u5c55"],
  socialFull: ["\u041f\u043e\u0432\u043d\u043e\u0446\u0456\u043d\u043d\u0430 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0430 \u0441\u043e\u0446\u0456\u0430\u043b\u044c\u043d\u0430 \u043c\u0435\u0440\u0435\u0436\u0430", "Full sports social network", "\u041f\u043e\u043b\u043d\u043e\u0446\u0435\u043d\u043d\u0430\u044f \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0430\u044f \u0441\u043e\u0446\u0438\u0430\u043b\u044c\u043d\u0430\u044f \u0441\u0435\u0442\u044c", "\u5b8c\u6574\u7684\u9ad4\u80b2\u793e\u4ea4\u7db2\u8def"], socialSlogan: ["\u0422\u0432\u043e\u044f \u0441\u0438\u043b\u0430 \u043e\u0431\u2019\u0454\u0434\u043d\u0443\u0454", "Your strength unites", "\u0422\u0432\u043e\u044f \u0441\u0438\u043b\u0430 \u043e\u0431\u044a\u0435\u0434\u0438\u043d\u044f\u0435\u0442", "\u4f60\u7684\u529b\u91cf\u51dd\u805a\u4eba\u5fc3"], arenaFull:["\u041f\u043e\u0432\u043d\u043e\u0446\u0456\u043d\u043d\u0430 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0430 \u0437\u043c\u0430\u0433\u0430\u043b\u044c\u043d\u0430 \u043f\u043b\u0430\u0442\u0444\u043e\u0440\u043c\u0430","Full sports competition platform","\u041f\u043e\u043b\u043d\u043e\u0446\u0435\u043d\u043d\u0430\u044f \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0430\u044f \u0441\u043e\u0440\u0435\u0432\u043d\u043e\u0432\u0430\u0442\u0435\u043b\u044c\u043d\u0430\u044f \u043f\u043b\u0430\u0442\u0444\u043e\u0440\u043c\u0430","\u5b8c\u6574\u9ad4\u80b2\u7af6\u8cfd\u5e73\u53f0"],arenaSlogan:["\u0422\u0432\u043e\u044f \u0441\u0438\u043b\u0430. \u0422\u0432\u043e\u0457 \u043f\u0440\u0430\u0432\u0438\u043b\u0430. \u0422\u0432\u043e\u044f \u043f\u0435\u0440\u0435\u043c\u043e\u0433\u0430","Your strength. Your rules. Your victory","\u0422\u0432\u043e\u044f \u0441\u0438\u043b\u0430. \u0422\u0432\u043e\u0438 \u043f\u0440\u0430\u0432\u0438\u043b\u0430. \u0422\u0432\u043e\u044f \u043f\u043e\u0431\u0435\u0434\u0430","\u4f60\u7684\u529b\u91cf\u3002\u4f60\u7684\u898f\u5247\u3002\u4f60\u7684\u52dd\u5229"],arenaText:["IRON ARENA \u2014 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0456 \u0437\u043c\u0430\u0433\u0430\u043d\u043d\u044f, \u0442\u0443\u0440\u043d\u0456\u0440\u0438, \u043c\u0430\u0440\u0430\u0444\u043e\u043d\u0438, \u0456\u043d\u0434\u0438\u0432\u0456\u0434\u0443\u0430\u043b\u044c\u043d\u0456 \u0442\u0430 \u043a\u043e\u043c\u0430\u043d\u0434\u043d\u0456 \u0432\u0438\u043a\u043b\u0438\u043a\u0438. \u0411\u0435\u0440\u0438 \u0443\u0447\u0430\u0441\u0442\u044c, \u043f\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0443\u0439 \u0440\u0435\u0437\u0443\u043b\u044c\u0442\u0430\u0442\u0438, \u0432\u0441\u0442\u0430\u043d\u043e\u0432\u043b\u044e\u0439 \u0440\u0435\u043a\u043e\u0440\u0434\u0438 \u0442\u0430 \u0437\u0434\u043e\u0431\u0443\u0432\u0430\u0439 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0456 \u0434\u043e\u0441\u044f\u0433\u043d\u0435\u043d\u043d\u044f","IRON ARENA \u2014 sports competitions, tournaments, marathons, individual and team challenges. Take part, verify results, set records and earn sports achievements","IRON ARENA \u2014 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u044b\u0435 \u0441\u043e\u0440\u0435\u0432\u043d\u043e\u0432\u0430\u043d\u0438\u044f, \u0442\u0443\u0440\u043d\u0438\u0440\u044b, \u043c\u0430\u0440\u0430\u0444\u043e\u043d\u044b, \u0438\u043d\u0434\u0438\u0432\u0438\u0434\u0443\u0430\u043b\u044c\u043d\u044b\u0435 \u0438 \u043a\u043e\u043c\u0430\u043d\u0434\u043d\u044b\u0435 \u0432\u044b\u0437\u043e\u0432\u044b. \u0423\u0447\u0430\u0441\u0442\u0432\u0443\u0439, \u043f\u043e\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0439 \u0440\u0435\u0437\u0443\u043b\u044c\u0442\u0430\u0442\u044b, \u0443\u0441\u0442\u0430\u043d\u0430\u0432\u043b\u0438\u0432\u0430\u0439 \u0440\u0435\u043a\u043e\u0440\u0434\u044b \u0438 \u043f\u043e\u043b\u0443\u0447\u0430\u0439 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u044b\u0435 \u0434\u043e\u0441\u0442\u0438\u0436\u0435\u043d\u0438\u044f","IRON ARENA \u2014 \u9ad4\u80b2\u7af6\u8cfd\u3001\u9326\u6a19\u8cfd\u3001\u99ac\u62c9\u677e\u3001\u500b\u4eba\u8207\u5718\u9ad4\u6311\u6230\u3002\u53c3\u8207\u3001\u9a57\u8b49\u6210\u7e3e\u3001\u5275\u4e0b\u7d00\u9304\u4e26\u7372\u5f97\u9ad4\u80b2\u6210\u5c31"],
  ecoText: ["\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0456\u043D\u0456\u0446\u0456\u0430\u0442\u0438\u0432\u0438 \u0434\u043B\u044F \u0434\u043E\u0432\u043A\u0456\u043B\u043B\u044F.", "Sports initiatives for the environment.", "\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u044B \u0434\u043B\u044F \u043E\u043A\u0440\u0443\u0436\u0430\u044E\u0449\u0435\u0439 \u0441\u0440\u0435\u0434\u044B.", "\u7D50\u5408\u904B\u52D5\u8207\u74B0\u5883\u4FDD\u8B77\u7684\u5021\u8B70\u3002"],
  zero: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u0431\u0435\u0437 \u043E\u0431\u043B\u0430\u0434\u043D\u0430\u043D\u043D\u044F.", "Training without equipment.", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0431\u0435\u0437 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044F.", "\u7121\u5668\u6750\u8A13\u7DF4\u3002"],
  will: ["\u0414\u0438\u0441\u0446\u0438\u043F\u043B\u0456\u043D\u0430 \u0442\u0430 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0437\u0432\u0438\u0447\u043A\u0438.", "Discipline and sporting habits.", "\u0414\u0438\u0441\u0446\u0438\u043F\u043B\u0438\u043D\u0430 \u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438.", "\u57F9\u990A\u81EA\u5F8B\u8207\u904B\u52D5\u7FD2\u6163\u3002"],
  android: ["Застосунок IRON FORCE 1.0.0 для Android уже доступний.", "The IRON FORCE 1.0.0 Android app is now available.", "Приложение IRON FORCE 1.0.0 для Android уже доступно.", "IRON FORCE 1.0.0 Android 應用程式現已推出。"],
  account: ["\u041A\u0430\u0431\u0456\u043D\u0435\u0442", "Dashboard", "\u041A\u0430\u0431\u0438\u043D\u0435\u0442", "\u63A7\u5236\u53F0"],
  name: ["\u0406\u043C\u2019\u044F", "Name", "\u0418\u043C\u044F", "\u59D3\u540D"],
  email: ["\u0415\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0430 \u043F\u043E\u0448\u0442\u0430", "Email", "\u042D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0430\u044F \u043F\u043E\u0447\u0442\u0430", "\u96FB\u5B50\u90F5\u4EF6"],
  password: ["\u041F\u0430\u0440\u043E\u043B\u044C (\u0432\u0456\u0434 12 \u0441\u0438\u043C\u0432\u043E\u043B\u0456\u0432)", "Password (12 characters minimum)", "\u041F\u0430\u0440\u043E\u043B\u044C (\u043E\u0442 12 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432)", "\u5BC6\u78BC\uFF08\u81F3\u5C11 12 \u500B\u5B57\u5143\uFF09"],
  role: ["\u0420\u043E\u043B\u044C", "Role", "\u0420\u043E\u043B\u044C", "\u89D2\u8272"],
  sportsperson: ["\u0421\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D", "Athlete", "\u0421\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D", "\u904B\u52D5\u54E1"],
  trainer: ["\u0422\u0440\u0435\u043D\u0435\u0440", "Coach", "\u0422\u0440\u0435\u043D\u0435\u0440", "\u6559\u7DF4"],
  register: ["\u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438 \u043E\u0431\u043B\u0456\u043A\u043E\u0432\u0438\u0439 \u0437\u0430\u043F\u0438\u0441", "Create an account", "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442", "\u5EFA\u7ACB\u5E33\u865F"],
  close: ["\u0417\u0430\u043A\u0440\u0438\u0442\u0438", "Close", "\u0417\u0430\u043A\u0440\u044B\u0442\u044C", "\u95DC\u9589"],
  theme: ["\u041F\u0435\u0440\u0435\u043C\u043A\u043D\u0443\u0442\u0438 \u0442\u0435\u043C\u0443", "Toggle theme", "\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0442\u0435\u043C\u0443", "\u5207\u63DB\u4E3B\u984C"],
  language: ["\u041C\u043E\u0432\u0430", "Language", "\u042F\u0437\u044B\u043A", "\u8A9E\u8A00"],
  menu: ["\u041C\u0435\u043D\u044E", "Menu", "\u041C\u0435\u043D\u044E", "\u9078\u55AE"],
  logout: ["\u0412\u0438\u0439\u0442\u0438", "Sign out", "\u0412\u044B\u0439\u0442\u0438", "\u767B\u51FA"],
  home: ["\u041D\u0430 \u0433\u043E\u043B\u043E\u0432\u043D\u0443", "Home", "\u041D\u0430 \u0433\u043B\u0430\u0432\u043D\u0443\u044E", "\u9996\u9801"],
  history: ["\u0416\u0443\u0440\u043D\u0430\u043B \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C", "Training log", "\u0416\u0443\u0440\u043D\u0430\u043B \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A", "\u8A13\u7DF4\u65E5\u8A8C"],
  add: ["\u0417\u0430\u043F\u0438\u0441\u0430\u0442\u0438 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F", "Log a workout", "\u0417\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0443", "\u8A18\u9304\u8A13\u7DF4"],
  title: ["\u041D\u0430\u0437\u0432\u0430 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F", "Workout name", "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438", "\u8A13\u7DF4\u540D\u7A31"],
  minutes: ["\u0425\u0432\u0438\u043B\u0438\u043D\u0438", "Minutes", "\u041C\u0438\u043D\u0443\u0442\u044B", "\u5206\u9418"],
  date: ["\u0414\u0430\u0442\u0430", "Date", "\u0414\u0430\u0442\u0430", "\u65E5\u671F"],
  save: ["\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438", "Save", "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C", "\u5132\u5B58"],
  remove: ["\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438", "Delete", "\u0423\u0434\u0430\u043B\u0438\u0442\u044C", "\u522A\u9664"],
  empty: ["\u0423 \u0436\u0443\u0440\u043D\u0430\u043B\u0456 \u0449\u0435 \u043D\u0435\u043C\u0430\u0454 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C.", "There are no workouts yet.", "\u0412 \u0436\u0443\u0440\u043D\u0430\u043B\u0435 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A.", "\u5C1A\u672A\u8A18\u9304\u4EFB\u4F55\u8A13\u7DF4\u3002"],
  loading: ["\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F\u2026", "Loading\u2026", "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430\u2026", "\u8F09\u5165\u4E2D\u2026"],
  credentials: ["\u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 \u043F\u043E\u0448\u0442\u0443 \u0442\u0430 \u043F\u0430\u0440\u043E\u043B\u044C.", "Check your email and password.", "\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043F\u043E\u0447\u0442\u0443 \u0438 \u043F\u0430\u0440\u043E\u043B\u044C.", "\u8ACB\u6AA2\u67E5\u60A8\u7684\u96FB\u5B50\u90F5\u4EF6\u53CA\u5BC6\u78BC\u3002"],
  invalid: ["\u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 \u0432\u0432\u0435\u0434\u0435\u043D\u0456 \u0434\u0430\u043D\u0456.", "Check the information you entered.", "\u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0432\u0432\u0435\u0434\u0451\u043D\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435.", "\u8ACB\u6AA2\u67E5\u8F38\u5165\u8CC7\u6599\u3002"],
  error: ["\u0421\u0442\u0430\u043B\u0430\u0441\u044F \u043F\u043E\u043C\u0438\u043B\u043A\u0430. \u0421\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0449\u0435 \u0440\u0430\u0437.", "Something went wrong. Try again.", "\u041F\u0440\u043E\u0438\u0437\u043E\u0448\u043B\u0430 \u043E\u0448\u0438\u0431\u043A\u0430. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.", "\u767C\u751F\u932F\u8AA4\uFF0C\u8ACB\u91CD\u8A66\u3002"],
  duplicate: ["\u0426\u044F \u0430\u0434\u0440\u0435\u0441\u0430 \u0432\u0436\u0435 \u0437\u0430\u0440\u0435\u0454\u0441\u0442\u0440\u043E\u0432\u0430\u043D\u0430.", "This email is already registered.", "\u042D\u0442\u043E\u0442 \u0430\u0434\u0440\u0435\u0441 \u0443\u0436\u0435 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D.", "\u6B64\u96FB\u5B50\u90F5\u4EF6\u5DF2\u8A3B\u518A\u3002"],
  total: ["\u041E\u0441\u0442\u0430\u043D\u043D\u0456 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F", "Recent workouts", "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438", "\u8FD1\u671F\u8A13\u7DF4"],
  time: ["\u0417\u0430\u0433\u0430\u043B\u044C\u043D\u0438\u0439 \u0447\u0430\u0441, \u0445\u0432", "Total time, min", "\u041E\u0431\u0449\u0435\u0435 \u0432\u0440\u0435\u043C\u044F, \u043C\u0438\u043D", "\u7E3D\u6642\u9593\uFF08\u5206\u9418\uFF09"],
  pricing: ["\u0422\u0430\u0440\u0438\u0444\u0438", "Pricing", "\u0422\u0430\u0440\u0438\u0444\u044B", "\u5B9A\u50F9"],
  pricingText: ["\u0422\u0430\u0440\u0438\u0444\u043D\u0456 \u043F\u043B\u0430\u043D\u0438 \u0449\u0435 \u0433\u043E\u0442\u0443\u044E\u0442\u044C\u0441\u044F.", "Pricing plans are in development.", "\u0422\u0430\u0440\u0438\u0444\u043D\u044B\u0435 \u043F\u043B\u0430\u043D\u044B \u0435\u0449\u0451 \u0433\u043E\u0442\u043E\u0432\u044F\u0442\u0441\u044F.", "\u4ED8\u8CBB\u65B9\u6848\u6B63\u5728\u898F\u5283\u4E2D\u3002"],
  confirmDelete: ["\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0446\u0435\u0439 \u0437\u0430\u043F\u0438\u0441?", "Delete this workout?", "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u044D\u0442\u0443 \u0437\u0430\u043F\u0438\u0441\u044C?", "\u522A\u9664\u9019\u7B46\u8A13\u7DF4\uFF1F"],
  newRoom: ["\u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438 \u043A\u0456\u043C\u043D\u0430\u0442\u0443", "Create a room", "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u043A\u043E\u043C\u043D\u0430\u0442\u0443", "\u5EFA\u7ACB\u623F\u9593"],
  roomName: ["\u041D\u0430\u0437\u0432\u0430 \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Room name", "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043A\u043E\u043C\u043D\u0430\u0442\u044B", "\u623F\u9593\u540D\u7A31"],
  description: ["\u041E\u043F\u0438\u0441", "Description", "\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435", "\u8AAA\u660E"],
  code: ["\u041A\u043E\u0434 \u0437\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F", "Invitation code", "\u041A\u043E\u0434 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F", "\u9080\u8ACB\u78BC"],
  joinRoom: ["\u0412\u0441\u0442\u0443\u043F\u0438\u0442\u0438 \u0434\u043E \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Join a room", "\u0412\u0441\u0442\u0443\u043F\u0438\u0442\u044C \u0432 \u043A\u043E\u043C\u043D\u0430\u0442\u0443", "\u52A0\u5165\u623F\u9593"],
  noRooms: ["\u041F\u043E\u043A\u0438 \u0449\u043E \u043D\u0435\u043C\u0430\u0454 \u043A\u0456\u043C\u043D\u0430\u0442.", "There are no rooms yet.", "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u043A\u043E\u043C\u043D\u0430\u0442.", "\u76EE\u524D\u6C92\u6709\u623F\u9593\u3002"],
  inviteError: ["\u0417\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E.", "Invitation unavailable.", "\u041F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u043E.", "\u627E\u4E0D\u5230\u9080\u8ACB\u3002"],
  zeroTitle: ["\u041A\u043E\u043B\u043E \u0434\u043B\u044F \u043F\u043E\u0447\u0430\u0442\u043A\u0456\u0432\u0446\u0456\u0432", "Beginner circuit", "\u041A\u0440\u0443\u0433 \u0434\u043B\u044F \u043D\u0430\u0447\u0438\u043D\u0430\u044E\u0449\u0438\u0445", "\u521D\u5B78\u8005\u5FAA\u74B0\u8A13\u7DF4"],
  zeroPlan: ["\u041F\u0440\u0438\u0441\u0456\u0434\u0430\u043D\u043D\u044F \xB7 \u0432\u0456\u0434\u0436\u0438\u043C\u0430\u043D\u043D\u044F \u0432\u0456\u0434 \u0441\u0442\u0456\u043D\u0438 \xB7 \u0445\u043E\u0434\u044C\u0431\u0430 \u043D\u0430 \u043C\u0456\u0441\u0446\u0456", "Squats \xB7 wall push-ups \xB7 marching in place", "\u041F\u0440\u0438\u0441\u0435\u0434\u0430\u043D\u0438\u044F \xB7 \u043E\u0442\u0436\u0438\u043C\u0430\u043D\u0438\u044F \u043E\u0442 \u0441\u0442\u0435\u043D\u044B \xB7 \u0445\u043E\u0434\u044C\u0431\u0430 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435", "\u6DF1\u8E72 \xB7 \u7246\u58C1\u4F0F\u5730\u633A\u8EAB \xB7 \u539F\u5730\u8E0F\u6B65"],
  zeroInstructions: ["\u0412\u0438\u043A\u043E\u043D\u0443\u0439 \u043A\u043E\u0436\u043D\u0443 \u0432\u043F\u0440\u0430\u0432\u0443 30 \u0441\u0435\u043A\u0443\u043D\u0434 \u0443 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E\u043C\u0443 \u0442\u0435\u043C\u043F\u0456. \u041C\u0456\u0436 \u0432\u043F\u0440\u0430\u0432\u0430\u043C\u0438 \u0432\u0456\u0434\u043F\u043E\u0447\u0438\u0432\u0430\u0439 30 \u0441\u0435\u043A\u0443\u043D\u0434. \u041E\u0434\u043D\u0435 \u043A\u043E\u043B\u043E \u0442\u0440\u0438\u0432\u0430\u0454 3 \u0445\u0432\u0438\u043B\u0438\u043D\u0438.", "Perform each exercise for 30 seconds at a comfortable pace. Rest for 30 seconds between exercises. One round takes 3 minutes.", "\u0412\u044B\u043F\u043E\u043B\u043D\u044F\u0439 \u043A\u0430\u0436\u0434\u043E\u0435 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0435 30 \u0441\u0435\u043A\u0443\u043D\u0434 \u0432 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E\u043C \u0442\u0435\u043C\u043F\u0435. \u041C\u0435\u0436\u0434\u0443 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u044F\u043C\u0438 \u043E\u0442\u0434\u044B\u0445\u0430\u0439 30 \u0441\u0435\u043A\u0443\u043D\u0434. \u041E\u0434\u0438\u043D \u043A\u0440\u0443\u0433 \u0434\u043B\u0438\u0442\u0441\u044F 3 \u043C\u0438\u043D\u0443\u0442\u044B.", "\u4EE5\u8212\u9069\u7684\u901F\u5EA6\u9032\u884C\u6BCF\u9805\u52D5\u4F5C 30 \u79D2\uFF0C\u52D5\u4F5C\u4E4B\u9593\u4F11\u606F 30 \u79D2\u3002\u6BCF\u8F2A\u5171 3 \u5206\u9418\u3002"],
  round: ["\u041A\u043E\u043B\u0430", "Rounds", "\u041A\u0440\u0443\u0433\u0438", "\u8F2A\u6578"],
  countRound: ["\u0417\u0430\u0440\u0430\u0445\u0443\u0432\u0430\u0442\u0438 \u043A\u043E\u043B\u043E", "Count a round", "\u0417\u0430\u0441\u0447\u0438\u0442\u0430\u0442\u044C \u043A\u0440\u0443\u0433", "\u8A18\u9304\u4E00\u8F2A"],
  reset: ["\u0421\u043A\u0438\u043D\u0443\u0442\u0438", "Reset", "\u0421\u0431\u0440\u043E\u0441\u0438\u0442\u044C", "\u91CD\u8A2D"],
  privateHabits: ["\u041B\u0438\u0448\u0435 \u0432\u0430\u0448 \u0430\u043A\u0430\u0443\u043D\u0442 \u043C\u0430\u0454 \u0434\u043E\u0441\u0442\u0443\u043F \u0434\u043E \u0446\u0438\u0445 \u0437\u0430\u043F\u0438\u0441\u0456\u0432.", "Only your account can access these entries.", "\u0414\u043E\u0441\u0442\u0443\u043F \u043A \u044D\u0442\u0438\u043C \u0437\u0430\u043F\u0438\u0441\u044F\u043C \u0435\u0441\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0443 \u0432\u0430\u0448\u0435\u0433\u043E \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430.", "\u53EA\u6709\u4F60\u7684\u5E33\u865F\u53EF\u4EE5\u5B58\u53D6\u9019\u4E9B\u8A18\u9304\u3002"],
  habitName: ["\u041D\u0430\u0437\u0432\u0430 \u0437\u0432\u0438\u0447\u043A\u0438", "Habit name", "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438", "\u7FD2\u6163\u540D\u7A31"],
  addHabit: ["\u0414\u043E\u0434\u0430\u0442\u0438 \u0437\u0432\u0438\u0447\u043A\u0443", "Add a habit", "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0443", "\u65B0\u589E\u7FD2\u6163"],
  habitToday: ["\u0421\u044C\u043E\u0433\u043E\u0434\u043D\u0456", "Today", "\u0421\u0435\u0433\u043E\u0434\u043D\u044F", "\u4ECA\u5929"],
  confirmHabit: ["\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0446\u044E \u0437\u0432\u0438\u0447\u043A\u0443?", "Delete this habit?", "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u044D\u0442\u0443 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0443?", "\u522A\u9664\u6B64\u7FD2\u6163\uFF1F"],
  tracker: ["\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0442\u0440\u0435\u043A\u0435\u0440", "Open tracker", "\u041E\u0442\u043A\u0440\u044B\u0442\u044C \u0442\u0440\u0435\u043A\u0435\u0440", "\u958B\u555F\u8FFD\u8E64\u5668"],
  rate: ["\u0417\u0430\u0431\u0430\u0433\u0430\u0442\u043E \u0441\u043F\u0440\u043E\u0431. \u0421\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0447\u0435\u0440\u0435\u0437 15 \u0445\u0432\u0438\u043B\u0438\u043D.", "Too many attempts. Try again in 15 minutes.", "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E \u043F\u043E\u043F\u044B\u0442\u043E\u043A. \u041F\u043E\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0447\u0435\u0440\u0435\u0437 15 \u043C\u0438\u043D\u0443\u0442.", "\u5617\u8A66\u6B21\u6578\u904E\u591A\uFF0C\u8ACB\u5728 15 \u5206\u9418\u5F8C\u518D\u8A66\u3002"],
  development: ["\u0423 \u0440\u043E\u0437\u0440\u043E\u0431\u0446\u0456", "In development", "\u0412 \u0440\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u043A\u0435", "\u958B\u767C\u4E2D"],
  partial: ["\u0411\u0430\u0437\u043E\u0432\u0456 \u0444\u0443\u043D\u043A\u0446\u0456\u0457 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0456", "Core features available", "\u041E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u0444\u0443\u043D\u043A\u0446\u0438\u0438 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B", "\u57FA\u790E\u529F\u80FD\u5DF2\u958B\u653E"],
  ecosystemIntro: ["\u0422\u0440\u0435\u043D\u0443\u0439\u0442\u0435\u0441\u044F, \u0432\u0438\u0432\u0447\u0430\u0439\u0442\u0435 \u0440\u0443\u0445 \u0456 \u0440\u043E\u0437\u0432\u0438\u0432\u0430\u0439\u0442\u0435 \u0441\u0432\u043E\u044E \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0443 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0443.", "Train, learn how you move, and grow your sporting community.", "\u0422\u0440\u0435\u043D\u0438\u0440\u0443\u0439\u0442\u0435\u0441\u044C, \u0438\u0437\u0443\u0447\u0430\u0439\u0442\u0435 \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \u0438 \u0440\u0430\u0437\u0432\u0438\u0432\u0430\u0439\u0442\u0435 \u0441\u0432\u043E\u0451 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u043E.", "\u8A13\u7DF4\u3001\u63A2\u7D22\u8EAB\u9AD4\u52D5\u4F5C\uFF0C\u4E26\u5EFA\u7ACB\u4F60\u7684\u904B\u52D5\u793E\u7FA4\u3002"],
  aiCoach: ["\u041F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u0438\u0439 AI-\u0442\u0440\u0435\u043D\u0435\u0440 \u0434\u043B\u044F \u043F\u043B\u0430\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u043D\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F \u0442\u0430 \u0430\u043D\u0430\u043B\u0456\u0437\u0443 \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0443.", "A personal AI coach for planning training load and reviewing progress.", "\u041F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0439 AI-\u0442\u0440\u0435\u043D\u0435\u0440 \u0434\u043B\u044F \u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F \u043D\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u0438 \u0430\u043D\u0430\u043B\u0438\u0437\u0430 \u043F\u0440\u043E\u0433\u0440\u0435\u0441\u0441\u0430.", "\u500B\u4EBA AI \u6559\u7DF4\uFF0C\u5354\u52A9\u898F\u5283\u8A13\u7DF4\u8CA0\u8377\u4E26\u6AA2\u8996\u9032\u5EA6\u3002"],


  athleteDetail: ["IRON ATHLETE \u2014 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u0438\u0439 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0438\u0439 \u043a\u0430\u0431\u0456\u043d\u0435\u0442 \u0434\u043b\u044f \u043f\u043b\u0430\u043d\u0443\u0432\u0430\u043d\u043d\u044f \u0442\u0430 \u0432\u0438\u043a\u043e\u043d\u0430\u043d\u043d\u044f \u0442\u0440\u0435\u043d\u0443\u0432\u0430\u043d\u044c, \u0432\u0435\u0434\u0435\u043d\u043d\u044f \u0436\u0443\u0440\u043d\u0430\u043b\u0443, \u043a\u043e\u043d\u0442\u0440\u043e\u043b\u044e \u0445\u0430\u0440\u0447\u0443\u0432\u0430\u043d\u043d\u044f, \u0430\u043d\u0430\u043b\u0456\u0437\u0443 \u043f\u0440\u043e\u0433\u0440\u0435\u0441\u0443 \u0442\u0430 \u0432\u0437\u0430\u0454\u043c\u043e\u0434\u0456\u0457 \u0437 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u0438\u043c \u0442\u0440\u0435\u043d\u0435\u0440\u043e\u043c \u0456 IRON AI", "IRON ATHLETE \u2014 your personal sports cabinet for planning and performing workouts, keeping a training log, tracking nutrition, analysing progress, and working with your coach and IRON AI", "IRON ATHLETE \u2014 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u044b\u0439 \u043a\u0430\u0431\u0438\u043d\u0435\u0442 \u0434\u043b\u044f \u043f\u043b\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u044f \u0438 \u0432\u044b\u043f\u043e\u043b\u043d\u0435\u043d\u0438\u044f \u0442\u0440\u0435\u043d\u0438\u0440\u043e\u0432\u043e\u043a, \u0432\u0435\u0434\u0435\u043d\u0438\u044f \u0436\u0443\u0440\u043d\u0430\u043b\u0430, \u043a\u043e\u043d\u0442\u0440\u043e\u043b\u044f \u043f\u0438\u0442\u0430\u043d\u0438\u044f, \u0430\u043d\u0430\u043b\u0438\u0437\u0430 \u043f\u0440\u043e\u0433\u0440\u0435\u0441\u0441\u0430 \u0438 \u0432\u0437\u0430\u0438\u043c\u043e\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044f \u0441 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u043c \u0442\u0440\u0435\u043d\u0435\u0440\u043e\u043c \u0438 IRON AI", "IRON ATHLETE \u2014 \u500b\u4eba\u904b\u52d5\u63a7\u5236\u53f0\uff1a\u898f\u5283\u8207\u57f7\u884c\u8a13\u7df4\u3001\u8a18\u9304\u65e5\u8a8c\u3001\u8ffd\u8e64\u71df\u990a\u3001\u5206\u6790\u9032\u5ea6\uff0c\u4e26\u8207\u500b\u4eba\u6559\u7df4\u53ca IRON AI \u5354\u4f5c"],

  willDetail: ["IRON WILL — персональна система розвитку сили волі, подолання шкідливих звичок, формування корисних звичок та досягнення особистих цілей. Щоденник самоконтролю, календар дисципліни, персональні досягнення, аналітика та інтелектуальна підтримка IRON AI", "IRON WILL — a personal system for building willpower, overcoming harmful habits, forming helpful habits and reaching personal goals. Self-control diary, discipline calendar, personal achievements, analytics and intelligent IRON AI support", "IRON WILL — персональная система развития силы воли, преодоления вредных привычек, формирования полезных привычек и достижения личных целей. Дневник самоконтроля, календарь дисциплины, персональные достижения, аналитика и интеллектуальная поддержка IRON AI", "IRON WILL —— 個人意志力發展系統，克服有害習慣、建立有益習慣並達成個人目標。自我控制日記、紀律行事曆、個人成就、分析與 IRON AI 智慧支援"],
  sample: ["\u041F\u0440\u0438\u043A\u043B\u0430\u0434", "Example", "\u041F\u0440\u0438\u043C\u0435\u0440", "\u7BC4\u4F8B"],
  coachFull:["\u041f\u043e\u0432\u043d\u043e\u0446\u0456\u043d\u043d\u0438\u0439 \u043f\u0440\u043e\u0444\u0435\u0441\u0456\u0439\u043d\u0438\u0439 \u043a\u0430\u0431\u0456\u043d\u0435\u0442 \u0442\u0440\u0435\u043d\u0435\u0440\u0430","Full professional coach cabinet","\u041f\u043e\u043b\u043d\u043e\u0446\u0435\u043d\u043d\u044b\u0439 \u043f\u0440\u043e\u0444\u0435\u0441\u0441\u0438\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439 \u043a\u0430\u0431\u0438\u043d\u0435\u0442 \u0442\u0440\u0435\u043d\u0435\u0440\u0430","\u5b8c\u6574\u5c08\u696d\u6559\u7df4\u5ba4"],coachSlogan:["\u0422\u0432\u0456\u0439 \u0434\u043e\u0441\u0432\u0456\u0434. \u0407\u0445\u043d\u044f \u0441\u0438\u043b\u0430. \u0421\u043f\u0456\u043b\u044c\u043d\u0430 \u043f\u0435\u0440\u0435\u043c\u043e\u0433\u0430","Your experience. Their strength. Shared victory","\u0422\u0432\u043e\u0439 \u043e\u043f\u044b\u0442. \u0418\u0445 \u0441\u0438\u043b\u0430. \u041e\u0431\u0449\u0430\u044f \u043f\u043e\u0431\u0435\u0434\u0430","\u4f60\u7684\u7d93\u9a57\u3002\u4ed6\u5011\u7684\u529b\u91cf\u3002\u5171\u540c\u7684\u52dd\u5229"],coachDetail: ["COACH CENTER \u2014 \u043f\u0440\u043e\u0444\u0435\u0441\u0456\u0439\u043d\u0438\u0439 \u0446\u0438\u0444\u0440\u043e\u0432\u0438\u0439 \u043a\u0430\u0431\u0456\u043d\u0435\u0442 \u0442\u0440\u0435\u043d\u0435\u0440\u0430 \u0434\u043b\u044f \u043a\u0435\u0440\u0443\u0432\u0430\u043d\u043d\u044f \u0441\u043f\u043e\u0440\u0442\u0441\u043c\u0435\u043d\u0430\u043c\u0438, \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u0438\u043c\u0438 \u0433\u0440\u0443\u043f\u0430\u043c\u0438, \u0442\u0440\u0435\u043d\u0443\u0432\u0430\u043b\u044c\u043d\u0438\u043c\u0438 \u043f\u0440\u043e\u0433\u0440\u0430\u043c\u0430\u043c\u0438, \u043a\u0430\u043b\u0435\u043d\u0434\u0430\u0440\u0435\u043c, \u0432\u0456\u0434\u0432\u0456\u0434\u0443\u0432\u0430\u043d\u0456\u0441\u0442\u044e, \u0430\u043d\u0430\u043b\u0456\u0442\u0438\u043a\u043e\u044e \u0442\u0430 \u0437\u0432\u0456\u0442\u043d\u0456\u0441\u0442\u044e. \u0406\u043d\u0442\u0435\u043b\u0435\u043a\u0442\u0443\u0430\u043b\u044c\u043d\u0430 \u043f\u0456\u0434\u0442\u0440\u0438\u043c\u043a\u0430 IRON AI \u0442\u0430 \u0456\u043d\u0442\u0435\u0433\u0440\u0430\u0446\u0456\u044f \u0437 \u0443\u0441\u0456\u0454\u044e \u0435\u043a\u043e\u0441\u0438\u0441\u0442\u0435\u043c\u043e\u044e IRON FORCE","COACH CENTER \u2014 a professional digital coach cabinet for managing athletes, sport groups, training programs, calendar, attendance, analytics and reporting. Intelligent IRON AI support and integration with the entire IRON FORCE ecosystem","COACH CENTER \u2014 \u043f\u0440\u043e\u0444\u0435\u0441\u0441\u0438\u043e\u043d\u0430\u043b\u044c\u043d\u044b\u0439 \u0446\u0438\u0444\u0440\u043e\u0432\u043e\u0439 \u043a\u0430\u0431\u0438\u043d\u0435\u0442 \u0442\u0440\u0435\u043d\u0435\u0440\u0430 \u0434\u043b\u044f \u0443\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u044f \u0441\u043f\u043e\u0440\u0442\u0441\u043c\u0435\u043d\u0430\u043c\u0438, \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u044b\u043c\u0438 \u0433\u0440\u0443\u043f\u043f\u0430\u043c\u0438, \u0442\u0440\u0435\u043d\u0438\u0440\u043e\u0432\u043e\u0447\u043d\u044b\u043c\u0438 \u043f\u0440\u043e\u0433\u0440\u0430\u043c\u043c\u0430\u043c\u0438, \u043a\u0430\u043b\u0435\u043d\u0434\u0430\u0440\u0451\u043c, \u043f\u043e\u0441\u0435\u0449\u0430\u0435\u043c\u043e\u0441\u0442\u044c\u044e, \u0430\u043d\u0430\u043b\u0438\u0442\u0438\u043a\u043e\u0439 \u0438 \u043e\u0442\u0447\u0451\u0442\u043d\u043e\u0441\u0442\u044c\u044e. \u0418\u043d\u0442\u0435\u043b\u043b\u0435\u043a\u0442\u0443\u0430\u043b\u044c\u043d\u0430\u044f \u043f\u043e\u0434\u0434\u0435\u0440\u0436\u043a\u0430 IRON AI \u0438 \u0438\u043d\u0442\u0435\u0433\u0440\u0430\u0446\u0438\u044f \u0441\u043e \u0432\u0441\u0435\u0439 \u044d\u043a\u043e\u0441\u0438\u0441\u0442\u0435\u043c\u043e\u0439 IRON FORCE","COACH CENTER \u2014 \u5c08\u696d\u6578\u4f4d\u6559\u7df4\u5ba4\uff0c\u7528\u65bc\u7ba1\u7406\u904b\u52d5\u54e1\u3001\u904b\u52d5\u5718\u9ad4\u3001\u8a13\u7df4\u8ab2\u7a0b\u3001\u65e5\u66c6\u3001\u51fa\u5e2d\u3001\u5206\u6790\u8207\u5831\u544a\u3002IRON AI \u667a\u6167\u652f\u63f4\uff0c\u4e26\u8207\u6574\u500b IRON FORCE \u751f\u614b\u7cfb\u7d71\u6574\u5408"],
  roomDetail: ["\u0421\u0442\u0432\u043E\u0440\u0456\u0442\u044C \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u0443 \u043A\u0456\u043C\u043D\u0430\u0442\u0443 \u0437\u0456 \u0441\u0432\u043E\u0454\u044E \u043D\u0430\u0437\u0432\u043E\u044E \u0442\u0430 \u043E\u043F\u0438\u0441\u043E\u043C. \u0423\u0447\u0430\u0441\u043D\u0438\u043A\u0438 \u0434\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u044C\u0441\u044F \u0437\u0430 \u043A\u043E\u0434\u043E\u043C.", "Create a private room with your own name and description. Members join with a code.", "\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0443\u044E \u043A\u043E\u043C\u043D\u0430\u0442\u0443 \u0441\u043E \u0441\u0432\u043E\u0438\u043C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435\u043C \u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435\u043C. \u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u043F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u044F\u044E\u0442\u0441\u044F \u043F\u043E \u043A\u043E\u0434\u0443.", "\u4EE5\u81EA\u8A02\u540D\u7A31\u8207\u4ECB\u7D39\u5EFA\u7ACB\u79C1\u4EBA\u623F\u9593\uFF0C\u6210\u54E1\u53EF\u7528\u4EE3\u78BC\u52A0\u5165\u3002"],
  roomAccess: ["\u0414\u043E \u043A\u0456\u043C\u043D\u0430\u0442", "Open rooms", "\u041A \u043A\u043E\u043C\u043D\u0430\u0442\u0430\u043C", "\u958B\u555F\u623F\u9593"],
  ecoFull:["\u041f\u043e\u0432\u043d\u043e\u0446\u0456\u043d\u043d\u0430 \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u043e-\u0435\u043a\u043e\u043b\u043e\u0433\u0456\u0447\u043d\u0430 \u043f\u043b\u0430\u0442\u0444\u043e\u0440\u043c\u0430","Full sports-and-ecology platform","\u041f\u043e\u043b\u043d\u043e\u0446\u0435\u043d\u043d\u0430\u044f \u0441\u043f\u043e\u0440\u0442\u0438\u0432\u043d\u043e-\u044d\u043a\u043e\u043b\u043e\u0433\u0438\u0447\u0435\u0441\u043a\u0430\u044f \u043f\u043b\u0430\u0442\u0444\u043e\u0440\u043c\u0430","\u5b8c\u6574\u904b\u52d5\u8207\u74b0\u4fdd\u5e73\u53f0"],ecoSlogan:["\u0421\u0438\u043b\u044c\u043d\u0435 \u0442\u0456\u043b\u043e. \u0427\u0438\u0441\u0442\u0430 \u043f\u043b\u0430\u043d\u0435\u0442\u0430. \u0421\u043f\u0456\u043b\u044c\u043d\u0435 \u043c\u0430\u0439\u0431\u0443\u0442\u043d\u0454","Strong body. Clean planet. Shared future","\u0421\u0438\u043b\u044c\u043d\u043e\u0435 \u0442\u0435\u043b\u043e. \u0427\u0438\u0441\u0442\u0430\u044f \u043f\u043b\u0430\u043d\u0435\u0442\u0430. \u041e\u0431\u0449\u0435\u0435 \u0431\u0443\u0434\u0443\u0449\u0435\u0435","\u5f37\u5065\u8eab\u9ad4\u3002\u4e7e\u6de8\u5730\u7403\u3002\u5171\u540c\u672a\u4f86"],ecoDetail:["IRON ECO \u2014 \u0435\u043a\u043e\u043b\u043e\u0433\u0456\u0447\u043d\u0438\u0439 \u043d\u0430\u043f\u0440\u044f\u043c\u043e\u043a IRON FORCE, \u0449\u043e \u043f\u043e\u0454\u0434\u043d\u0443\u0454 \u0441\u043f\u043e\u0440\u0442, \u0432\u0456\u0434\u043f\u043e\u0432\u0456\u0434\u0430\u043b\u044c\u043d\u0435 \u0441\u0442\u0430\u0432\u043b\u0435\u043d\u043d\u044f \u0434\u043e \u043f\u0440\u0438\u0440\u043e\u0434\u0438, \u0435\u043a\u043e\u043b\u043e\u0433\u0456\u0447\u043d\u0456 \u0437\u0430\u0432\u0434\u0430\u043d\u043d\u044f, \u0432\u043e\u043b\u043e\u043d\u0442\u0435\u0440\u0441\u0442\u0432\u043e, \u043a\u043e\u043c\u0430\u043d\u0434\u043d\u0456 \u0456\u043d\u0456\u0446\u0456\u0430\u0442\u0438\u0432\u0438 \u0442\u0430 \u043f\u0435\u0440\u0441\u043e\u043d\u0430\u043b\u044c\u043d\u0438\u0439 \u0432\u043d\u0435\u0441\u043e\u043a \u0443 \u043c\u0430\u0439\u0431\u0443\u0442\u043d\u0454 \u043f\u043b\u0430\u043d\u0435\u0442\u0438","IRON ECO \u2014 the environmental direction of IRON FORCE, combining sport, responsible care for nature, eco tasks, volunteering, team initiatives and a personal contribution to the planet's future","IRON ECO \u2014 \u044d\u043a\u043e\u043b\u043e\u0433\u0438\u0447\u0435\u0441\u043a\u043e\u0435 \u043d\u0430\u043f\u0440\u0430\u0432\u043b\u0435\u043d\u0438\u0435 IRON FORCE, \u043e\u0431\u044a\u0435\u0434\u0438\u043d\u044f\u044e\u0449\u0435\u0435 \u0441\u043f\u043e\u0440\u0442, \u043e\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0435\u043d\u043d\u043e\u0435 \u043e\u0442\u043d\u043e\u0448\u0435\u043d\u0438\u0435 \u043a \u043f\u0440\u0438\u0440\u043e\u0434\u0435, \u044d\u043a\u043e\u043b\u043e\u0433\u0438\u0447\u0435\u0441\u043a\u0438\u0435 \u0437\u0430\u0434\u0430\u043d\u0438\u044f, \u0432\u043e\u043b\u043e\u043d\u0442\u0451\u0440\u0441\u0442\u0432\u043e, \u043a\u043e\u043c\u0430\u043d\u0434\u043d\u044b\u0435 \u0438\u043d\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u044b \u0438 \u043b\u0438\u0447\u043d\u044b\u0439 \u0432\u043a\u043b\u0430\u0434 \u0432 \u0431\u0443\u0434\u0443\u0449\u0435\u0435 \u043f\u043b\u0430\u043d\u0435\u0442\u044b","IRON ECO \u2014 IRON FORCE \u7684\u74b0\u4fdd\u65b9\u5411\uff0c\u7d50\u5408\u904b\u52d5\u3001\u5c0d\u81ea\u7136\u8ca0\u8cac\u7684\u614b\u5ea6\u3001\u74b0\u4fdd\u4efb\u52d9\u3001\u5fd7\u9858\u670d\u52d9\u3001\u5718\u968a\u5021\u8b70\u8207\u500b\u4eba\u5c0d\u5730\u7403\u672a\u4f86\u7684\u8ca2\u737b"],
  zeroSlogan: ["\u0414\u043B\u044F \u0441\u043F\u043E\u0440\u0442\u0443 \u043D\u0435 \u043F\u043E\u0442\u0440\u0456\u0431\u0435\u043D \u0441\u043F\u043E\u0440\u0442\u0437\u0430\u043B. \u041F\u043E\u0442\u0440\u0456\u0431\u043D\u0430 \u0432\u043E\u043B\u044F.", "Sport doesn\u2019t need a gym. It takes willpower.", "\u0414\u043B\u044F \u0441\u043F\u043E\u0440\u0442\u0430 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D \u0441\u043F\u043E\u0440\u0442\u0437\u0430\u043B. \u041D\u0443\u0436\u043D\u0430 \u0432\u043E\u043B\u044F.", "\u904B\u52D5\u4E0D\u5FC5\u4E0A\u5065\u8EAB\u623F\uFF0C\u53EA\u9700\u8981\u610F\u5FD7\u529B\u3002"],
  willSlogan: ["\u041F\u0435\u0440\u0435\u043C\u043E\u0436\u0438 \u0441\u0432\u043E\u0457 \u0437\u0432\u0438\u0447\u043A\u0438. \u0421\u0442\u0430\u043D\u044C \u0441\u0438\u043B\u044C\u043D\u0456\u0448\u0438\u043C \u0437\u0430 \u0441\u0435\u0431\u0435 \u0432\u0447\u043E\u0440\u0430\u0448\u043D\u044C\u043E\u0433\u043E.", "Master your habits. Be stronger than you were yesterday.", "\u041F\u043E\u0431\u0435\u0434\u0438 \u0441\u0432\u043E\u0438 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438. \u0421\u0442\u0430\u043D\u044C \u0441\u0438\u043B\u044C\u043D\u0435\u0435 \u0441\u0435\u0431\u044F \u0432\u0447\u0435\u0440\u0430\u0448\u043D\u0435\u0433\u043E.", "\u638C\u63E1\u4F60\u7684\u7FD2\u6163\uFF0C\u8D85\u8D8A\u6628\u5929\u7684\u81EA\u5DF1\u3002"],
  androidDetail: ["IRON FORCE 1.0.0 для Android — ваші тренування, IRON AI, тренер і кімнати завжди під рукою, у тій самій екосистемі, що й на сайті.", "IRON FORCE 1.0.0 for Android — your workouts, IRON AI, coach and rooms always at hand, in the same ecosystem as the website.", "IRON FORCE 1.0.0 для Android — ваши тренировки, IRON AI, тренер и комнаты всегда под рукой, в той же экосистеме, что и на сайте.", "IRON FORCE 1.0.0 Android 版 — 您的訓練、IRON AI、教練與房間隨身相伴，與網站共用同一生態系統。"],
  androidConcept: ["Встановлення: завантажте APK, відкрийте файл і дозвольте встановлення з цього джерела, коли Android запитає. Перед встановленням звірте SHA-256 нижче з хешем завантаженого файлу.", "Install: download the APK, open the file and allow installation from this source when Android asks. Before installing, compare the SHA-256 below with the hash of your downloaded file.", "Установка: скачайте APK, откройте файл и разрешите установку из этого источника, если Android спросит. Перед установкой сверьте SHA-256 ниже с хешем скачанного файла.", "安裝：下載 APK 後開啟檔案，並在 Android 詢問時允許從此來源安裝。安裝前請將下方 SHA-256 與下載檔案的雜湊值比對。"],
  androidAlt: ["Справжній скріншот застосунку IRON FORCE для Android: головний екран зі статистикою тренувань.", "Real screenshot of the IRON FORCE Android app: home screen with training statistics.", "Настоящий скриншот приложения IRON FORCE для Android: главный экран со статистикой тренировок.", "IRON FORCE Android 應用程式的真實螢幕截圖：含訓練統計的主畫面。"],
  androidReady: ["Доступно для Android", "Available for Android", "Доступно для Android", "Android 版已推出"],
  androidMeta: ["Версія 1.0.0 · 116 146 039 байт · Android 9.0 або новіша · Реліз 13.12.2026", "Version 1.0.0 · 116,146,039 bytes · Android 9.0 or newer · Released 13.12.2026", "Версия 1.0.0 · 116 146 039 байт · Android 9.0 или новее · Релиз 13.12.2026", "版本 1.0.0 · 116146039 位元組 · Android 9.0 以上 · 發行於 2026年12月13日"],
  androidDownload: ["Завантажити IRON FORCE APK", "Download IRON FORCE APK", "Скачать IRON FORCE APK", "下載 IRON FORCE APK"],
  androidInstall: ["Встановлення: завантажте APK, відкрийте файл і дозвольте встановлення з цього джерела, коли Android запитає. Перед встановленням звірте SHA-256 нижче з хешем завантаженого файлу.", "Install: download the APK, open the file and allow installation from this source when Android asks. Before installing, compare the SHA-256 below with the hash of your downloaded file.", "Установка: скачайте APK, откройте файл и разрешите установку из этого источника, если Android спросит. Перед установкой сверьте SHA-256 ниже с хешем скачанного файла.", "安裝：下載 APK 後開啟檔案，並在 Android 詢問時允許從此來源安裝。安裝前請將下方 SHA-256 與下載檔案的雜湊值比對。"],
  androidSync: ["Один акаунт для сайту й застосунку: увійдіть у застосунку тим самим email і паролем, що й на broadsai.pp.ua. Тренування, програми та профіль синхронізуються в обидва боки, а завершені тренування без мережі потраплять на сервер після підключення.", "One account for the website and the app: sign in with the same email and password as on broadsai.pp.ua. Workouts, programs and your profile sync both ways, and workouts finished offline reach the server after you reconnect.", "Один аккаунт для сайта и приложения: войдите с тем же email и паролем, что на broadsai.pp.ua. Тренировки, программы и профиль синхронизируются в обе стороны, а завершённые без сети тренировки дойдут до сервера после подключения.", "網站與應用程式共用同一帳戶：請使用與 broadsai.pp.ua 相同的電子郵件與密碼登入。訓練、計畫與個人資料雙向同步，離線完成的訓練會在重新連線後上傳至伺服器。"],
  androidUpdate: ["Перевірка оновлень: нові версії та їхній SHA-256 публікуються на цій сторінці та в релізах GitHub. Порівняйте версію встановленого застосунку з вказаною вище — якщо вийшла новіша, завантажте її та встановіть поверх (дані збережуться).", "Checking for updates: new versions and their SHA-256 are published on this page and in GitHub releases. Compare your installed app version with the one above — if a newer one is out, download it and install over the old one (your data is preserved).", "Проверка обновлений: новые версии и их SHA-256 публикуются на этой странице и в релизах GitHub. Сравните версию установленного приложения с указанной выше — если вышла новее, скачайте её и установите поверх (данные сохранятся).", "檢查更新：新版本及其 SHA-256 會發布於此頁面與 GitHub 發行版。請將已安裝應用程式的版本與上方比對；如有新版，請下載並覆蓋安裝（資料會保留）。"],
  androidAiAlt: ["Скріншот сторінки IRON AI у застосунку Android.", "Screenshot of the IRON AI page in the Android app.", "Скриншот страницы IRON AI в приложении Android.", "Android 應用程式中 IRON AI 頁面的螢幕截圖。"],
  androidCoachAlt: ["Скріншот кабінету тренера у застосунку Android.", "Screenshot of the Coach Center in the Android app.", "Скриншот кабинета тренера в приложении Android.", "Android 應用程式中教練中心的螢幕截圖。"],
  androidRoomAlt: ["Скріншот IRON ROOM у застосунку Android.", "Screenshot of IRON ROOM in the Android app.", "Скриншот IRON ROOM в приложении Android.", "Android 應用程式中 IRON ROOM 的螢幕截圖。"],
  trainingLinks: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F", "Training", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438", "\u8A13\u7DF4"],
  legal: ["\u042E\u0440\u0438\u0434\u0438\u0447\u043D\u0430 \u0456\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0456\u044F", "Legal", "\u042E\u0440\u0438\u0434\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F", "\u6CD5\u5F8B\u8CC7\u8A0A"],
  privacy: ["\u041A\u043E\u043D\u0444\u0456\u0434\u0435\u043D\u0446\u0456\u0439\u043D\u0456\u0441\u0442\u044C", "Privacy", "\u041A\u043E\u043D\u0444\u0438\u0434\u0435\u043D\u0446\u0438\u0430\u043B\u044C\u043D\u043E\u0441\u0442\u044C", "\u96B1\u79C1"],
  terms: ["\u0423\u043C\u043E\u0432\u0438 \u043F\u0440\u0435\u0432\u2019\u044E", "Preview terms", "\u0423\u0441\u043B\u043E\u0432\u0438\u044F \u043F\u0440\u0435\u0432\u044C\u044E", "\u9810\u89BD\u689D\u6B3E"],
  privacyText: ["\u0423 \u043F\u0440\u0435\u0432\u2019\u044E \u0435\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0430 \u043F\u043E\u0448\u0442\u0430 \u0432\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u043E\u0432\u0443\u0454\u0442\u044C\u0441\u044F \u0434\u043B\u044F \u0432\u0445\u043E\u0434\u0443. \u0417\u0430\u043F\u0438\u0441\u0438 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C \u0456 \u0437\u0432\u0438\u0447\u043E\u043A \u043F\u0440\u0438\u0432\u2019\u044F\u0437\u0430\u043D\u0456 \u0434\u043E \u0430\u043A\u0430\u0443\u043D\u0442\u0430. \u0414\u0430\u043D\u0456 IRON WILL \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0456 \u043B\u0438\u0448\u0435 \u0432\u043B\u0430\u0441\u043D\u0438\u043A\u0443 \u0430\u043A\u0430\u0443\u043D\u0442\u0430. \u041F\u043E\u0432\u043D\u0430 \u043F\u043E\u043B\u0456\u0442\u0438\u043A\u0430 \u0433\u043E\u0442\u0443\u0454\u0442\u044C\u0441\u044F \u0434\u043E \u043F\u0443\u0431\u043B\u0456\u0447\u043D\u043E\u0433\u043E \u0437\u0430\u043F\u0443\u0441\u043A\u0443.", "The preview uses your email for sign-in. Workouts and habits are associated with your account. Only you can access your IRON WILL entries. The full policy is in preparation for public launch.", "\u0412 \u043F\u0440\u0435\u0432\u044C\u044E \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u0430\u044F \u043F\u043E\u0447\u0442\u0430 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442\u0441\u044F \u0434\u043B\u044F \u0432\u0445\u043E\u0434\u0430. \u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0438 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438 \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D\u044B \u043A \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0443. \u0417\u0430\u043F\u0438\u0441\u0438 IRON WILL \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0443 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430. \u041F\u043E\u043B\u043D\u0430\u044F \u043F\u043E\u043B\u0438\u0442\u0438\u043A\u0430 \u0433\u043E\u0442\u043E\u0432\u0438\u0442\u0441\u044F \u043A \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u043E\u043C\u0443 \u0437\u0430\u043F\u0443\u0441\u043A\u0443.", "\u9810\u89BD\u7248\u4F7F\u7528\u96FB\u5B50\u90F5\u4EF6\u767B\u5165\u3002\u8A13\u7DF4\u548C\u7FD2\u6163\u8A18\u9304\u8207\u5E33\u865F\u9023\u7D50\uFF0C\u53EA\u6709\u4F60\u53EF\u4EE5\u5B58\u53D6\u81EA\u5DF1\u7684 IRON WILL \u8A18\u9304\u3002\u5B8C\u6574\u653F\u7B56\u5C07\u65BC\u6B63\u5F0F\u63A8\u51FA\u524D\u6E96\u5099\u3002"],
  termsText: ["\u0426\u0435 \u0441\u0435\u0440\u0435\u0434\u043E\u0432\u0438\u0449\u0435 \u0434\u043B\u044F \u0442\u0435\u0441\u0442\u0443\u0432\u0430\u043D\u043D\u044F. \u0414\u043B\u044F \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u043A\u0438 \u0432\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u043E\u0432\u0443\u0439\u0442\u0435 \u0442\u0435\u0441\u0442\u043E\u0432\u0456 \u0434\u0430\u043D\u0456. \u0423\u043C\u043E\u0432\u0438 \u043F\u0443\u0431\u043B\u0456\u0447\u043D\u043E\u0433\u043E \u0441\u0435\u0440\u0432\u0456\u0441\u0443 \u0433\u043E\u0442\u0443\u044E\u0442\u044C\u0441\u044F.", "This is a testing environment. Use test data when trying it out. Public service terms are in preparation.", "\u042D\u0442\u043E \u0442\u0435\u0441\u0442\u043E\u0432\u0430\u044F \u0441\u0440\u0435\u0434\u0430. \u0414\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0439\u0442\u0435 \u0442\u0435\u0441\u0442\u043E\u0432\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435. \u0423\u0441\u043B\u043E\u0432\u0438\u044F \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u043E\u0433\u043E \u0441\u0435\u0440\u0432\u0438\u0441\u0430 \u0433\u043E\u0442\u043E\u0432\u044F\u0442\u0441\u044F.", "\u9019\u662F\u6E2C\u8A66\u74B0\u5883\u3002\u8A66\u7528\u6642\u8ACB\u4F7F\u7528\u6E2C\u8A66\u8CC7\u6599\u3002\u6B63\u5F0F\u670D\u52D9\u689D\u6B3E\u6B63\u5728\u5236\u5B9A\u4E2D\u3002"],
  previewLabel: ["\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0435 \u043F\u0440\u0435\u0432\u2019\u044E", "Local preview", "\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0435\u0432\u044C\u044E", "\u672C\u6A5F\u9810\u89BD"],
  coachProfile: ["\u041F\u0440\u043E\u0444\u0456\u043B\u044C \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "Coach profile", "\u041F\u0440\u043E\u0444\u0438\u043B\u044C \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "\u6559\u7DF4\u500B\u4EBA\u8CC7\u6599"],
  specialty: ["\u0421\u043F\u0435\u0446\u0456\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u044F", "Specialty", "\u0421\u043F\u0435\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u044F", "\u5C08\u9577"],
  bio: ["\u041F\u0440\u043E \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "About the coach", "\u041E \u0442\u0440\u0435\u043D\u0435\u0440\u0435", "\u95DC\u65BC\u6559\u7DF4"],
  saved: ["\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E", "Saved", "\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u043E", "\u5DF2\u5132\u5B58"],
  trainingWeek: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u0437\u0430 \u043E\u0441\u0442\u0430\u043D\u043D\u0456 7 \u0434\u043D\u0456\u0432", "Training over the last 7 days", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0437\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 7 \u0434\u043D\u0435\u0439", "\u6700\u8FD1\u4E03\u5929\u7684\u8A13\u7DF4"],
  roomAccent: ["\u041A\u043E\u043B\u0456\u0440 \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Room accent", "\u0426\u0432\u0435\u0442 \u043A\u043E\u043C\u043D\u0430\u0442\u044B", "\u623F\u9593\u4E3B\u8272"],
  orange: ["\u041F\u043E\u043C\u0430\u0440\u0430\u043D\u0447\u0435\u0432\u0438\u0439", "Orange", "\u041E\u0440\u0430\u043D\u0436\u0435\u0432\u044B\u0439", "\u6A58\u8272"],
  green: ["\u0417\u0435\u043B\u0435\u043D\u0438\u0439", "Green", "\u0417\u0435\u043B\u0451\u043D\u044B\u0439", "\u7DA0\u8272"],
  blue: ["\u0421\u0438\u043D\u0456\u0439", "Blue", "\u0421\u0438\u043D\u0438\u0439", "\u85CD\u8272"],
  athleteOnly: ["\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0456 \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0430", "Available in an athlete account", "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0435 \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0430", "\u904B\u52D5\u54E1\u5E33\u865F\u53EF\u4F7F\u7528"],
  coachOnly: ["\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0432 \u0430\u043A\u0430\u0443\u043D\u0442\u0456 \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "Available in a coach account", "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0432 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0435 \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "\u6559\u7DF4\u5E33\u865F\u53EF\u4F7F\u7528"],
  library: ["\u0411\u0456\u0431\u043B\u0456\u043E\u0442\u0435\u043A\u0430 \u0432\u043F\u0440\u0430\u0432", "Exercise library", "\u0411\u0438\u0431\u043B\u0438\u043E\u0442\u0435\u043A\u0430 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0439", "\u52D5\u4F5C\u8CC7\u6599\u5EAB"],
  allGroups: ["\u0423\u0441\u0456 \u0433\u0440\u0443\u043F\u0438", "All groups", "\u0412\u0441\u0435 \u0433\u0440\u0443\u043F\u043F\u044B", "\u6240\u6709\u808C\u7FA4"],
  bodyweight: ["\u0412\u043B\u0430\u0441\u043D\u0430 \u0432\u0430\u0433\u0430", "Bodyweight", "\u0421\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0432\u0435\u0441", "\u81EA\u9AD4\u91CD\u91CF"],
  dumbbells: ["\u0413\u0430\u043D\u0442\u0435\u043B\u0456", "Dumbbells", "\u0413\u0430\u043D\u0442\u0435\u043B\u0438", "\u555E\u9234"],
  trainingTools: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043B\u044C\u043D\u0456 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438", "Training programs", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u0447\u043D\u044B\u0435 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B", "\u8A13\u7DF4\u8A08\u756B"],
  athleteProfile: ["\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0438 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C", "Training preferences", "\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438", "\u8A13\u7DF4\u504F\u597D"],
  goal: ["\u041C\u0435\u0442\u0430", "Goal", "\u0426\u0435\u043B\u044C", "\u76EE\u6A19"],
  level: ["\u0420\u0456\u0432\u0435\u043D\u044C", "Level", "\u0423\u0440\u043E\u0432\u0435\u043D\u044C", "\u7A0B\u5EA6"],
  equipment: ["\u041E\u0431\u043B\u0430\u0434\u043D\u0430\u043D\u043D\u044F", "Equipment", "\u041E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u0435", "\u5668\u6750"],
  strength: ["\u0421\u0438\u043B\u0430", "Strength", "\u0421\u0438\u043B\u0430", "\u808C\u529B"],
  mobility: ["\u0420\u0443\u0445\u043B\u0438\u0432\u0456\u0441\u0442\u044C", "Mobility", "\u041F\u043E\u0434\u0432\u0438\u0436\u043D\u043E\u0441\u0442\u044C", "\u6D3B\u52D5\u5EA6"],
  conditioning: ["\u0412\u0438\u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C", "Conditioning", "\u0412\u044B\u043D\u043E\u0441\u043B\u0438\u0432\u043E\u0441\u0442\u044C", "\u9AD4\u80FD"],
  beginner: ["\u041F\u043E\u0447\u0430\u0442\u043A\u043E\u0432\u0438\u0439", "Beginner", "\u041D\u0430\u0447\u0430\u043B\u044C\u043D\u044B\u0439", "\u521D\u5B78"],
  intermediate: ["\u0421\u0435\u0440\u0435\u0434\u043D\u0456\u0439", "Intermediate", "\u0421\u0440\u0435\u0434\u043D\u0438\u0439", "\u4E2D\u968E"],
  planName: ["\u041D\u0430\u0437\u0432\u0430 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438", "Program name", "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B", "\u8A08\u756B\u540D\u7A31"],
  exercise: ["\u0412\u043F\u0440\u0430\u0432\u0430", "Exercise", "\u0423\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0435", "\u52D5\u4F5C"],
  addExercise: ["\u0414\u043E\u0434\u0430\u0442\u0438 \u0432\u043F\u0440\u0430\u0432\u0443", "Add exercise", "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0435", "\u65B0\u589E\u52D5\u4F5C"],
  sets: ["\u041F\u0456\u0434\u0445\u043E\u0434\u0438", "Sets", "\u041F\u043E\u0434\u0445\u043E\u0434\u044B", "\u7D44\u6578"],
  reps: ["\u041F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u043D\u044F", "Reps", "\u041F\u043E\u0432\u0442\u043E\u0440\u0435\u043D\u0438\u044F", "\u6B21\u6578"],
  rest: ["\u0412\u0456\u0434\u043F\u043E\u0447\u0438\u043D\u043E\u043A, \u0441", "Rest, sec", "\u041E\u0442\u0434\u044B\u0445, \u0441", "\u4F11\u606F\u79D2\u6578"],
  edit: ["\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438", "Edit", "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C", "\u7DE8\u8F2F"],
  cancel: ["\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438", "Cancel", "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C", "\u53D6\u6D88"],
  assign: ["\u041F\u0440\u0438\u0437\u043D\u0430\u0447\u0438\u0442\u0438 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0443", "Assign program", "\u041D\u0430\u0437\u043D\u0430\u0447\u0438\u0442\u044C \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0443", "\u6307\u6D3E\u8A08\u756B"],
  assignments: ["\u041F\u0440\u0438\u0437\u043D\u0430\u0447\u0435\u043D\u0456 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438", "Assigned programs", "\u041D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u043D\u044B\u0435 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B", "\u5DF2\u6307\u6D3E\u8A08\u756B"],
  choose: ["\u041E\u0431\u0435\u0440\u0456\u0442\u044C", "Choose", "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435", "\u8ACB\u9078\u64C7"],
  roster: ["\u0421\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0438 \u043A\u0456\u043C\u043D\u0430\u0442", "Room athletes", "\u0421\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u044B \u043A\u043E\u043C\u043D\u0430\u0442", "\u623F\u9593\u904B\u52D5\u54E1"],
  emptyList: ["\u041F\u043E\u043A\u0438 \u0449\u043E \u0437\u0430\u043F\u0438\u0441\u0456\u0432 \u043D\u0435\u043C\u0430\u0454.", "No entries yet.", "\u041F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0437\u0430\u043F\u0438\u0441\u0435\u0439.", "\u76EE\u524D\u6C92\u6709\u8A18\u9304\u3002"],
  finishPlan: ["\u0417\u0430\u043F\u0438\u0441\u0430\u0442\u0438 \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u043D\u044F", "Log completion", "\u0417\u0430\u043F\u0438\u0441\u0430\u0442\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435", "\u8A18\u9304\u5B8C\u6210"],
  analysis90: ["\u0410\u043D\u0430\u043B\u0456\u0442\u0438\u043A\u0430 \u0437\u0430 90 \u0434\u043D\u0456\u0432", "90-day analytics", "\u0410\u043D\u0430\u043B\u0438\u0442\u0438\u043A\u0430 \u0437\u0430 90 \u0434\u043D\u0435\u0439", "90 \u5929\u5206\u6790"],
  sessions: ["\u0417\u0430\u043D\u044F\u0442\u0442\u044F", "Sessions", "\u0417\u0430\u043D\u044F\u0442\u0438\u044F", "\u8A13\u7DF4\u5834\u6B21"],
  guided: ["\u0411\u0430\u0437\u043E\u0432\u0456 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0430\u043B\u0433\u043E\u0440\u0438\u0442\u043C\u0438", "Basic training algorithms", "\u0411\u0430\u0437\u043E\u0432\u044B\u0435 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u0430\u043B\u0433\u043E\u0440\u0438\u0442\u043C\u044B", "\u57FA\u790E\u8A13\u7DF4\u6F14\u7B97\u6CD5"],
  noLanguageModel: ["\u041C\u043E\u0432\u043D\u0443 \u043C\u043E\u0434\u0435\u043B\u044C \u0449\u0435 \u043D\u0435 \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E. \u0423 \u0440\u0435\u0436\u0438\u043C\u0456 \u0442\u0440\u0435\u043D\u0435\u0440\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u043B\u0438\u0448\u0435 \u0437\u0432\u0456\u0442 \u043F\u0440\u043E \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u043D\u044F \u0432\u0438\u0431\u0440\u0430\u043D\u043E\u0457 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438.", "A language model is not connected. Coach mode only reports completion for the selected program.", "\u042F\u0437\u044B\u043A\u043E\u0432\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C \u0435\u0449\u0451 \u043D\u0435 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u0412 \u0440\u0435\u0436\u0438\u043C\u0435 \u0442\u0440\u0435\u043D\u0435\u0440\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0442\u043E\u043B\u044C\u043A\u043E \u043E\u0442\u0447\u0451\u0442 \u043E \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u043E\u0439 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B.", "\u5C1A\u672A\u9023\u63A5\u8A9E\u8A00\u6A21\u578B\u3002\u6559\u7DF4\u6A21\u5F0F\u50C5\u986F\u793A\u6240\u9078\u8A08\u756B\u7684\u5B8C\u6210\u5831\u544A\u3002"],
  personalMode: ["\u0421\u0430\u043C\u043E\u0441\u0442\u0456\u0439\u043D\u0435 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F", "Independent training", "\u0421\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0430", "\u81EA\u4E3B\u8A13\u7DF4"],
  generate: ["\u0420\u043E\u0437\u0440\u0430\u0445\u0443\u0432\u0430\u0442\u0438", "Calculate", "\u0420\u0430\u0441\u0441\u0447\u0438\u0442\u0430\u0442\u044C", "\u8A08\u7B97"],
  copyPlan: ["\u0414\u043E\u0434\u0430\u0442\u0438 \u0434\u043E \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440\u0430", "Add to builder", "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0432 \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440", "\u52A0\u5165\u7DE8\u8F2F\u5668"],
  roomFeed: ["\u0421\u0442\u0440\u0456\u0447\u043A\u0430 \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Room feed", "\u041B\u0435\u043D\u0442\u0430 \u043A\u043E\u043C\u043D\u0430\u0442\u044B", "\u623F\u9593\u52D5\u614B"],
  post: ["\u041F\u0443\u0431\u043B\u0456\u043A\u0430\u0446\u0456\u044F", "Post", "\u041F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u044F", "\u8CBC\u6587"],
  publish: ["\u041E\u043F\u0443\u0431\u043B\u0456\u043A\u0443\u0432\u0430\u0442\u0438", "Publish", "\u041E\u043F\u0443\u0431\u043B\u0438\u043A\u043E\u0432\u0430\u0442\u044C", "\u767C\u5E03"],
  postVisibility: ["\u041F\u0443\u0431\u043B\u0456\u043A\u0430\u0446\u0456\u044E \u0442\u0430 \u0432\u0430\u0448\u0435 \u0456\u043C\u2019\u044F \u0431\u0430\u0447\u0438\u0442\u0438\u043C\u0443\u0442\u044C \u0437\u0430\u0440\u0435\u0454\u0441\u0442\u0440\u043E\u0432\u0430\u043D\u0456 \u043A\u043E\u0440\u0438\u0441\u0442\u0443\u0432\u0430\u0447\u0456.", "Registered users can see this post and your name.", "\u041F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u044E \u0438 \u0432\u0430\u0448\u0435 \u0438\u043C\u044F \u0443\u0432\u0438\u0434\u044F\u0442 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u0438.", "\u5DF2\u8A3B\u518A\u7684\u4F7F\u7528\u8005\u53EF\u770B\u898B\u8CBC\u6587\u8207\u4F60\u7684\u540D\u7A31\u3002"],
  like: ["\u041F\u0456\u0434\u0442\u0440\u0438\u043C\u0430\u0442\u0438", "Like", "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u0430\u0442\u044C", "\u6309\u8B9A"],
  report: ["\u041F\u043E\u0441\u043A\u0430\u0440\u0436\u0438\u0442\u0438\u0441\u044F", "Report", "\u041F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C\u0441\u044F", "\u6AA2\u8209"],
  reason: ["\u041F\u0440\u0438\u0447\u0438\u043D\u0430 \u0441\u043A\u0430\u0440\u0433\u0438", "Reason for report", "\u041F\u0440\u0438\u0447\u0438\u043D\u0430 \u0436\u0430\u043B\u043E\u0431\u044B", "\u6AA2\u8209\u539F\u56E0"],
  eventName: ["\u041D\u0430\u0437\u0432\u0430 \u043F\u043E\u0434\u0456\u0457", "Event name", "\u041D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u0441\u043E\u0431\u044B\u0442\u0438\u044F", "\u6D3B\u52D5\u540D\u7A31"],
  participants: ["\u0417\u0430\u0440\u0435\u0454\u0441\u0442\u0440\u043E\u0432\u0430\u043D\u0456 \u0443\u0447\u0430\u0441\u043D\u0438\u043A\u0438", "Registered participants", "\u0417\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438", "\u5831\u540D\u4EBA\u6578"],
  joinEvent: ["\u0417\u0430\u0440\u0435\u0454\u0441\u0442\u0440\u0443\u0432\u0430\u0442\u0438\u0441\u044F \u043D\u0430 \u043F\u043E\u0434\u0456\u044E", "Join event", "\u0417\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u0442\u044C\u0441\u044F \u043D\u0430 \u0441\u043E\u0431\u044B\u0442\u0438\u0435", "\u5831\u540D\u6D3B\u52D5"],
  leaveEvent: ["\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438 \u0443\u0447\u0430\u0441\u0442\u044C", "Leave event", "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u0438\u0435", "\u53D6\u6D88\u5831\u540D"],
  arenaCalendar: ["\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440 \u0437\u043C\u0430\u0433\u0430\u043D\u044C", "Competition calendar", "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u0441\u043E\u0440\u0435\u0432\u043D\u043E\u0432\u0430\u043D\u0438\u0439", "\u7AF6\u8CFD\u884C\u4E8B\u66C6"],
  ecoCalendar: ["\u0415\u043A\u043E\u043F\u043E\u0434\u0456\u0457", "Environmental events", "\u042D\u043A\u043E\u0441\u043E\u0431\u044B\u0442\u0438\u044F", "\u74B0\u5883\u6D3B\u52D5"],
  ecoLog: ["\u041F\u0440\u0438\u0432\u0430\u0442\u043D\u0438\u0439 \u0436\u0443\u0440\u043D\u0430\u043B \u0435\u043A\u043E\u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u0435\u0439", "Private eco activity log", "\u041B\u0438\u0447\u043D\u044B\u0439 \u0436\u0443\u0440\u043D\u0430\u043B \u044D\u043A\u043E\u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u0435\u0439", "\u79C1\u4EBA\u74B0\u4FDD\u6D3B\u52D5\u8A18\u9304"],
  activityType: ["\u0412\u0438\u0434 \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u0456", "Activity type", "\u0412\u0438\u0434 \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u0438", "\u6D3B\u52D5\u985E\u578B"],
  walk: ["\u041F\u0440\u043E\u0433\u0443\u043B\u044F\u043D\u043A\u0430", "Walk", "\u041F\u0440\u043E\u0433\u0443\u043B\u043A\u0430", "\u6B65\u884C"],
  cycle: ["\u0412\u0435\u043B\u043E\u043F\u0440\u043E\u0433\u0443\u043B\u044F\u043D\u043A\u0430", "Cycling", "\u0412\u0435\u043B\u043E\u043F\u0440\u043E\u0433\u0443\u043B\u043A\u0430", "\u9A0E\u884C"],
  plogging: ["\u041F\u043B\u043E\u0433\u0456\u043D\u0433", "Plogging", "\u041F\u043B\u043E\u0433\u0433\u0438\u043D\u0433", "\u62FE\u8352\u6162\u8DD1"],
  volunteer: ["\u0412\u043E\u043B\u043E\u043D\u0442\u0435\u0440\u0441\u0442\u0432\u043E", "Volunteering", "\u0412\u043E\u043B\u043E\u043D\u0442\u0451\u0440\u0441\u0442\u0432\u043E", "\u5FD7\u9858\u670D\u52D9"],
  adminPanel: ["\u041F\u0430\u043D\u0435\u043B\u044C \u0432\u043B\u0430\u0441\u043D\u0438\u043A\u0430", "Owner console", "\u041F\u0430\u043D\u0435\u043B\u044C \u0432\u043B\u0430\u0434\u0435\u043B\u044C\u0446\u0430", "\u7BA1\u7406\u8005\u63A7\u5236\u53F0"],
  otp: ["\u041A\u043E\u0434 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0443 \u0430\u0432\u0442\u0435\u043D\u0442\u0438\u0444\u0456\u043A\u0430\u0446\u0456\u0457", "Authenticator code", "\u041A\u043E\u0434 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0430\u0443\u0442\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u0438", "\u9A57\u8B49\u5668\u4EE3\u78BC"],
  unlock: ["\u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0438 \u0434\u043E\u0441\u0442\u0443\u043F", "Verify access", "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F", "\u78BA\u8A8D\u5B58\u53D6"],
  accounts: ["\u0410\u043A\u0430\u0443\u043D\u0442\u0438", "Accounts", "\u0410\u043A\u043A\u0430\u0443\u043D\u0442\u044B", "\u5E33\u865F"],
  reports: ["\u0421\u043A\u0430\u0440\u0433\u0438", "Reports", "\u0416\u0430\u043B\u043E\u0431\u044B", "\u6AA2\u8209"],
  archive: ["\u0410\u0440\u0445\u0456\u0432\u0443\u0432\u0430\u0442\u0438", "Archive", "\u0410\u0440\u0445\u0438\u0432\u0438\u0440\u043E\u0432\u0430\u0442\u044C", "\u5C01\u5B58"],
  hide: ["\u041F\u0440\u0438\u0445\u043E\u0432\u0430\u0442\u0438", "Hide", "\u0421\u043A\u0440\u044B\u0442\u044C", "\u96B1\u85CF"],
  audit: ["\u0416\u0443\u0440\u043D\u0430\u043B \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0456\u0457", "Moderation log", "\u0416\u0443\u0440\u043D\u0430\u043B \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0438\u0438", "\u5BE9\u6838\u8A18\u9304"],


  rotate: ["\u041F\u043E\u0432\u043E\u0440\u043E\u0442 \u043C\u043E\u0434\u0435\u043B\u0456", "Rotate model", "\u041F\u043E\u0432\u043E\u0440\u043E\u0442 \u043C\u043E\u0434\u0435\u043B\u0438", "\u65CB\u8F49\u6A21\u578B"],
  startTimer: ["\u0417\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0438 \u0442\u0430\u0439\u043C\u0435\u0440", "Start timer", "\u0417\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u044C \u0442\u0430\u0439\u043C\u0435\u0440", "\u555F\u52D5\u8A08\u6642"],
  pause: ["\u041F\u0430\u0443\u0437\u0430", "Pause", "\u041F\u0430\u0443\u0437\u0430", "\u66AB\u505C"],
  workInterval: ["\u0412\u0438\u043A\u043E\u043D\u0443\u0439\u0442\u0435 \u0432\u043F\u0440\u0430\u0432\u0443", "Work interval", "\u0412\u044B\u043F\u043E\u043B\u043D\u044F\u0439\u0442\u0435 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0435", "\u904B\u52D5\u968E\u6BB5"],
  restInterval: ["\u0412\u0456\u0434\u043F\u043E\u0447\u0438\u043D\u043E\u043A", "Rest interval", "\u041E\u0442\u0434\u044B\u0445", "\u4F11\u606F\u968E\u6BB5"],
  tryModel: ["\u0412\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u0430\u0442\u0438 \u043C\u043E\u0432\u043D\u0443 \u043C\u043E\u0434\u0435\u043B\u044C, \u044F\u043A\u0449\u043E \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0430", "Use the language model if connected", "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C \u044F\u0437\u044B\u043A\u043E\u0432\u0443\u044E \u043C\u043E\u0434\u0435\u043B\u044C, \u0435\u0441\u043B\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0430", "\u82E5\u5DF2\u9023\u63A5\uFF0C\u4F7F\u7528\u8A9E\u8A00\u6A21\u578B"],
  modelResult: ["\u0412\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u0430\u043D\u043E \u043C\u043E\u0432\u043D\u0443 \u043C\u043E\u0434\u0435\u043B\u044C", "Language model used", "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0430 \u044F\u0437\u044B\u043A\u043E\u0432\u0430\u044F \u043C\u043E\u0434\u0435\u043B\u044C", "\u5DF2\u4F7F\u7528\u8A9E\u8A00\u6A21\u578B"],
  rulesResult: ["\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0430\u043B\u0433\u043E\u0440\u0438\u0442\u043C\u0443", "Training algorithm result", "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0430\u043B\u0433\u043E\u0440\u0438\u0442\u043C\u0430", "\u8A13\u7DF4\u6F14\u7B97\u6CD5\u7D50\u679C"],
  modeExplanation: ["\u0421\u0430\u043C\u043E\u0441\u0442\u0456\u0439\u043D\u0438\u0439 \u0440\u0435\u0436\u0438\u043C \u043F\u0456\u0434\u0431\u0438\u0440\u0430\u0454 \u0432\u043F\u0440\u0430\u0432\u0438 \u0437\u0430 \u0432\u0430\u0448\u0438\u043C\u0438 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0430\u043C\u0438. \u0420\u0435\u0436\u0438\u043C \u0442\u0440\u0435\u043D\u0435\u0440\u0430 \u0430\u043D\u0430\u043B\u0456\u0437\u0443\u0454 \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u043D\u044F \u043F\u0440\u0438\u0437\u043D\u0430\u0447\u0435\u043D\u043E\u0457 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438.", "Independent mode selects exercises based on your preferences. Coach mode reports completion for the assigned program.", "\u0421\u0430\u043C\u043E\u0441\u0442\u043E\u044F\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C \u043F\u043E\u0434\u0431\u0438\u0440\u0430\u0435\u0442 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u044F \u043F\u043E \u0432\u0430\u0448\u0438\u043C \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0430\u043C. \u0420\u0435\u0436\u0438\u043C \u0442\u0440\u0435\u043D\u0435\u0440\u0430 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u043D\u043E\u0439 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B.", "\u81EA\u4E3B\u6A21\u5F0F\u4F9D\u504F\u597D\u9078\u64C7\u52D5\u4F5C\u3002\u6559\u7DF4\u6A21\u5F0F\u986F\u793A\u6307\u5B9A\u8A08\u756B\u7684\u5B8C\u6210\u60C5\u6CC1\u3002"],
  suspendAccount: ["\u041F\u0440\u0438\u0437\u0443\u043F\u0438\u043D\u0438\u0442\u0438 \u0434\u043E\u0441\u0442\u0443\u043F", "Suspend access", "\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F", "\u505C\u7528\u5B58\u53D6"],
  restoreAccount: ["\u0412\u0456\u0434\u043D\u043E\u0432\u0438\u0442\u0438 \u0434\u043E\u0441\u0442\u0443\u043F", "Restore access", "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F", "\u6062\u5FA9\u5B58\u53D6"],
  queuedWorkouts: ["\u0417\u043C\u0456\u043D\u0438 \u0436\u0443\u0440\u043D\u0430\u043B\u0443 \u0432 \u0447\u0435\u0440\u0437\u0456", "Workout changes queued", "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0436\u0443\u0440\u043D\u0430\u043B\u0430 \u0432 \u043E\u0447\u0435\u0440\u0435\u0434\u0438", "\u8A13\u7DF4\u8A18\u9304\u8B8A\u66F4\u7B49\u5F85\u540C\u6B65"],
  workoutConflict: ["\u0417\u043C\u0456\u043D\u0443 \u043D\u0435 \u0437\u0430\u0441\u0442\u043E\u0441\u043E\u0432\u0430\u043D\u043E. \u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u0438\u0439 \u0436\u0443\u0440\u043D\u0430\u043B.", "The change was not applied. Check the current training log.", "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435 \u043D\u0435 \u043F\u0440\u0438\u043C\u0435\u043D\u0435\u043D\u043E. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u0436\u0443\u0440\u043D\u0430\u043B.", "\u8B8A\u66F4\u672A\u5957\u7528\u3002\u8ACB\u6AA2\u67E5\u76EE\u524D\u7684\u8A13\u7DF4\u65E5\u8A8C\u3002"],
  discardChange: ["\u0412\u0456\u0434\u0445\u0438\u043B\u0438\u0442\u0438 \u0437\u043C\u0456\u043D\u0443", "Discard change", "\u041E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u0435", "\u6368\u68C4\u8B8A\u66F4"],
  verifyEmail: ["\u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0438 \u043F\u043E\u0448\u0442\u0443", "Verify email", "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u043F\u043E\u0447\u0442\u0443", "\u9A57\u8B49\u96FB\u5B50\u90F5\u4EF6"],
  resetPassword: ["\u0412\u0456\u0434\u043D\u043E\u0432\u0438\u0442\u0438 \u043F\u0430\u0440\u043E\u043B\u044C", "Reset password", "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C", "\u91CD\u8A2D\u5BC6\u78BC"],
  emailLinkSent: ["\u042F\u043A\u0449\u043E \u0430\u0434\u0440\u0435\u0441\u0430 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430, \u043D\u0430 \u043D\u0435\u0457 \u043D\u0430\u0434\u0456\u0439\u0434\u0435 \u043F\u043E\u0441\u0438\u043B\u0430\u043D\u043D\u044F.", "If the address is eligible, a link will be sent.", "\u0415\u0441\u043B\u0438 \u0430\u0434\u0440\u0435\u0441 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D, \u043D\u0430 \u043D\u0435\u0433\u043E \u043F\u0440\u0438\u0434\u0451\u0442 \u0441\u0441\u044B\u043B\u043A\u0430.", "\u82E5\u5730\u5740\u7B26\u5408\u689D\u4EF6\uFF0C\u7CFB\u7D71\u5C07\u5BC4\u51FA\u9023\u7D50\u3002"],
  accountUpdated: ["\u0417\u043C\u0456\u043D\u0438 \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E. \u041C\u043E\u0436\u043D\u0430 \u0443\u0432\u0456\u0439\u0442\u0438.", "Changes saved. You can sign in.", "\u0418\u0437\u043C\u0435\u043D\u0435\u043D\u0438\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u044B. \u041C\u043E\u0436\u043D\u043E \u0432\u043E\u0439\u0442\u0438.", "\u8B8A\u66F4\u5DF2\u5132\u5B58\uFF0C\u4F60\u53EF\u4EE5\u767B\u5165\u3002"],
  invalidEmailLink: ["\u041F\u043E\u0441\u0438\u043B\u0430\u043D\u043D\u044F \u043D\u0435\u0434\u0456\u0439\u0441\u043D\u0435 \u0430\u0431\u043E \u0439\u043E\u0433\u043E \u0441\u0442\u0440\u043E\u043A \u043C\u0438\u043D\u0443\u0432.", "This link is invalid or expired.", "\u0421\u0441\u044B\u043B\u043A\u0430 \u043D\u0435\u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u0438\u043B\u0438 \u0443\u0441\u0442\u0430\u0440\u0435\u043B\u0430.", "\u9023\u7D50\u7121\u6548\u6216\u5DF2\u904E\u671F\u3002"],
  emailUnavailable: ["\u041D\u0430\u0434\u0441\u0438\u043B\u0430\u043D\u043D\u044F \u043F\u043E\u0448\u0442\u0438 \u0437\u0430\u0440\u0430\u0437 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0435.", "Email delivery is currently unavailable.", "\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430 \u043F\u043E\u0447\u0442\u044B \u0441\u0435\u0439\u0447\u0430\u0441 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430.", "\u76EE\u524D\u7121\u6CD5\u5BC4\u9001\u96FB\u5B50\u90F5\u4EF6\u3002"],
  sendEmailLink: ["\u041D\u0430\u0434\u0456\u0441\u043B\u0430\u0442\u0438 \u043F\u043E\u0441\u0438\u043B\u0430\u043D\u043D\u044F", "Send link", "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443", "\u5BC4\u9001\u9023\u7D50"],
  confirmEmailAction: ["\u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0438", "Confirm", "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C", "\u78BA\u8A8D"],
  accountSettings: ["\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0430\u043A\u0430\u0443\u043D\u0442\u0430", "Account settings", "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u0430", "\u5E33\u865F\u8A2D\u5B9A"],
  discoverable: ["\u041F\u043E\u043A\u0430\u0437\u0443\u0432\u0430\u0442\u0438 \u043C\u0456\u0439 \u043F\u0440\u043E\u0444\u0456\u043B\u044C \u0443 \u043F\u043E\u0448\u0443\u043A\u0443 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0438", "Show my profile in community search", "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u043C\u043E\u0439 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0432 \u043F\u043E\u0438\u0441\u043A\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430", "\u5728\u793E\u7FA4\u641C\u5C0B\u4E2D\u986F\u793A\u500B\u4EBA\u8CC7\u6599"],
  verifiedEmail: ["\u041F\u043E\u0448\u0442\u0443 \u043F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043E", "Email verified", "\u041F\u043E\u0447\u0442\u0430 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0430", "\u96FB\u5B50\u90F5\u4EF6\u5DF2\u9A57\u8B49"],
  unverifiedEmail: ["\u041F\u043E\u0442\u0440\u0456\u0431\u043D\u043E \u043F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0438 \u043F\u043E\u0448\u0442\u0443", "Email verification needed", "\u041D\u0443\u0436\u043D\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u044C \u043F\u043E\u0447\u0442\u0443", "\u9700\u8981\u9A57\u8B49\u96FB\u5B50\u90F5\u4EF6"],
  activeSessions: ["\u0410\u043A\u0442\u0438\u0432\u043D\u0456 \u0441\u0435\u0441\u0456\u0457", "Active sessions", "\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u0435\u0441\u0441\u0438\u0438", "\u4F7F\u7528\u4E2D\u7684\u5DE5\u4F5C\u968E\u6BB5"],
  revokeOtherWeb: ["\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438 \u0456\u043D\u0448\u0456 WEB-\u0441\u0435\u0441\u0456\u0457", "End other web sessions", "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0434\u0440\u0443\u0433\u0438\u0435 WEB-\u0441\u0435\u0441\u0441\u0438\u0438", "\u7D50\u675F\u5176\u4ED6\u7DB2\u9801\u5DE5\u4F5C\u968E\u6BB5"],
  revokeDevice: ["\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438 \u0441\u0435\u0441\u0456\u044E \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u044E", "Revoke device session", "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u044C \u0441\u0435\u0441\u0441\u0438\u044E \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430", "\u7D50\u675F\u88DD\u7F6E\u5DE5\u4F5C\u968E\u6BB5"],
  exportData: ["\u0415\u043A\u0441\u043F\u043E\u0440\u0442 \u043C\u043E\u0457\u0445 \u0434\u0430\u043D\u0438\u0445", "Export my data", "\u042D\u043A\u0441\u043F\u043E\u0440\u0442 \u043C\u043E\u0438\u0445 \u0434\u0430\u043D\u043D\u044B\u0445", "\u532F\u51FA\u6211\u7684\u8CC7\u6599"],
  deleteAccount: ["\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0430\u043A\u0430\u0443\u043D\u0442", "Delete account", "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442", "\u522A\u9664\u5E33\u865F"],
  deleteAccountHint: ["\u0426\u044F \u0434\u0456\u044F \u0432\u0438\u0434\u0430\u043B\u0438\u0442\u044C \u0432\u0430\u0448 \u0430\u043A\u0430\u0443\u043D\u0442 \u0456 \u043F\u043E\u0432\u2019\u044F\u0437\u0430\u043D\u0456 \u0434\u0430\u043D\u0456. \u0414\u043B\u044F \u043F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043D\u044F \u0432\u0432\u0435\u0434\u0456\u0442\u044C \u043F\u0430\u0440\u043E\u043B\u044C \u0456 DELETE.", "This removes your account and related data. Enter your password and DELETE to confirm.", "\u0414\u0435\u0439\u0441\u0442\u0432\u0438\u0435 \u0443\u0434\u0430\u043B\u0438\u0442 \u0430\u043A\u043A\u0430\u0443\u043D\u0442 \u0438 \u0441\u0432\u044F\u0437\u0430\u043D\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435. \u0414\u043B\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0432\u0432\u0435\u0434\u0438\u0442\u0435 \u043F\u0430\u0440\u043E\u043B\u044C \u0438 DELETE.", "\u6B64\u64CD\u4F5C\u6703\u522A\u9664\u5E33\u865F\u53CA\u76F8\u95DC\u8CC7\u6599\u3002\u8F38\u5165\u5BC6\u78BC\u548C DELETE \u4EE5\u78BA\u8A8D\u3002"],
  deleteConfirmation: ["\u0421\u043B\u043E\u0432\u043E \u043F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043D\u044F", "Confirmation word", "\u0421\u043B\u043E\u0432\u043E \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F", "\u78BA\u8A8D\u5B57\u8A5E"],
  peopleSearch: ["\u041F\u043E\u0448\u0443\u043A \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0456\u0432 \u0456 \u0442\u0440\u0435\u043D\u0435\u0440\u0456\u0432", "Find athletes and coaches", "\u041F\u043E\u0438\u0441\u043A \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u043E\u0432 \u0438 \u0442\u0440\u0435\u043D\u0435\u0440\u043E\u0432", "\u67E5\u627E\u904B\u52D5\u54E1\u548C\u6559\u7DF4"],
  loadDiary: ["\u041F\u0456\u0434\u0445\u043E\u0434\u0438 \u0439 \u0440\u043E\u0431\u043E\u0447\u0430 \u0432\u0430\u0433\u0430", "Sets and training load", "\u041F\u043E\u0434\u0445\u043E\u0434\u044B \u0438 \u0440\u0430\u0431\u043E\u0447\u0438\u0439 \u0432\u0435\u0441", "\u7D44\u6578\u8207\u8A13\u7DF4\u8CA0\u8377"],
  weightKg: ["\u0412\u0430\u0433\u0430, \u043A\u0433", "Weight, kg", "\u0412\u0435\u0441, \u043A\u0433", "\u91CD\u91CF\uFF08\u516C\u65A4\uFF09"],
  kg: ["\u043A\u0433", "kg", "\u043A\u0433", "\u516C\u65A4"],
  addRecordedSet: ["\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u0456\u0434\u0445\u0456\u0434", "Log set", "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u043F\u043E\u0434\u0445\u043E\u0434", "\u8A18\u9304\u4E00\u7D44"],
  personalRecords: ["\u041F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u0456 \u0440\u0435\u043A\u043E\u0440\u0434\u0438", "Personal records", "\u041F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u0440\u0435\u043A\u043E\u0440\u0434\u044B", "\u500B\u4EBA\u7D00\u9304"],
  nutritionDiary: ["\u0429\u043E\u0434\u0435\u043D\u043D\u0438\u043A \u0445\u0430\u0440\u0447\u0443\u0432\u0430\u043D\u043D\u044F", "Nutrition diary", "\u0414\u043D\u0435\u0432\u043D\u0438\u043A \u043F\u0438\u0442\u0430\u043D\u0438\u044F", "\u98F2\u98DF\u65E5\u8A8C"],
  foodName: ["\u041F\u0440\u043E\u0434\u0443\u043A\u0442 \u0430\u0431\u043E \u0441\u0442\u0440\u0430\u0432\u0430", "Food or meal", "\u041F\u0440\u043E\u0434\u0443\u043A\u0442 \u0438\u043B\u0438 \u0431\u043B\u044E\u0434\u043E", "\u98DF\u7269\u6216\u9910\u9EDE"],
  calories: ["\u043A\u043A\u0430\u043B", "kcal", "\u043A\u043A\u0430\u043B", "\u5927\u5361"],
  protein: ["\u0411\u0456\u043B\u043A\u0438, \u0433", "Protein, g", "\u0411\u0435\u043B\u043A\u0438, \u0433", "\u86CB\u767D\u8CEA\uFF08\u514B\uFF09"],
  carbs: ["\u0412\u0443\u0433\u043B\u0435\u0432\u043E\u0434\u0438, \u0433", "Carbs, g", "\u0423\u0433\u043B\u0435\u0432\u043E\u0434\u044B, \u0433", "\u78B3\u6C34\u5316\u5408\u7269\uFF08\u514B\uFF09"],
  fat: ["\u0416\u0438\u0440\u0438, \u0433", "Fat, g", "\u0416\u0438\u0440\u044B, \u0433", "\u8102\u80AA\uFF08\u514B\uFF09"],
  searchAction: ["\u0417\u043D\u0430\u0439\u0442\u0438", "Search", "\u041D\u0430\u0439\u0442\u0438", "\u641C\u5C0B"],
  support: ["\u041F\u0456\u0434\u0442\u0440\u0438\u043C\u043A\u0430", "Support", "\u041F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0430", "\u652F\u63F4"],
  supportSubject: ["\u0422\u0435\u043C\u0430 \u0437\u0432\u0435\u0440\u043D\u0435\u043D\u043D\u044F", "Request subject", "\u0422\u0435\u043C\u0430 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u044F", "\u8ACB\u6C42\u4E3B\u984C"],
  supportBody: ["\u041E\u043F\u0438\u0448\u0456\u0442\u044C \u043F\u0440\u043E\u0431\u043B\u0435\u043C\u0443", "Describe the issue", "\u041E\u043F\u0438\u0448\u0438\u0442\u0435 \u043F\u0440\u043E\u0431\u043B\u0435\u043C\u0443", "\u63CF\u8FF0\u554F\u984C"],
  supportSubmit: ["\u041D\u0430\u0434\u0456\u0441\u043B\u0430\u0442\u0438 \u0437\u0432\u0435\u0440\u043D\u0435\u043D\u043D\u044F", "Send request", "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435", "\u9001\u51FA\u8ACB\u6C42"],
  supportOpen: ["\u041E\u0447\u0456\u043A\u0443\u0454 \u0440\u043E\u0437\u0433\u043B\u044F\u0434\u0443", "Awaiting review", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442 \u0440\u0430\u0441\u0441\u043C\u043E\u0442\u0440\u0435\u043D\u0438\u044F", "\u7B49\u5F85\u5BE9\u67E5"],
  supportClosed: ["\u0417\u0430\u043A\u0440\u0438\u0442\u043E", "Closed", "\u0417\u0430\u043A\u0440\u044B\u0442\u043E", "\u5DF2\u7D50\u6848"],
  helpCenter: ["\u0414\u043E\u0432\u0456\u0434\u043A\u043E\u0432\u0438\u0439 \u0446\u0435\u043D\u0442\u0440", "Help centre", "\u0421\u043F\u0440\u0430\u0432\u043E\u0447\u043D\u044B\u0439 \u0446\u0435\u043D\u0442\u0440", "\u8AAA\u660E\u4E2D\u5FC3"],
  termsRelease: ["\u0423\u043C\u043E\u0432\u0438 \u043A\u043E\u0440\u0438\u0441\u0442\u0443\u0432\u0430\u043D\u043D\u044F", "Terms of use", "\u0423\u0441\u043B\u043E\u0432\u0438\u044F \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u043D\u0438\u044F", "\u4F7F\u7528\u689D\u6B3E"],
  communityRules: ["\u041F\u0440\u0430\u0432\u0438\u043B\u0430 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0438", "Community guidelines", "\u041F\u0440\u0430\u0432\u0438\u043B\u0430 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430", "\u793E\u7FA4\u5B88\u5247"],
  pageMissing: ["\u0421\u0442\u043E\u0440\u0456\u043D\u043A\u0443 \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E", "Page not found", "\u0421\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430", "\u627E\u4E0D\u5230\u9801\u9762"],
  helpUsage: ["\u0423 \u043A\u0430\u0431\u0456\u043D\u0435\u0442\u0456 \u0432\u0435\u0434\u0456\u0442\u044C \u0436\u0443\u0440\u043D\u0430\u043B \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C, \u043D\u0430\u043B\u0430\u0448\u0442\u043E\u0432\u0443\u0439\u0442\u0435 \u043F\u0440\u043E\u0444\u0456\u043B\u044C \u0456 \u0432\u0456\u0434\u043A\u0440\u0438\u0432\u0430\u0439\u0442\u0435 \u0440\u043E\u0437\u0434\u0456\u043B\u0438 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C, \u0445\u0430\u0440\u0447\u0443\u0432\u0430\u043D\u043D\u044F \u0442\u0430 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0438.", "Use your dashboard to log training, manage your profile and open training, nutrition and community tools.", "\u0412 \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0435 \u0432\u0435\u0434\u0438\u0442\u0435 \u0436\u0443\u0440\u043D\u0430\u043B \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A, \u043D\u0430\u0441\u0442\u0440\u0430\u0438\u0432\u0430\u0439\u0442\u0435 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0438 \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0439\u0442\u0435 \u0440\u0430\u0437\u0434\u0435\u043B\u044B \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A, \u043F\u0438\u0442\u0430\u043D\u0438\u044F \u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430.", "\u5728\u63A7\u5236\u53F0\u8A18\u9304\u8A13\u7DF4\u3001\u7BA1\u7406\u500B\u4EBA\u8CC7\u6599\uFF0C\u4E26\u9032\u5165\u8A13\u7DF4\u3001\u98F2\u98DF\u548C\u793E\u7FA4\u5DE5\u5177\u3002"],
  helpSupport: ["\u0417\u0432\u0435\u0440\u043D\u0435\u043D\u043D\u044F \u0441\u0442\u0432\u043E\u0440\u044E\u0454\u0442\u044C\u0441\u044F \u0432 \u043A\u0430\u0431\u0456\u043D\u0435\u0442\u0456 \u0439 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0435 \u0432\u043B\u0430\u0441\u043D\u0438\u043A\u0443 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0438. \u0421\u0442\u0430\u0442\u0443\u0441 \u043C\u043E\u0436\u043D\u0430 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u0438\u0442\u0438 \u0432 \u0440\u043E\u0437\u0434\u0456\u043B\u0456 \u043F\u0456\u0434\u0442\u0440\u0438\u043C\u043A\u0438.", "Submit a request from your dashboard. The platform owner can review it and you can track its status in Support.", "\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u043E\u0431\u0440\u0430\u0449\u0435\u043D\u0438\u0435 \u0432 \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0435. \u0412\u043B\u0430\u0434\u0435\u043B\u0435\u0446 \u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B \u043C\u043E\u0436\u0435\u0442 \u0435\u0433\u043E \u0440\u0430\u0441\u0441\u043C\u043E\u0442\u0440\u0435\u0442\u044C, \u0430 \u0441\u0442\u0430\u0442\u0443\u0441 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u0440\u0430\u0437\u0434\u0435\u043B\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u043A\u0438.", "\u5728\u63A7\u5236\u53F0\u9001\u51FA\u8ACB\u6C42\u3002\u5E73\u53F0\u64C1\u6709\u8005\u53EF\u67E5\u95B1\uFF0C\u4E26\u53EF\u5728\u652F\u63F4\u5340\u67E5\u770B\u72C0\u614B\u3002"],
  privacyPublic: ["\u0410\u0434\u0440\u0435\u0441\u0430 \u043F\u043E\u0448\u0442\u0438 \u043F\u043E\u0442\u0440\u0456\u0431\u043D\u0430 \u0434\u043B\u044F \u0432\u0445\u043E\u0434\u0443 \u0442\u0430 \u043A\u0435\u0440\u0443\u0432\u0430\u043D\u043D\u044F \u0430\u043A\u0430\u0443\u043D\u0442\u043E\u043C. \u0416\u0443\u0440\u043D\u0430\u043B, \u0445\u0430\u0440\u0447\u0443\u0432\u0430\u043D\u043D\u044F \u0456 \u0437\u0432\u0438\u0447\u043A\u0438 \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u0456. \u0412\u0430\u0448\u0435 \u0456\u043C\u2019\u044F \u043C\u043E\u0436\u0435 \u0431\u0443\u0442\u0438 \u0432\u0438\u0434\u0438\u043C\u0438\u043C \u0443 \u0434\u043E\u043F\u0438\u0441\u0430\u0445, \u043A\u0456\u043C\u043D\u0430\u0442\u0430\u0445 \u0456 \u043F\u043E\u0448\u0443\u043A\u0443, \u044F\u043A\u0449\u043E \u0432\u0438 \u0434\u043E\u0437\u0432\u043E\u043B\u0438\u043B\u0438 \u043F\u043E\u0448\u0443\u043A.", "Your email supports sign-in and account management. Training, nutrition and habits are private. Your name may be visible in posts, rooms and search if you opt in.", "\u041F\u043E\u0447\u0442\u0430 \u043D\u0443\u0436\u043D\u0430 \u0434\u043B\u044F \u0432\u0445\u043E\u0434\u0430 \u0438 \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F \u0430\u043A\u043A\u0430\u0443\u043D\u0442\u043E\u043C. \u0416\u0443\u0440\u043D\u0430\u043B, \u043F\u0438\u0442\u0430\u043D\u0438\u0435 \u0438 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438 \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u044B. \u0418\u043C\u044F \u043C\u043E\u0436\u0435\u0442 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0442\u044C\u0441\u044F \u0432 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u044F\u0445, \u043A\u043E\u043C\u043D\u0430\u0442\u0430\u0445 \u0438 \u043F\u043E\u0438\u0441\u043A\u0435, \u0435\u0441\u043B\u0438 \u0432\u044B \u0432\u043A\u043B\u044E\u0447\u0438\u043B\u0438 \u043F\u043E\u0438\u0441\u043A.", "\u96FB\u5B50\u90F5\u4EF6\u7528\u65BC\u767B\u5165\u8207\u7BA1\u7406\u5E33\u865F\u3002\u8A13\u7DF4\u3001\u98F2\u98DF\u8207\u7FD2\u6163\u8CC7\u8A0A\u662F\u79C1\u4EBA\u8CC7\u6599\u3002\u540D\u7A31\u53EF\u80FD\u986F\u793A\u65BC\u8CBC\u6587\u3001\u623F\u9593\u53CA\u60A8\u9078\u64C7\u52A0\u5165\u7684\u641C\u5C0B\u4E2D\u3002"],
  privacyControl: ["\u0423 \u043D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F\u0445 \u043C\u043E\u0436\u043D\u0430 \u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 \u043A\u043E\u043F\u0456\u044E \u0434\u0430\u043D\u0438\u0445 \u0430\u0431\u043E \u0432\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0430\u043A\u0430\u0443\u043D\u0442. \u0420\u0435\u0437\u0435\u0440\u0432\u043D\u0456 \u043A\u043E\u043F\u0456\u0457 \u043E\u043F\u0435\u0440\u0430\u0442\u043E\u0440\u0430 \u043F\u0456\u0434\u043F\u043E\u0440\u044F\u0434\u043A\u043E\u0432\u0443\u044E\u0442\u044C\u0441\u044F \u043E\u043A\u0440\u0435\u043C\u0438\u043C \u0441\u0442\u0440\u043E\u043A\u0430\u043C \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u043D\u043D\u044F.", "Use settings to export your data or delete your account. Operator backups follow separate retention periods.", "\u0412 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043C\u043E\u0436\u043D\u043E \u0432\u044B\u0433\u0440\u0443\u0437\u0438\u0442\u044C \u0434\u0430\u043D\u043D\u044B\u0435 \u0438\u043B\u0438 \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u0430\u043A\u043A\u0430\u0443\u043D\u0442. \u0414\u043B\u044F \u0440\u0435\u0437\u0435\u0440\u0432\u043D\u044B\u0445 \u043A\u043E\u043F\u0438\u0439 \u043E\u043F\u0435\u0440\u0430\u0442\u043E\u0440\u0430 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u044E\u0442 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0435 \u0441\u0440\u043E\u043A\u0438 \u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F.", "\u5728\u8A2D\u5B9A\u4E2D\u532F\u51FA\u8CC7\u6599\u6216\u522A\u9664\u5E33\u865F\u3002\u71DF\u904B\u8005\u7684\u5099\u4EFD\u9075\u5FAA\u7368\u7ACB\u4FDD\u5B58\u671F\u9650\u3002"],
  termsPublic: ["\u0426\u0435 \u043E\u043F\u0438\u0441 \u0443\u043C\u043E\u0432 \u043F\u043E\u0442\u043E\u0447\u043D\u043E\u0433\u043E \u0442\u0435\u0441\u0442\u043E\u0432\u043E\u0433\u043E \u0440\u0435\u043B\u0456\u0437\u0443. \u0412\u0435\u0434\u0456\u0442\u044C \u0432\u043B\u0430\u0441\u043D\u0456 \u0437\u0430\u043F\u0438\u0441\u0438 \u0439 \u043F\u0443\u0431\u043B\u0456\u043A\u0443\u0439\u0442\u0435 \u043C\u0430\u0442\u0435\u0440\u0456\u0430\u043B\u0438, \u044F\u043A\u0438\u043C\u0438 \u043C\u0430\u0454\u0442\u0435 \u043F\u0440\u0430\u0432\u043E \u0434\u0456\u043B\u0438\u0442\u0438\u0441\u044F. \u041E\u0441\u0442\u0430\u0442\u043E\u0447\u043D\u0456 \u043F\u0443\u0431\u043B\u0456\u0447\u043D\u0456 \u0443\u043C\u043E\u0432\u0438 \u043F\u043E\u0442\u0440\u0435\u0431\u0443\u044E\u0442\u044C \u0437\u0430\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043D\u044F \u0432\u043B\u0430\u0441\u043D\u0438\u043A\u0430.", "These are the terms of the current test release. Log your own records and share content you have permission to share. Final public terms require owner approval.", "\u042D\u0442\u043E \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u0442\u0435\u0441\u0442\u043E\u0432\u043E\u0433\u043E \u0432\u044B\u043F\u0443\u0441\u043A\u0430. \u0412\u0435\u0434\u0438\u0442\u0435 \u0441\u043E\u0431\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438 \u0438 \u043F\u0443\u0431\u043B\u0438\u043A\u0443\u0439\u0442\u0435 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B, \u043A\u043E\u0442\u043E\u0440\u044B\u043C\u0438 \u0438\u043C\u0435\u0435\u0442\u0435 \u043F\u0440\u0430\u0432\u043E \u0434\u0435\u043B\u0438\u0442\u044C\u0441\u044F. \u041E\u043A\u043E\u043D\u0447\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0435 \u0443\u0441\u043B\u043E\u0432\u0438\u044F \u0443\u0442\u0432\u0435\u0440\u0436\u0434\u0430\u0435\u0442 \u0432\u043B\u0430\u0434\u0435\u043B\u0435\u0446.", "\u9019\u662F\u76EE\u524D\u6E2C\u8A66\u7248\u7684\u689D\u6B3E\u3002\u8ACB\u8A18\u9304\u81EA\u5DF1\u7684\u8CC7\u6599\uFF0C\u4E14\u53EA\u5206\u4EAB\u6709\u6B0A\u5206\u4EAB\u7684\u5167\u5BB9\u3002\u6B63\u5F0F\u516C\u958B\u689D\u6B3E\u9808\u7531\u64C1\u6709\u8005\u6838\u51C6\u3002"],
  rulesRespect: ["\u0421\u043F\u0456\u043B\u043A\u0443\u0439\u0442\u0435\u0441\u044F \u0437 \u043F\u043E\u0432\u0430\u0433\u043E\u044E. \u041D\u0430 \u043E\u0431\u0440\u0430\u0437\u0438, \u043F\u0435\u0440\u0435\u0441\u043B\u0456\u0434\u0443\u0432\u0430\u043D\u043D\u044F \u0447\u0438 \u0441\u043F\u0430\u043C \u043C\u043E\u0436\u043D\u0430 \u043F\u043E\u0441\u043A\u0430\u0440\u0436\u0438\u0442\u0438\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \u043C\u0435\u043D\u044E \u0434\u043E\u043F\u0438\u0441\u0443.", "Treat others with respect. Use the post reporting controls for harassment, abuse or spam.", "\u041E\u0431\u0449\u0430\u0439\u0442\u0435\u0441\u044C \u0443\u0432\u0430\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u043E. \u041D\u0430 \u043E\u0441\u043A\u043E\u0440\u0431\u043B\u0435\u043D\u0438\u044F, \u043F\u0440\u0435\u0441\u043B\u0435\u0434\u043E\u0432\u0430\u043D\u0438\u0435 \u0438 \u0441\u043F\u0430\u043C \u043C\u043E\u0436\u043D\u043E \u043F\u043E\u0436\u0430\u043B\u043E\u0432\u0430\u0442\u044C\u0441\u044F \u0447\u0435\u0440\u0435\u0437 \u043C\u0435\u043D\u044E \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0438.", "\u8ACB\u5C0A\u91CD\u4ED6\u4EBA\u3002\u82E5\u9047\u5230\u9A37\u64FE\u3001\u8FB1\u7F75\u6216\u5783\u573E\u5167\u5BB9\uFF0C\u8ACB\u4F7F\u7528\u8CBC\u6587\u6AA2\u8209\u529F\u80FD\u3002"],
  rulesData: ["\u041F\u0435\u0440\u0435\u0434 \u043F\u043E\u0448\u0438\u0440\u0435\u043D\u043D\u044F\u043C \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u0438\u0445 \u0434\u0430\u043D\u0438\u0445 \u0430\u0431\u043E \u043C\u0430\u0442\u0435\u0440\u0456\u0430\u043B\u0456\u0432 \u0456\u043D\u0448\u043E\u0457 \u043B\u044E\u0434\u0438\u043D\u0438 \u043E\u0442\u0440\u0438\u043C\u0430\u0439\u0442\u0435 \u0457\u0457 \u0434\u043E\u0437\u0432\u0456\u043B.", "Get permission before sharing another person\u2019s private information or materials.", "\u041F\u0435\u0440\u0435\u0434 \u043F\u0443\u0431\u043B\u0438\u043A\u0430\u0446\u0438\u0435\u0439 \u0447\u0443\u0436\u0438\u0445 \u043B\u0438\u0447\u043D\u044B\u0445 \u0434\u0430\u043D\u043D\u044B\u0445 \u0438\u043B\u0438 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u043E\u0432 \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u0435 \u0440\u0430\u0437\u0440\u0435\u0448\u0435\u043D\u0438\u0435.", "\u5206\u4EAB\u4ED6\u4EBA\u7684\u79C1\u5BC6\u8CC7\u8A0A\u6216\u7D20\u6750\u524D\u8ACB\u53D6\u5F97\u5C0D\u65B9\u540C\u610F\u3002"],
  frontView: ["\u0421\u043F\u0435\u0440\u0435\u0434\u0443", "Front", "\u0421\u043F\u0435\u0440\u0435\u0434\u0438", "\u6B63\u9762"],
  sideView: ["\u0417\u0431\u043E\u043A\u0443", "Side", "\u0421\u0431\u043E\u043A\u0443", "\u5074\u9762"],
  backView: ["\u0417\u0437\u0430\u0434\u0443", "Back", "\u0421\u0437\u0430\u0434\u0438", "\u80CC\u9762"],
  boneView: ["\u0421\u0445\u0435\u043C\u0430 \u0441\u043A\u0435\u043B\u0435\u0442\u0430", "Skeletal view", "\u0421\u0445\u0435\u043C\u0430 \u0441\u043A\u0435\u043B\u0435\u0442\u0430", "\u9AA8\u67B6\u793A\u610F"],
  squatAnimation: ["\u0410\u043D\u0456\u043C\u0430\u0446\u0456\u044F \u043F\u0440\u0438\u0441\u0456\u0434\u0430\u043D\u043D\u044F", "Squat animation", "\u0410\u043D\u0438\u043C\u0430\u0446\u0438\u044F \u043F\u0440\u0438\u0441\u0435\u0434\u0430\u043D\u0438\u044F", "\u6DF1\u8E72\u52D5\u756B"],
  modelZoom: ["\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u043C\u043E\u0434\u0435\u043B\u0456", "Model zoom", "\u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u043C\u043E\u0434\u0435\u043B\u0438", "\u6A21\u578B\u7E2E\u653E"],
  modelSpeed: ["\u0428\u0432\u0438\u0434\u043A\u0456\u0441\u0442\u044C \u0430\u043D\u0456\u043C\u0430\u0446\u0456\u0457", "Animation speed", "\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438", "\u52D5\u756B\u901F\u5EA6"],
  copyRoomLink: ["\u0421\u043A\u043E\u043F\u0456\u044E\u0432\u0430\u0442\u0438 \u0437\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F", "Copy invite link", "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u0435", "\u8907\u88FD\u9080\u8ACB\u9023\u7D50"],
  rotateInvite: ["\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u043A\u043E\u0434 \u0437\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F", "Rotate invite code", "\u0421\u043C\u0435\u043D\u0438\u0442\u044C \u043A\u043E\u0434 \u043F\u0440\u0438\u0433\u043B\u0430\u0448\u0435\u043D\u0438\u044F", "\u66F4\u63DB\u9080\u8ACB\u4EE3\u78BC"],
  rotateInviteConfirm: ["\u0417\u0430\u043C\u0456\u043D\u0438\u0442\u0438 \u043A\u043E\u0434? \u0421\u0442\u0430\u0440\u0456 \u043F\u043E\u0441\u0438\u043B\u0430\u043D\u043D\u044F \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u043D\u0443\u0442\u044C \u0434\u0456\u044F\u0442\u0438.", "Replace the code? Existing links will stop working.", "\u0417\u0430\u043C\u0435\u043D\u0438\u0442\u044C \u043A\u043E\u0434? \u0421\u0442\u0430\u0440\u044B\u0435 \u0441\u0441\u044B\u043B\u043A\u0438 \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u043D\u0443\u0442 \u0440\u0430\u0431\u043E\u0442\u0430\u0442\u044C.", "\u8981\u66F4\u63DB\u4EE3\u78BC\u55CE\uFF1F\u65E2\u6709\u9023\u7D50\u5C07\u5931\u6548\u3002"],
  leaveRoom: ["\u0412\u0438\u0439\u0442\u0438 \u0437 \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Leave room", "\u0412\u044B\u0439\u0442\u0438 \u0438\u0437 \u043A\u043E\u043C\u043D\u0430\u0442\u044B", "\u96E2\u958B\u623F\u9593"],
  roomRoster: ["\u0421\u043A\u043B\u0430\u0434 \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Room roster", "\u0421\u043E\u0441\u0442\u0430\u0432 \u043A\u043E\u043C\u043D\u0430\u0442\u044B", "\u623F\u9593\u6210\u54E1"],
  removeRoomMember: ["\u0412\u0438\u043B\u0443\u0447\u0438\u0442\u0438 \u0443\u0447\u0430\u0441\u043D\u0438\u043A\u0430", "Remove member", "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0430", "\u79FB\u9664\u6210\u54E1"],
  coachProgress: ["\u0417\u0432\u0456\u0442\u0438 \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "Coach reports", "\u041E\u0442\u0447\u0451\u0442\u044B \u0442\u0440\u0435\u043D\u0435\u0440\u0430", "\u6559\u7DF4\u5831\u544A"],
  coachConsentHelp: ["\u0422\u0440\u0435\u043D\u0435\u0440\u0443 \u0441\u0442\u0430\u043D\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u043A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u0456 \u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u0438\u0445 \u043F\u0440\u0438\u0437\u043D\u0430\u0447\u0435\u043D\u044C \u0446\u0456\u0454\u0457 \u043A\u0456\u043C\u043D\u0430\u0442\u0438 \u043F\u0456\u0441\u043B\u044F \u043D\u0430\u0434\u0430\u043D\u043D\u044F \u0437\u0433\u043E\u0434\u0438.", "Consent shares the count and duration of this room\u2019s completed assignments from now on.", "\u041F\u043E\u0441\u043B\u0435 \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u044F \u0442\u0440\u0435\u043D\u0435\u0440 \u0443\u0432\u0438\u0434\u0438\u0442 \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E \u0438 \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u043D\u044B\u0445 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0439 \u044D\u0442\u043E\u0439 \u043A\u043E\u043C\u043D\u0430\u0442\u044B.", "\u540C\u610F\u5F8C\uFF0C\u6559\u7DF4\u53EF\u67E5\u770B\u6B64\u623F\u9593\u5DF2\u5B8C\u6210\u8AB2\u8868\u7684\u6B21\u6578\u8207\u6642\u9593\u3002"],
  grantCoachConsent: ["\u0414\u043E\u0437\u0432\u043E\u043B\u0438\u0442\u0438 \u0437\u0432\u0456\u0442", "Allow reporting", "\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044C \u043E\u0442\u0447\u0451\u0442", "\u5141\u8A31\u67E5\u770B\u5831\u544A"],
  revokeCoachConsent: ["\u0412\u0456\u0434\u043A\u043B\u0438\u043A\u0430\u0442\u0438 \u0437\u0433\u043E\u0434\u0443", "Revoke consent", "\u041E\u0442\u043E\u0437\u0432\u0430\u0442\u044C \u0441\u043E\u0433\u043B\u0430\u0441\u0438\u0435", "\u64A4\u56DE\u540C\u610F"],
  roomCalendar: ["\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440 \u043A\u0456\u043C\u043D\u0430\u0442\u0438", "Room calendar", "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u043A\u043E\u043C\u043D\u0430\u0442\u044B", "\u623F\u9593\u65E5\u66C6"],
  sessionStart: ["\u041F\u043E\u0447\u0430\u0442\u043E\u043A \u0437\u0430\u043D\u044F\u0442\u0442\u044F", "Session start", "\u041D\u0430\u0447\u0430\u043B\u043E \u0437\u0430\u043D\u044F\u0442\u0438\u044F", "\u8AB2\u7A0B\u958B\u59CB"],
  scheduleSession: ["\u0417\u0430\u043F\u043B\u0430\u043D\u0443\u0432\u0430\u0442\u0438 \u0437\u0430\u043D\u044F\u0442\u0442\u044F", "Schedule session", "\u0417\u0430\u043F\u043B\u0430\u043D\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0437\u0430\u043D\u044F\u0442\u0438\u0435", "\u5B89\u6392\u8AB2\u7A0B"],
  sessionCancelled: ["\u0421\u043A\u0430\u0441\u043E\u0432\u0430\u043D\u043E", "Cancelled", "\u041E\u0442\u043C\u0435\u043D\u0435\u043D\u043E", "\u5DF2\u53D6\u6D88"],
  cancelSession: ["\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438 \u0437\u0430\u043D\u044F\u0442\u0442\u044F", "Cancel session", "\u041E\u0442\u043C\u0435\u043D\u0438\u0442\u044C \u0437\u0430\u043D\u044F\u0442\u0438\u0435", "\u53D6\u6D88\u8AB2\u7A0B"],
  attendance: ["\u0412\u0456\u0434\u0432\u0456\u0434\u0443\u0432\u0430\u043D\u0456\u0441\u0442\u044C", "Attendance", "\u041F\u043E\u0441\u0435\u0449\u0430\u0435\u043C\u043E\u0441\u0442\u044C", "\u51FA\u5E2D\u7D00\u9304"],
  attendance_present: ["\u041F\u0440\u0438\u0441\u0443\u0442\u043D\u0456\u0439", "Present", "\u041F\u0440\u0438\u0441\u0443\u0442\u0441\u0442\u0432\u043E\u0432\u0430\u043B", "\u51FA\u5E2D"],
  attendance_absent: ["\u0412\u0456\u0434\u0441\u0443\u0442\u043D\u0456\u0439", "Absent", "\u041E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u043E\u0432\u0430\u043B", "\u7F3A\u5E2D"],
  attendance_excused: ["\u041F\u043E\u0432\u0430\u0436\u043D\u0430 \u043F\u0440\u0438\u0447\u0438\u043D\u0430", "Excused", "\u0423\u0432\u0430\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u0430\u044F \u043F\u0440\u0438\u0447\u0438\u043D\u0430", "\u8ACB\u5047"],
  comment: ["\u041A\u043E\u043C\u0435\u043D\u0442\u0430\u0440", "Comment", "\u041A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0439", "\u7559\u8A00"],
  comments: ["\u041E\u0431\u0433\u043E\u0432\u043E\u0440\u0435\u043D\u043D\u044F", "Discussion", "\u041E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0435", "\u8A0E\u8AD6"],
  verifiedResults: ["\u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0435\u043D\u0456 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0438", "Verified results", "\u041F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043D\u044B\u0435 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B", "\u5DF2\u9A57\u8B49\u7D50\u679C"],
  seconds: ["\u0421\u0435\u043A\u0443\u043D\u0434\u0438", "Seconds", "\u0421\u0435\u043A\u0443\u043D\u0434\u044B", "\u79D2"],
  grams: ["\u0413\u0440\u0430\u043C\u0438", "Grams", "\u0413\u0440\u0430\u043C\u043C\u044B", "\u516C\u514B"],
  submitResult: ["\u041F\u043E\u0434\u0430\u0442\u0438 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442", "Submit result", "\u041F\u043E\u0434\u0430\u0442\u044C \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442", "\u63D0\u4EA4\u7D50\u679C"],
  result_submitted: ["\u041E\u0447\u0456\u043A\u0443\u0454 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u043A\u0438", "Awaiting review", "\u041E\u0436\u0438\u0434\u0430\u0435\u0442 \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438", "\u7B49\u5F85\u5BE9\u67E5"],
  result_verified: ["\u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043E", "Verified", "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E", "\u5DF2\u9A57\u8B49"],
  result_rejected: ["\u0412\u0456\u0434\u0445\u0438\u043B\u0435\u043D\u043E", "Rejected", "\u041E\u0442\u043A\u043B\u043E\u043D\u0435\u043D\u043E", "\u5DF2\u62D2\u7D55"],
  trainingRecent: ["\u0417\u0430\u043D\u044F\u0442\u044C \u0437\u0430 7 \u0434\u043D\u0456\u0432", "Sessions in 7 days", "\u0417\u0430\u043D\u044F\u0442\u0438\u0439 \u0437\u0430 7 \u0434\u043D\u0435\u0439", "\u8FD1\u4E03\u65E5\u8AB2\u7A0B\u6578"],
  lighterVolume: ["\u041F\u043E\u043B\u0435\u0433\u0448\u0435\u043D\u0438\u0439 \u0432\u0430\u0440\u0456\u0430\u043D\u0442", "Lighter plan", "\u041E\u0431\u043B\u0435\u0433\u0447\u0451\u043D\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442", "\u8F03\u8F15\u91CF\u8AB2\u8868"],
  standardVolume: ["\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u0438\u0439 \u0432\u0430\u0440\u0456\u0430\u043D\u0442", "Standard plan", "\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u044B\u0439 \u0432\u0430\u0440\u0438\u0430\u043D\u0442", "\u6A19\u6E96\u8AB2\u8868"],
  trainingFortnight: ["\u041E\u0441\u0442\u0430\u043D\u043D\u0456 14 \u0434\u043D\u0456\u0432", "Last 14 days", "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u0438\u0435 14 \u0434\u043D\u0435\u0439", "\u6700\u8FD1 14 \u5929"],
  previousFortnight: ["\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456 14 \u0434\u043D\u0456\u0432", "Previous 14 days", "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0438\u0435 14 \u0434\u043D\u0435\u0439", "\u524D\u4E00\u500B 14 \u5929"],
  animateExercise: ["\u0410\u043D\u0456\u043C\u0443\u0432\u0430\u0442\u0438 \u0432\u043F\u0440\u0430\u0432\u0443", "Animate exercise", "\u0410\u043D\u0438\u043C\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0435", "\u64AD\u653E\u52D5\u4F5C\u52D5\u756B"],
  primaryMuscles: ["\u041E\u0441\u043D\u043E\u0432\u043D\u0456 \u043C\u2019\u044F\u0437\u0438", "Primary muscles", "\u041E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u043C\u044B\u0448\u0446\u044B", "\u4E3B\u8981\u808C\u7FA4"],
  secondaryMuscles: ["\u0414\u043E\u043F\u043E\u043C\u0456\u0436\u043D\u0456 \u043C\u2019\u044F\u0437\u0438", "Secondary muscles", "\u0412\u0441\u043F\u043E\u043C\u043E\u0433\u0430\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043C\u044B\u0448\u0446\u044B", "\u8F14\u52A9\u808C\u7FA4"],
  trainingCircuit: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043B\u044C\u043D\u0435 \u043A\u043E\u043B\u043E", "Training circuit", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u0447\u043D\u044B\u0439 \u043A\u0440\u0443\u0433", "\u5FAA\u74B0\u8A13\u7DF4"],
  zeroSmallSpace: ["\u0420\u0443\u0445 \u0443 \u043D\u0435\u0432\u0435\u043B\u0438\u043A\u043E\u043C\u0443 \u043F\u0440\u0438\u043C\u0456\u0449\u0435\u043D\u043D\u0456", "Small-space movement", "\u0414\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \u0432 \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u043C \u043F\u043E\u043C\u0435\u0449\u0435\u043D\u0438\u0438", "\u5C0F\u7A7A\u9593\u6D3B\u52D5"],
  zeroSmallSpaceHelp: ["\u0420\u0443\u0445\u0430\u0439\u0442\u0435\u0441\u044F \u0432 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E\u043C\u0443 \u0442\u0435\u043C\u043F\u0456, \u0437\u0432\u0456\u043B\u044C\u043D\u0456\u0442\u044C \u043F\u0440\u043E\u0441\u0442\u0456\u0440 \u0431\u0456\u043B\u044F \u0441\u0442\u0456\u043D\u0438.", "Move at a comfortable pace and clear space beside a wall.", "\u0414\u0432\u0438\u0433\u0430\u0439\u0442\u0435\u0441\u044C \u0432 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E\u043C \u0442\u0435\u043C\u043F\u0435 \u0438 \u043E\u0441\u0432\u043E\u0431\u043E\u0434\u0438\u0442\u0435 \u043C\u0435\u0441\u0442\u043E \u0443 \u0441\u0442\u0435\u043D\u044B.", "\u4EE5\u8212\u9069\u7684\u7BC0\u594F\u6D3B\u52D5\uFF0C\u4E26\u6E05\u7A7A\u7246\u908A\u7A7A\u9593\u3002"],
  zeroMat: ["\u0412\u043F\u0440\u0430\u0432\u0438 \u043D\u0430 \u043F\u0456\u0434\u043B\u043E\u0437\u0456", "Floor circuit", "\u0423\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u044F \u043D\u0430 \u043F\u043E\u043B\u0443", "\u5730\u677F\u5FAA\u74B0"],
  zeroMatHelp: ["\u0412\u0438\u043A\u043E\u043D\u0443\u0439\u0442\u0435 \u043F\u043E\u0432\u0456\u043B\u044C\u043D\u043E \u043D\u0430 \u0441\u0442\u0456\u0439\u043A\u0456\u0439 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u0456. \u0412\u0456\u0434\u043F\u043E\u0447\u0438\u0432\u0430\u0439\u0442\u0435 \u043C\u0456\u0436 \u0432\u043F\u0440\u0430\u0432\u0430\u043C\u0438.", "Move slowly on a stable surface and rest between exercises.", "\u0414\u0432\u0438\u0433\u0430\u0439\u0442\u0435\u0441\u044C \u043C\u0435\u0434\u043B\u0435\u043D\u043D\u043E \u043D\u0430 \u0443\u0441\u0442\u043E\u0439\u0447\u0438\u0432\u043E\u0439 \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u0438 \u0438 \u043E\u0442\u0434\u044B\u0445\u0430\u0439\u0442\u0435 \u043C\u0435\u0436\u0434\u0443 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u044F\u043C\u0438.", "\u5728\u7A69\u5B9A\u8868\u9762\u7DE9\u6162\u7DF4\u7FD2\uFF0C\u6BCF\u500B\u52D5\u4F5C\u4E4B\u9593\u4F11\u606F\u3002"],
  monthlyHabitTotal: ["\u0412\u0456\u0434\u043C\u0456\u0442\u043E\u043A \u0437\u0430 \u043C\u0456\u0441\u044F\u0446\u044C", "Monthly marks", "\u041E\u0442\u043C\u0435\u0442\u043E\u043A \u0437\u0430 \u043C\u0435\u0441\u044F\u0446", "\u672C\u6708\u5B8C\u6210\u6B21\u6578"],
  trackingDate: ["\u0414\u0430\u0442\u0430 \u0432\u0456\u0434\u043C\u0456\u0442\u043A\u0438", "Tracking date", "\u0414\u0430\u0442\u0430 \u043E\u0442\u043C\u0435\u0442\u043A\u0438", "\u8A18\u9304\u65E5\u671F"],
  habitMarkDay: ["\u041F\u043E\u0437\u043D\u0430\u0447\u0438\u0442\u0438 \u0434\u0435\u043D\u044C", "Mark day", "\u041E\u0442\u043C\u0435\u0442\u0438\u0442\u044C \u0434\u0435\u043D\u044C", "\u6A19\u8A18\u65E5\u671F"],
  skip: ["\u0414\u043E \u043E\u0441\u043D\u043E\u0432\u043D\u043E\u0433\u043E \u0432\u043C\u0456\u0441\u0442\u0443", "Skip to content", "\u041F\u0435\u0440\u0435\u0439\u0442\u0438 \u043A \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u043C\u0443", "\u8DF3\u5230\u4E3B\u8981\u5167\u5BB9"],
  commentReports: ["\u0421\u043A\u0430\u0440\u0433\u0438 \u043D\u0430 \u043A\u043E\u043C\u0435\u043D\u0442\u0430\u0440\u0456", "Comment reports", "\u0416\u0430\u043B\u043E\u0431\u044B \u043D\u0430 \u043A\u043E\u043C\u043C\u0435\u043D\u0442\u0430\u0440\u0438\u0438", "\u7559\u8A00\u6AA2\u8209"],
  dismissReport: ["\u0412\u0456\u0434\u0445\u0438\u043B\u0438\u0442\u0438 \u0441\u043A\u0430\u0440\u0433\u0443", "Dismiss report", "\u041E\u0442\u043A\u043B\u043E\u043D\u0438\u0442\u044C \u0436\u0430\u043B\u043E\u0431\u0443", "\u99C1\u56DE\u6AA2\u8209"],
  zeroPosterior: ["\u0417\u0430\u0434\u043D\u044F \u0433\u0440\u0443\u043F\u0430 \u043C\u2019\u044F\u0437\u0456\u0432", "Posterior chain", "\u0417\u0430\u0434\u043D\u044F\u044F \u0433\u0440\u0443\u043F\u043F\u0430 \u043C\u044B\u0448\u0446", "\u5F8C\u5074\u808C\u7FA4"],
  zeroPosteriorHelp: ["\u041F\u043E\u0447\u0438\u043D\u0430\u0439\u0442\u0435 \u0437 \u043D\u0435\u0432\u0435\u043B\u0438\u043A\u043E\u0457 \u0430\u043C\u043F\u043B\u0456\u0442\u0443\u0434\u0438 \u0442\u0430 \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u0439\u0442\u0435 \u0440\u0456\u0432\u043D\u0438\u0439 \u0442\u0435\u043C\u043F.", "Start with a small range of motion and keep a steady pace.", "\u041D\u0430\u0447\u043D\u0438\u0442\u0435 \u0441 \u043D\u0435\u0431\u043E\u043B\u044C\u0448\u043E\u0439 \u0430\u043C\u043F\u043B\u0438\u0442\u0443\u0434\u044B \u0438 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u0439\u0442\u0435 \u0440\u043E\u0432\u043D\u044B\u0439 \u0442\u0435\u043C\u043F.", "\u5F9E\u5C0F\u5E45\u5EA6\u958B\u59CB\uFF0C\u4FDD\u6301\u7A69\u5B9A\u7BC0\u594F\u3002"],
  pauseAdmission: ["\u041F\u0440\u0438\u0437\u0443\u043F\u0438\u043D\u0438\u0442\u0438 \u0432\u0441\u0442\u0443\u043F", "Pause room admission", "\u041F\u0440\u0438\u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0441\u0442\u0443\u043F", "\u66AB\u505C\u65B0\u6210\u54E1\u52A0\u5165"],
  openAdmission: ["\u0412\u0456\u0434\u043D\u043E\u0432\u0438\u0442\u0438 \u0432\u0441\u0442\u0443\u043F", "Resume room admission", "\u0412\u043E\u0437\u043E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0432\u0441\u0442\u0443\u043F", "\u6062\u5FA9\u65B0\u6210\u54E1\u52A0\u5165"],
  planTemplate: ["\u0413\u043E\u0442\u043E\u0432\u0430 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0430", "Training template", "\u0413\u043E\u0442\u043E\u0432\u0430\u044F \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u0430", "\u8A13\u7DF4\u7BC4\u672C"],
  templateBodyweight: ["\u0421\u0438\u043B\u043E\u0432\u0430 \u0431\u0435\u0437 \u043E\u0431\u043B\u0430\u0434\u043D\u0430\u043D\u043D\u044F", "Bodyweight strength", "\u0421\u0438\u043B\u043E\u0432\u0430\u044F \u0431\u0435\u0437 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044F", "\u5F92\u624B\u808C\u529B"],
  templateStability: ["\u0421\u0442\u0430\u0431\u0456\u043B\u044C\u043D\u0456\u0441\u0442\u044C \u043A\u043E\u0440\u043F\u0443\u0441\u0443", "Core stability", "\u0421\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043A\u043E\u0440\u043F\u0443\u0441\u0430", "\u6838\u5FC3\u7A69\u5B9A"],
  templateDumbbell: ["\u0421\u0438\u043B\u043E\u0432\u0430 \u0437 \u0433\u0430\u043D\u0442\u0435\u043B\u044F\u043C\u0438", "Dumbbell strength", "\u0421\u0438\u043B\u043E\u0432\u0430\u044F \u0441 \u0433\u0430\u043D\u0442\u0435\u043B\u044F\u043C\u0438", "\u555E\u9234\u808C\u529B"],
  systemHealth: ["\u0421\u0442\u0430\u043D \u0441\u0438\u0441\u0442\u0435\u043C\u0438", "System health", "\u0421\u043E\u0441\u0442\u043E\u044F\u043D\u0438\u0435 \u0441\u0438\u0441\u0442\u0435\u043C\u044B", "\u7CFB\u7D71\u72C0\u614B"],
  cloudRequests: ["\u0417\u0430\u043F\u0438\u0442\u0438 \u0434\u043E \u043C\u043E\u0434\u0435\u043B\u0456 \u0441\u044C\u043E\u0433\u043E\u0434\u043D\u0456", "Model requests today", "\u0417\u0430\u043F\u0440\u043E\u0441\u044B \u043A \u043C\u043E\u0434\u0435\u043B\u0438 \u0441\u0435\u0433\u043E\u0434\u043D\u044F", "\u4ECA\u65E5\u6A21\u578B\u8ACB\u6C42"]
};
var translator = /* @__PURE__ */ __name((locale) => (key) => strings[key][locales.indexOf(locale)], "translator");

// ../../iron-force/src/exercises.ts
var groups = ["chest", "back", "shoulders", "arms", "core", "glutes", "quads", "hamstrings", "calves", "cardio"];
var groupNames = {
  chest: ["\u0413\u0440\u0443\u0434\u0438", "Chest", "\u0413\u0440\u0443\u0434\u044C", "\u80F8\u90E8"],
  back: ["\u0421\u043F\u0438\u043D\u0430", "Back", "\u0421\u043F\u0438\u043D\u0430", "\u80CC\u90E8"],
  shoulders: ["\u041F\u043B\u0435\u0447\u0456", "Shoulders", "\u041F\u043B\u0435\u0447\u0438", "\u80A9\u90E8"],
  arms: ["\u0420\u0443\u043A\u0438", "Arms", "\u0420\u0443\u043A\u0438", "\u624B\u81C2"],
  core: ["\u041A\u043E\u0440\u043F\u0443\u0441", "Core", "\u041A\u043E\u0440\u043F\u0443\u0441", "\u6838\u5FC3"],
  glutes: ["\u0421\u0456\u0434\u043D\u0438\u0446\u0456", "Glutes", "\u042F\u0433\u043E\u0434\u0438\u0446\u044B", "\u81C0\u90E8"],
  quads: ["\u041F\u0435\u0440\u0435\u0434\u043D\u044F \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u044F \u0441\u0442\u0435\u0433\u043D\u0430", "Quadriceps", "\u041F\u0435\u0440\u0435\u0434\u043D\u044F\u044F \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u044C \u0431\u0435\u0434\u0440\u0430", "\u80A1\u56DB\u982D\u808C"],
  hamstrings: ["\u0417\u0430\u0434\u043D\u044F \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u044F \u0441\u0442\u0435\u0433\u043D\u0430", "Hamstrings", "\u0417\u0430\u0434\u043D\u044F\u044F \u043F\u043E\u0432\u0435\u0440\u0445\u043D\u043E\u0441\u0442\u044C \u0431\u0435\u0434\u0440\u0430", "\u817F\u5F8C\u808C"],
  calves: ["\u041B\u0438\u0442\u043A\u0438", "Calves", "\u0418\u043A\u0440\u044B", "\u5C0F\u817F"],
  cardio: ["\u041A\u0430\u0440\u0434\u0456\u043E", "Cardio", "\u041A\u0430\u0440\u0434\u0438\u043E", "\u6709\u6C27"]
};
var local = /* @__PURE__ */ __name((labels, locale) => labels[locales.indexOf(locale)], "local");
var exercises = [ /* zero-catalog:exercises:start */
  {"id":"hip-abduction","group":"glutes","equipment":"bodyweight","name":["Відведення стегна стоячи","Standing hip abduction","Отведение бедра стоя","站姿髖外展"],"cue":["Тримайте таз рівно, плавно відводьте ногу вбік. За потреби тримайтеся за опору.","Keep your pelvis level and slowly move the leg sideways. Use a stable support if needed.","Держите таз ровно и плавно отводите ногу в сторону. При необходимости держитесь за опору.","保持骨盆水平，慢慢將腿抬向側面。必要時扶著穩固支撐物。"],"category":"limited","muscles":["glutes","core"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Нахил корпусу вбік і ривок ногою","Leaning the torso sideways and swinging the leg","Наклон корпуса вбок и мах ногой","身體側傾並甩腿"],"precautions":["Не виконуйте при гострому болю в стегні","Avoid with acute hip pain","Не выполняйте при острой боли в бедре","髖部急性疼痛時避免"],"variant":["Менша амплітуда або рука на опорі","Smaller range or a hand on support","Меньшая амплитуда или рука на опоре","縮小幅度或扶著支撐物"]},
  {"id":"hip-hinge","group":"hamstrings","equipment":"bodyweight","name":["Нахил із відведенням таза","Bodyweight hip hinge","Наклон с отведением таза","徒手髖鉸鏈"],"cue":["Злегка зігніть коліна, відведіть таз назад і поверніться у вертикальне положення.","Soften your knees, push your hips back and return to standing.","Слегка согните колени, отведите таз назад и вернитесь в вертикальное положение.","微屈雙膝，臀部向後推，再回到站姿。"],"category":"strength","muscles":["hamstrings","glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Округлення спини і присідання замість нахилу","Rounding the back and squatting instead of hinging","Округление спины и присед вместо наклона","背部彎曲且用深蹲代替鉸鏈"],"precautions":["Стоп за болю в попереку","Stop if your lower back hurts","Стоп при боли в пояснице","下背疼痛時停止"],"variant":["Руки на стегнах, менша глибина нахилу","Hands on thighs, shallower hinge","Руки на бёдрах, меньшая глубина","雙手扶大腿，動作幅度減小"]},
  {"id":"squat","group":"quads","equipment":"bodyweight","name":["Присідання","Squat","Приседание","深蹲"],"cue":["Згинайте стегна й коліна, тримайте п’яти на підлозі.","Bend at the hips and knees and keep your heels down.","Сгибайте таз и колени, держите пятки на полу.","彎曲髖與膝，腳跟保持著地。"],"category":"bodyweight","muscles":["quads","glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":10,"max":20},"mistakes":["Коліна завалюються всередину, п’яти відриваються","Knees caving inward, heels lifting","Колени заваливаются внутрь, пятки отрываются","膝蓋內扣、腳跟離地"],"precautions":["Не сідайте глибше, ніж дозволяє комфорт у колінах","Do not squat deeper than your knees comfortably allow","Не приседайте глубже комфортного положения коленей","不要蹲得比膝蓋舒適範圍更深"],"variant":["Сідайте на стілець і вставайте","Sit down to a chair and stand up","Садитесь на стул и вставайте","坐上椅子再站起"]},
  {"id":"wall-pushup","group":"chest","equipment":"bodyweight","name":["Віджимання від стіни","Wall push-up","Отжимание от стены","牆壁伏地挺身"],"cue":["Долоні на стіні, тіло пряме. Наблизьте груди до стіни та відштовхніться.","Place hands on the wall, keep your body straight, lower your chest and press away.","Ладони на стене, корпус прямой. Приблизьте грудь к стене и оттолкнитесь.","雙手扶牆，身體挺直，讓胸靠近牆後推開。"],"category":"wall","muscles":["chest","shoulders","arms"],"difficulty":1,"inventory":"wall","dose":{"kind":"reps","min":8,"max":20},"mistakes":["Прогин попереку і занадто широкі руки","Sagging lower back and hands too wide","Прогиб поясницы и слишком широкие руки","下背塌陷、雙手過寬"],"precautions":["Голову тримайте рівно, без ривків","Keep your head steady, no jerking","Держите голову ровно, без рывков","頭部保持穩定，避免猛拉"],"variant":["Відстань стоп ближче до стіни","Feet closer to the wall","Стопы ближе к стене","雙腳更靠近牆面"]},
  {"id":"bridge","group":"glutes","equipment":"bodyweight","name":["Сідничний міст","Glute bridge","Ягодичный мост","臀橋"],"cue":["Лежачи на спині із зігнутими колінами, піднімайте таз, не прогинаючи поперек.","Lie on your back with bent knees and lift your hips without arching your lower back.","Лягте на спину, согните колени и поднимайте таз без прогиба поясницы.","仰躺屈膝，抬起髖部，避免下背拱起。"],"category":"bodyweight","muscles":["glutes","hamstrings"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":10,"max":20},"mistakes":["Перерозгинання попереку замість роботи сідниць","Arching the lower back instead of using glutes","Переразгибание поясницы вместо ягодиц","用下背過度伸展代替臀部發力"],"precautions":["Шия і плечі розслаблені на підлозі","Keep neck and shoulders relaxed on the floor","Шея и плечи расслаблены на полу","頸部與肩膀放鬆貼地"],"variant":["Піднімайте таз лише до половини","Lift hips only halfway","Поднимайте таз только наполовину","僅將髖部抬起一半"]},
  {"id":"bird-dog","group":"core","equipment":"bodyweight","name":["Підйом протилежних руки й ноги","Bird dog","Подъём противоположных руки и ноги","鳥狗式"],"cue":["Стійте на долонях і колінах. Почергово витягуйте протилежні кінцівки, не повертаючи таз.","On hands and knees, extend opposite limbs without rotating the pelvis.","Встаньте на четвереньки и вытягивайте противоположные конечности без поворота таза.","四足跪姿，伸直對側手腳，骨盆保持穩定。"],"category":"recovery","muscles":["core","back"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Поворот таза і прогин попереку","Rotating pelvis and arching the back","Поворот таза и прогиб поясницы","骨盆轉動、下背拱起"],"precautions":["Руки під плечима, коліна під стегнами","Hands under shoulders, knees under hips","Руки под плечами, колени под бёдрами","雙手位於肩下，雙膝位於髖下"],"variant":["Витягуйте лише ногу або лише руку","Extend only a leg or only an arm","Вытягивайте только ногу или только руку","只伸直腿或只伸直手臂"]},
  {"id":"march","group":"cardio","equipment":"bodyweight","name":["Ходьба на місці","March in place","Ходьба на месте","原地踏步"],"cue":["Піднімайте стопи почергово в комфортному темпі.","Lift each foot in turn at a comfortable pace.","Поочерёдно поднимайте стопы в комфортном темпе.","以舒適速度交替抬腳。"],"category":"cardio","muscles":["cardio","quads"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Занадто швидкий темп без контролю постави","Too fast without posture control","Слишком быстрый темп без контроля осанки","速度過快導致姿勢失控"],"precautions":["При запамороченні тримайтеся за опору","Hold support if dizzy","При головокружении держитесь за опору","頭暈時扶著支撐物"],"variant":["Нижчі підйоми стегон, повільніший темп","Lower thigh lifts, slower pace","Более низкие подъёмы бедра, медленнее темп","降低抬腿高度，放慢節奏"]},
  {"id":"calf-raise","group":"calves","equipment":"bodyweight","name":["Підйом на носки","Calf raise","Подъём на носки","提踵"],"cue":["Піднімайте п’яти плавно й так само опускайте. За потреби тримайтеся за опору.","Rise onto your toes and lower slowly. Use a stable support if needed.","Поднимайте и опускайте пятки плавно. При необходимости держитесь за опору.","緩慢抬起並放下腳跟，可扶穩固支撐物。"],"category":"limited","muscles":["calves"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":12,"max":25},"mistakes":["Пружинні ривки та неповна амплітуда","Bouncing and partial range","Пружинные рывки и неполная амплитуда","彈跳與幅度不完整"],"precautions":["За болю в ахіллі зменшіть висоту підйому","Reduce height with Achilles pain","При боли в ахилле уменьшите высоту подъёма","跟腱疼痛時降低抬升高度"],"variant":["Обидві стопи, тримаючись за опору","Both feet while holding support","Обе стопы с опорой руками","雙腳進行並扶著支撐物"]},
  {"id":"dead-bug","group":"core","equipment":"bodyweight","name":["Протилежне опускання руки й ноги","Dead bug","Противоположное опускание руки и ноги","死蟲式"],"cue":["Лежачи на спині, повільно опускайте протилежні руку й ногу зі стійким корпусом.","Lie on your back and slowly lower opposite limbs with a stable torso.","Лягте на спину и медленно опускайте противоположные конечности со стабильным корпусом.","仰躺，核心穩定，緩慢放下對側手腳。"],"category":"recovery","muscles":["core"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Поперек відривається від підлоги","Lower back lifts off the floor","Поясница отрывается от пола","下背離開地面"],"precautions":["Рух у межах, де поперек лишається притиснутим","Move only while lower back stays pressed down","Двигайтесь только пока поясница прижата","僅在下背保持貼地時動作"],"variant":["Опускайте лише ноги або лише руки","Lower only legs or only arms","Опускайте только ноги или только руки","只放下腿或只放下手臂"]},
  {"id":"bandless-row","group":"back","equipment":"bodyweight","name":["Зведення лопаток лежачи","Prone scapular squeeze","Сведение лопаток лёжа","俯臥夾背"],"cue":["Лежачи на животі, плавно зводьте лопатки з руками у формі W.","Lie face down and gently draw shoulder blades together with arms in a W.","Лёжа на животе, мягко сведите лопатки с руками в форме W.","俯臥，手臂呈 W 字形，輕輕收攏肩胛骨。"],"category":"bodyweight","muscles":["back","shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Підйом голови і ривок корпусом","Lifting the head and jerking the torso","Подъём головы и рывок корпусом","抬頭且身體猛晃"],"precautions":["Чоло або щока на підлозі, шия розслаблена","Forehead or cheek on the floor, neck relaxed","Лоб или щека на полу, шея расслаблена","額頭或臉頰貼地，頸部放鬆"],"variant":["Руки вздовж тіла, підйом лише на кілька сантиметрів","Arms by sides, lift only a few centimeters","Руки вдоль тела, подъём лишь на несколько сантиметров","雙臂貼身，僅抬高數公分"]},
  {"id":"row","group":"back","equipment":"dumbbells","name":["Тяга гантелі","Dumbbell row","Тяга гантели","啞鈴划船"],"cue":["Стабілізуйте корпус і ведіть лікоть назад біля тулуба.","Brace your torso and guide your elbow back near your side.","Стабилизируйте корпус и ведите локоть назад вдоль туловища.","穩定核心，讓手肘貼近身側往後拉。"]},
  {"id":"rdl","group":"hamstrings","equipment":"dumbbells","name":["Румунська тяга з гантелями","Dumbbell Romanian deadlift","Румынская тяга с гантелями","啞鈴羅馬尼亞硬舉"],"cue":["Відводьте таз назад, тримайте гантелі біля ніг і коліна м’якими.","Push the hips back, keep weights close to your legs and knees soft.","Отводите таз назад, держите гантели рядом с ногами, колени слегка согнуты.","臀部後移，啞鈴靠近腿部，膝蓋微彎。"]},
  {"id":"shoulder-press","group":"shoulders","equipment":"dumbbells","name":["Жим гантелей над головою","Dumbbell overhead press","Жим гантелей над головой","啞鈴肩推"],"cue":["Піднімайте гантелі з рівним корпусом, без ривка.","Press the weights overhead with a stable torso and no jerking.","Жмите гантели вверх со стабильным корпусом, без рывка.","核心穩定，平順將啞鈴推過頭頂。"]},
  {"id":"curl","group":"arms","equipment":"dumbbells","name":["Згинання рук із гантелями","Dumbbell curl","Сгибание рук с гантелями","啞鈴彎舉"],"cue":["Згинайте лікті, тримаючи плечі нерухомими.","Bend your elbows while keeping the upper arms still.","Сгибайте локти, удерживая плечи неподвижными.","彎曲手肘，上臂保持不動。"]},
  {"id":"breath-arm-raise","group":"cardio","equipment":"bodyweight","name":["Підйом рук із диханням","Breathing arm raises","Подъём рук с дыханием","呼吸舉臂"],"cue":["На вдиху плавно піднімайте руки вгору, на видиху опускайте.","Inhale while raising arms overhead, exhale while lowering.","На вдохе плавно поднимайте руки вверх, на выдохе опускайте.","吸氣時雙手上舉，呼氣時放下。"],"category":"warmup","muscles":["cardio","shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Затримка дихання і ривки плечей","Holding breath and shrugging","Задержка дыхания и подъём плеч","憋氣與聳肩"],"precautions":["Виконуйте в комфортній амплітуді","Use a comfortable range","Выполняйте в комфортной амплитуде","使用舒適的幅度"],"variant":["Піднімайте руки лише до рівня плечей","Raise arms only to shoulder height","Поднимайте руки лишь до уровня плеч","雙手僅抬至肩高"]},
  {"id":"neck-rolls","group":"shoulders","equipment":"bodyweight","name":["Плавні повороти шиї","Gentle neck mobility","Плавные повороты шеи","頸部緩慢活動"],"cue":["Повільно повертайте голову вбік і вниз, без повних кіл назад.","Slowly turn head sideways and down, without full backward circles.","Медленно поворачивайте голову вбок и вниз, без полных кругов назад.","緩慢將頭轉向側面與下方，不要完整向後繞圈。"],"category":"warmup","muscles":["shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":4,"max":8},"mistakes":["Різкі рухи і повні кругові обертання назад","Fast movements and full backward circles","Резкие движения и полные круговые вращения назад","動作過快與完整向後繞圈"],"precautions":["За болю або запаморочення зупиніться","Stop with pain or dizziness","Остановитесь при боли или головокружении","疼痛或頭暈時停止"],"variant":["Лише повороти голова-вліво/вправо","Only left/right head turns","Только повороты головы влево/вправо","僅左右轉頭"]},
  {"id":"shoulder-rolls","group":"shoulders","equipment":"bodyweight","name":["Обертання плечей","Shoulder rolls","Вращения плечами","肩膀繞圈"],"cue":["Плавно обертайте плечима вперед і назад невеликою амплітудою.","Gently roll shoulders forward and backward with small circles.","Плавно вращайте плечами вперёд и назад с малой амплитудой.","以小幅度緩慢向前、向後繞肩。"],"category":"warmup","muscles":["shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Велика амплітуда з ривком","Large jerky circles","Большая амплитуда с рывком","大幅度且猛晃"],"precautions":["За болю в плечі зменшіть амплітуду","Reduce range with shoulder pain","При боли в плече уменьшите амплитуду","肩膀疼痛時減小幅度"],"variant":["Одна рука за раз","One arm at a time","Одна рука за раз","一次一隻手"]},
  {"id":"standing-twist","group":"core","equipment":"bodyweight","name":["Повороти корпусу стоячи","Standing torso twists","Повороты корпуса стоя","站姿轉體"],"cue":["Тримайте таз рівно, плавно повертайте корпус убік без болю.","Keep pelvis steady and gently rotate your torso sideways without pain.","Держите таз ровно и плавно поворачивайте корпус вбок без боли.","保持骨盆穩定，無痛地緩慢轉動上身。"],"category":"warmup","muscles":["core"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Ривки та обертання лише руками","Jerking and rotating only the arms","Рывки и повороты только руками","猛轉且只動手臂"],"precautions":["За болю в попереку обмежте амплітуду","Limit range with lower-back pain","При боли в пояснице ограничьте амплитуду","下背疼痛時限制幅度"],"variant":["Руки схрещені на грудях, малі повороти","Arms crossed on chest, small turns","Руки скрещены на груди, малые повороты","雙臂交叉於胸前，小幅轉動"]},
  {"id":"ankle-circles","group":"calves","equipment":"bodyweight","name":["Обертання гомілковостопів","Ankle circles","Вращения стопами","腳踝繞圈"],"cue":["Стоячи на одній нозі або сидячи, плавно обертайте стопу в обидва боки.","Standing on one leg or seated, gently circle each foot both ways.","Стоя на одной ноге или сидя, плавно вращайте стопу в обе стороны.","單腳站立或坐姿，將每隻腳緩慢向兩側繞圈。"],"category":"warmup","muscles":["calves"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Рухи всією ногою замість стопи","Moving the whole leg instead of the foot","Движение всей ногой вместо стопы","移動整條腿而非腳部"],"precautions":["Тримайтеся за опору для рівноваги","Hold support for balance","Держитесь за опору для равновесия","扶著支撐物保持平衡"],"variant":["Виконуйте сидячи","Perform seated","Выполняйте сидя","坐姿進行"]},
  {"id":"wrist-circles","group":"arms","equipment":"bodyweight","name":["Обертання зап’ясть","Wrist circles","Вращения запястьями","手腕繞圈"],"cue":["Повільно обертайте кистями в обидва боки невеликою амплітудою.","Slowly circle wrists both ways with a small range.","Медленно вращайте кистями в обе стороны с малой амплитудой.","以小幅度緩慢向兩側轉動手腕。"],"category":"warmup","muscles":["arms","shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Занадто велика амплітуда","Range too large","Слишком большая амплитуда","幅度過大"],"precautions":["За болю в зап’ясті зупиніться","Stop with wrist pain","Остановитесь при боли в запястье","手腕疼痛時停止"],"variant":["Стискайте й розтискайте кулаки","Open and close fists","Сжимайте и разжимайте кулаки","握拳與放開交替"]},
  {"id":"side-step-touch","group":"cardio","equipment":"bodyweight","name":["Бічні кроки з торканням","Side step-touch","Боковые шаги с касанием","側步點地"],"cue":["Крокуйте вбік і зводите стопи, торкаючись підлоги іншою ногою.","Step sideways and bring feet together, tapping the floor.","Шагайте вбок и сводите стопы, касаясь пола другой ногой.","向側面踏步並併腳，另一隻腳輕點地面。"],"category":"warmup","muscles":["cardio","glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Перехрещування ніг і втрата рівноваги","Crossing feet and losing balance","Перекрещивание ног и потеря равновесия","雙腳交叉並失去平衡"],"precautions":["Звільніть простір убік, тримайтеся за опору за потреби","Clear side space, hold support if needed","Освободите место сбоку, при необходимости держитесь за опору","清空側邊空間，必要時扶支撐物"],"variant":["Менший крок убік","Smaller side step","Меньший шаг вбок","縮小側步幅度"]},
  {"id":"wall-calf-stretch","group":"calves","equipment":"bodyweight","name":["Розтягування литок біля стіни","Wall calf stretch","Растяжка голени у стены","靠牆小腿伸展"],"cue":["Поставте стопу біля стіни й тягніться п’ятою назад, тримаючи ногу прямою.","Place foot near wall and press heel back with a straight leg.","Поставьте стопу у стены и тяните пятку назад при прямой ноге.","將腳放在牆邊，伸直腿並把腳跟往後拉。"],"category":"mobility","muscles":["calves"],"difficulty":1,"inventory":"wall","dose":{"kind":"time","min":20,"max":40},"mistakes":["Зігнуте коліно і піднята п’ята","Bent knee and lifted heel","Согнутое колено и поднятая пятка","膝蓋彎曲且腳跟抬起"],"precautions":["Тягнення без болю в ахіллі","Stretch without Achilles pain","Тяга без боли в ахилле","伸展時避免跟腱疼痛"],"variant":["Зігнувши коліно, тягніть глибші м’язи гомілки","Bend knee to stretch deeper calf","Согнув колено, тяните глубокие мышцы голени","屈膝伸展更深層的小腿"]},
  {"id":"standing-hamstring-stretch","group":"hamstrings","equipment":"bodyweight","name":["Нахил до прямої ноги","Standing forward fold stretch","Наклон к прямой ноге","站姿前彎伸展"],"cue":["Поставте п’яту вперед, нахиліться від таза до прямої ноги.","Place heel forward and hinge from hips toward straight leg.","Поставьте пятку вперёд и наклоняйтесь от таза к прямой ноге.","腳跟向前，髖部前彎靠近伸直的腿。"],"category":"mobility","muscles":["hamstrings"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Округлення спини замість нахилу від таза","Rounding back instead of hinging","Округление спины вместо наклона от таза","以彎背代替髖部前彎"],"precautions":["Не тягніться через різкий біль","Do not force through sharp pain","Не тянитесь через острую боль","不要忍著劇痛伸展"],"variant":["Торкайтеся стегна, а не підлоги","Reach thigh, not the floor","Касайтесь бедра, а не пола","碰到大腿即可，無需碰地"]},
  {"id":"standing-quad-stretch","group":"quads","equipment":"bodyweight","name":["Розтягування квадрицепса стоячи","Standing quad stretch","Растяжка квадрицепса стоя","站姿股四頭肌伸展"],"cue":["Тримаючись за опору, підтягніть стопу до сідниці й тримайте рівновагу.","Holding support, pull foot toward glute and balance.","Держась за опору, подтяните стопу к ягодице и держите равновесие.","扶著支撐物，將腳拉向臀部並保持平衡。"],"category":"mobility","muscles":["quads"],"difficulty":1,"inventory":"wall","dose":{"kind":"time","min":20,"max":40},"mistakes":["Прогін попереку і відведення коліна вбік","Arching back and knee out to side","Прогиб поясницы и колено вбок","下背拱起且膝蓋外移"],"precautions":["Коліна разом, тягнення передньої поверхні стегна без болю","Knees together, stretch front thigh without pain","Колени вместе, тяга передней поверхности бедра без боли","雙膝併攏，前大腿無痛伸展"],"variant":["Лежачи на боці підтягуйте стопу","Pull foot lying on your side","Подтягивайте стопу лёжа на боку","側躺將腳拉向臀部"]},
  {"id":"wall-chest-stretch","group":"chest","equipment":"bodyweight","name":["Розтягування грудей біля стіни","Wall chest stretch","Растяжка груди у стены","靠牆胸部伸展"],"cue":["Покладіть передпліччя на стіну й плавно поверніть корпус від стіни.","Place forearm on wall and gently rotate torso away from wall.","Положите предплечье на стену и плавно разверните корпус от стены.","將前臂靠牆，緩慢將身體轉離牆面。"],"category":"mobility","muscles":["chest","shoulders"],"difficulty":1,"inventory":"wall","dose":{"kind":"time","min":20,"max":40},"mistakes":["Ривки корпусом","Jerking the torso","Рывки корпусом","身體猛轉"],"precautions":["Без різкого болю в плечі","No sharp shoulder pain","Без острой боли в плече","肩膀無劇痛"],"variant":["Менший кут відведення руки","Smaller arm angle","Меньший угол отведения руки","縮小手臂角度"]},
  {"id":"cat-cow","group":"core","equipment":"bodyweight","name":["Кіт-корова на четвереньках","Cat-cow on all fours","Кошка-корова на четвереньках","四足跪姿貓牛式"],"cue":["На четвереньках чергуйте округлення спини вгору і м’який прогин уніз.","On all fours alternate rounding back up and gently arching down.","На четвереньках чередуйте округление спины вверх и мягкий прогиб вниз.","四足跪姿交替向上圓背與向下輕輕拱背。"],"category":"mobility","muscles":["core","back"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Рухи лише шиєю без спини","Moving only the neck","Движения только шеей","僅活動頸部"],"precautions":["Амплітуда без болю в попереку","Range without lower-back pain","Амплитуда без боли в пояснице","幅度不引發下背疼痛"],"variant":["Менша амплітуда з тим самим ритмом","Smaller range, same rhythm","Меньшая амплитуда с тем же ритмом","縮小幅度，保持相同節奏"]},
  {"id":"childs-pose","group":"back","equipment":"bodyweight","name":["Поза дитини","Child's pose","Поза ребёнка","嬰兒式"],"cue":["Сядьте на п’яти, витягніть руки вперед і розслабте спину.","Sit on heels, reach arms forward and relax your back.","Сядьте на пятки, вытяните руки вперёд и расслабьте спину.","坐在腳跟上，雙臂前伸，放鬆背部。"],"category":"mobility","muscles":["back","shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Підняті плечі і напружена шия","Lifted shoulders and tense neck","Поднятые плечи и напряжённая шея","肩膀抬起、頸部緊繃"],"precautions":["За болю в колінах підкладіть подушку","Pad knees if they hurt","При боли в коленях подложите подушку","膝蓋疼痛時墊上靠枕"],"variant":["Руки вздовж тіла","Arms by your sides","Руки вдоль тела","雙臂置於身體兩側"]},
  {"id":"supine-twist","group":"core","equipment":"bodyweight","name":["Поворот лежачи на спині","Supine spinal twist","Поворот лёжа на спине","仰躺脊柱扭轉"],"cue":["Лежачи на спині, опустіть зігнуті коліна вбік, плечі на підлозі.","Lying on back, lower bent knees sideways with shoulders down.","Лёжа на спине опустите согнутые колени вбок, плечи на полу.","仰躺，將屈膝慢慢倒向一側，肩膀保持貼地。"],"category":"mobility","muscles":["core","glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Підняте плече і затримка дихання","Lifted shoulder and held breath","Поднятое плечо и задержка дыхания","肩膀抬起且憋氣"],"precautions":["Без різкого скручування попереку","No forceful lower-back twisting","Без резкого скручивания поясницы","避免用力扭轉下背"],"variant":["Опускайте лише одне коліно","Lower only one knee","Опускайте только одно колено","僅放下一側膝蓋"]},
  {"id":"half-kneeling-hip-stretch","group":"glutes","equipment":"bodyweight","name":["Розтягування згиначів стегна в напіввипаді","Half-kneeling hip flexor stretch","Растяжка сгибателей бедра в полувыпаде","半跪姿髖屈肌伸展"],"cue":["В напіввипаді злегка подайте таз уперед, тримайте корпус рівно.","In half-kneeling, gently shift pelvis forward with torso tall.","В полувыпаде слегка подайте таз вперёд, корпус держите ровно.","半跪姿，骨盆輕輕向前，軀幹保持挺直。"],"category":"mobility","muscles":["glutes","quads"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Нахил корпусу вперед і прогин попереку","Leaning forward and arching back","Наклон корпуса вперёд и прогиб поясницы","身體前傾且下背拱起"],"precautions":["Колінна підкладка м’яка, без тиску на коліно","Soft knee pad, no pressure on kneecap","Мягкая подложка под колено, без давления на чашечку","膝蓋下墊軟墊，避免壓迫膝蓋"],"variant":["Менша глибина кроку","Shallower stance","Меньшая глубина шага","縮短步距"]},
  {"id":"push-up","group":"chest","equipment":"bodyweight","name":["Віджимання від підлоги","Floor push-up","Отжимание от пола","地板伏地挺身"],"cue":["У планці опускайте груди до підлоги, тримаючи тіло прямою лінією, і виштовхуйтесь.","In plank, lower chest to floor keeping body straight, then press up.","В планке опускайте грудь к полу, держите корпус прямой линией, и отжимайтесь.","平板姿勢將胸降低至地板，身體保持直線後推起。"],"category":"bodyweight","muscles":["chest","shoulders","arms"],"difficulty":2,"inventory":"none","dose":{"kind":"reps","min":5,"max":20},"mistakes":["Прогин попереку і неповна амплітуда","Sagging back and partial range","Прогиб поясницы и неполная амплитуда","下背塌陷、幅度不完整"],"precautions":["За болю в зап’ясті робіть на кулаках або з опорою","Use fists or support with wrist pain","При боли в запястье делайте на кулаках или с опорой","手腕疼痛時用拳撐或加支撐"],"variant":["Віджимання з колін або з лавки","Knee push-ups or bench push-ups","Отжимания с колен или со скамьи","跪姿或使用長凳的伏地挺身"]},
  {"id":"static-lunge","group":"quads","equipment":"bodyweight","name":["Статичний випад","Static lunge","Статический выпад","靜態弓步"],"cue":["У випаді опускайте таз, доки обидва коліна зігнуті, і вставайте тією самою ногою.","In a lunge, lower pelvis with both knees bent and stand with same leg.","В выпаде опускайте таз, пока оба колена согнуты, и вставайте той же ногой.","弓步降低骨盆，雙膝彎曲後以同側腿站起。"],"category":"bodyweight","muscles":["quads","glutes"],"difficulty":2,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Переднє коліно сильно виходить за носок уперед","Front knee travelling far past toes","Переднее колено сильно выходит за носок","前膝過度超過腳尖"],"precautions":["За болю в коліні робіть меншу глибину","Shallower depth with knee pain","При боли в колене делайте меньшую глубину","膝蓋疼痛時減小深度"],"variant":["Менша глибина або рука на опорі","Shallower depth or hand support","Меньшая глубина или рука на опоре","減小深度或扶支撐物"]},
  {"id":"forearm-plank","group":"core","equipment":"bodyweight","name":["Планка на передпліччях","Forearm plank","Планка на предплечьях","前臂平板"],"cue":["Лікті під плечима, тіло — пряма лінія, дихання рівне.","Elbows under shoulders, body in straight line, steady breathing.","Локти под плечами, корпус — прямая линия, дыхание ровное.","手肘位於肩下，身體呈直線，呼吸平穩。"],"category":"bodyweight","muscles":["core","shoulders"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":20,"max":60},"mistakes":["Піднятий таз або провислий поперек","Hips piked or sagging lower back","Поднятый таз или провисшая поясница","臀部抬高或下背下沉"],"precautions":["За болю в плечах ставте руки ширше","Wider hands with shoulder pain","При боли в плечах ставьте руки шире","肩膀疼痛時雙手放寬"],"variant":["З колін, зберігаючи пряму лінію","From knees keeping straight line","С колен с сохранением прямой линии","以膝蓋支撐，保持直線"]},
  {"id":"modified-side-plank","group":"core","equipment":"bodyweight","name":["Бічна планка з коліна","Knee side plank","Боковая планка с колена","跪姿側平板"],"cue":["Лежачи на боці з зігнутими колінами, підніміть таз, спираючись на передпліччя.","Lying on side with bent knees, lift pelvis resting on forearm.","Лёжа на боку с согнутыми коленями поднимите таз на предплечье.","側躺屈膝，以前臂支撐抬起骨盆。"],"category":"bodyweight","muscles":["core","glutes"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":15,"max":45},"mistakes":["Падіння таза і поворот корпусу вперед","Hip dropping and torso rotating forward","Падение таза и поворот корпуса вперёд","臀部下沉且軀幹前轉"],"precautions":["Плече під ліктем, без тиску на зап’ястя","Shoulder above elbow, no wrist pressure","Плечо над локтем, без давления на запястье","肩膀在手肘上方，避免手腕受壓"],"variant":["Передпліччя на стільці для вищої опори","Forearm on chair for higher support","Предплечье на стуле для более высокой опоры","前臂放在椅子上提高支撐"]},
  {"id":"superman","group":"back","equipment":"bodyweight","name":["Підйом спини лежачи","Prone back extension","Подъём спины лёжа","俯臥背部伸展"],"cue":["Лежачи на животі, плавно піднімайте груди й стегна, руки вздовж тіла.","Lying prone, gently lift chest and thighs with arms by sides.","Лёжа на животе плавно поднимайте грудь и бёдра, руки вдоль тела.","俯臥，輕輕抬起胸部與大腿，雙臂置於身側。"],"category":"bodyweight","muscles":["back","glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Занадто високий підйом і напруга шиї","Lifting too high and straining neck","Слишком высокий подъём и напряжение шеи","抬起過高且頸部緊繃"],"precautions":["Невелика амплітуда за болю в попереку","Small range with lower-back pain","Малая амплитуда при боли в пояснице","下背疼痛時使用小幅度"],"variant":["Піднімайте лише груди або лише ноги почергово","Lift only chest or legs alternating","Поднимайте только грудь или только ноги поочерёдно","交替僅抬起胸部或腿部"]},
  {"id":"bear-hold","group":"core","equipment":"bodyweight","name":["Утримання в ведмежій позі","Bear hold","Удержание в медвежьей позе","熊姿維持"],"cue":["На четвереньках підніміть коліна на кілька сантиметрів, спина рівна, дихання спокійне.","On all fours lift knees a few centimeters, back flat, calm breathing.","На четвереньках приподнимите колени на несколько сантиметров, спина ровная, дыхание спокойное.","四足跪姿將膝蓋抬起數公分，背部平穩，呼吸放鬆。"],"category":"bodyweight","muscles":["core","shoulders","quads"],"difficulty":3,"inventory":"none","dose":{"kind":"time","min":15,"max":45},"mistakes":["Опущений таз і затримка дихання","Dropped hips and held breath","Опущенный таз и задержка дыхания","臀部下沉且憋氣"],"precautions":["Короткі підходи за болю в зап’ястях","Short holds with wrist pain","Короткие подходы при боли в запястьях","手腕疼痛時縮短維持時間"],"variant":["Колінa на підлозі, корпус напружено стабільний","Knees on floor with braced torso","Колени на полу со стабильным корпусом","膝蓋著地，核心繃緊"]},
  {"id":"inchworm","group":"shoulders","equipment":"bodyweight","name":["«Гусінь» із нахилом","Inchworm","«Гусеница» с наклоном","毛毛蟲前行"],"cue":["З нахилу крокуйте руками вперед у планку і повертайтеся назад кроками ніг.","From bent over, walk hands forward to plank and walk feet back.","Из наклона шагайте руками вперёд в планку и возвращайтесь шагами ног.","由前彎開始，雙手向前走到平板，再邁步回到前彎。"],"category":"bodyweight","muscles":["shoulders","hamstrings","core"],"difficulty":3,"inventory":"none","dose":{"kind":"reps","min":4,"max":10},"mistakes":["Провал попереку у планці","Sagging lower back in plank","Провал поясницы в планке","平板時下背下沉"],"precautions":["Коліна м’які на зворотному шляху","Soft knees on the way back","Колени мягкие на обратном пути","返回時膝蓋微彎"],"variant":["Крокуйте руками лише до половини шляху","Walk hands only halfway","Шагайте руками лишь половину пути","雙手只走到一半距離"]},
  {"id":"squat-reach","group":"quads","equipment":"bodyweight","name":["Присідання з витягуванням угору","Squat with overhead reach","Приседание с вытяжением вверх","深蹲上伸"],"cue":["Сідайте в присідання, руки перед собою, встаючи витягуйте руки вгору.","Squat with arms forward, reaching overhead as you stand.","Приседайте с руками перед собой, вставая вытягивайте руки вверх.","雙臂前伸深蹲，站起時雙手向上伸展。"],"category":"bodyweight","muscles":["quads","glutes","shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["П’яти відриваються і спина округляється","Heels lifting and rounded back","Пятки отрываются, спина округляется","腳跟離地且背部彎曲"],"precautions":["Глибина присідання в комфортній зоні","Comfortable squat depth only","Комфортная глубина приседа только","僅使用舒適的深蹲深度"],"variant":["Сідайте на стілець без витягування рук","Chair squat without reach","Стул-присед без вытяжения рук","坐椅深蹲，不向上伸手"]},
  {"id":"squat-calf-raise","group":"quads","equipment":"bodyweight","name":["Присідання з підйомом на носки","Squat to calf raise","Приседание с подъёмом на носки","深蹲提踵"],"cue":["Після присідання вставайте і плавно піднімайтеся на носки.","After squatting, stand and smoothly rise onto toes.","После приседания вставайте и плавно поднимайтесь на носки.","深蹲後站起並平順提踵。"],"category":"strength","muscles":["quads","calves","glutes"],"difficulty":2,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Коліна всередину у присіданні","Knees caving in during squat","Колени внутрь в приседании","深蹲時膝蓋內扣"],"precautions":["Тримайтеся за опору для рівноваги у другій фазі","Hold support for balance in second phase","Держитесь за опору для равновесия во второй фазе","第二階段扶支撐物維持平衡"],"variant":["Лише присідання без підйому на носки","Squat only without calf raise","Только приседание без подъёма на носки","僅深蹲，不進行提踵"]},
  {"id":"reverse-lunge","group":"glutes","equipment":"bodyweight","name":["Зворотний випад","Reverse lunge","Обратный выпад","後弓步"],"cue":["Крокуйте назад, опускайте таз і повертайтеся вперед тією самою ногою.","Step back, lower pelvis and return forward with same leg.","Шагните назад, опускайте таз и возвращайтесь вперёд той же ногой.","向後跨步，降低骨盆，再以同側腿向前回來。"],"category":"strength","muscles":["glutes","quads","hamstrings"],"difficulty":2,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Корпус нахилений вперед і коліно завалюється","Torso leaning forward, knee caving","Корпус наклонён вперёд, колено заваливается","軀幹前傾且膝蓋內扣"],"precautions":["Тримайтеся за опору за потреби, менша глибина","Hold support if needed, shallower depth","При необходимости держитесь за опору, меньшая глубина","必要時扶支撐物，減小深度"],"variant":["Стоячи біля стіни для рівноваги","Standing by wall for balance","Стоя у стены для равновесия","靠牆站立保持平衡"]},
  {"id":"plank-shoulder-taps","group":"core","equipment":"bodyweight","name":["Торкання плечей у планці","Plank shoulder taps","Касание плеч в планке","平板摸肩"],"cue":["З прямої планки торкайтеся поперемінно протилежних плечей, таз рівний.","From straight plank tap opposite shoulders alternately, pelvis steady.","Из прямой планки поочерёдно касайтесь противоположных плеч, таз ровный.","平板姿勢交替觸摸對側肩膀，骨盆保持穩定。"],"category":"strength","muscles":["core","shoulders"],"difficulty":3,"inventory":"none","dose":{"kind":"reps","min":8,"max":20},"mistakes":["Розгойдування таза з боку в бік","Rocking hips side to side","Раскачивание таза из стороны в сторону","臀部左右晃動"],"precautions":["Широка стійка ніг для стабільності","Wide foot stance for stability","Широкая стойка ног для стабильности","雙腳站寬以保持穩定"],"variant":["Торкання з колін у планці","Taps from knee plank","Касания из планки с колен","跪姿平板進行觸摸"]},
  {"id":"hollow-body-hold","group":"core","equipment":"bodyweight","name":["Утримання «човника»","Hollow body hold","Удержание «лодочки»","空心姿勢維持"],"cue":["Лежачи на спині, підніміть лопатки й ноги, поперек притиснутий до підлоги.","Lying on back, lift shoulder blades and legs with lower back pressed down.","Лёжа на спине приподнимите лопатки и ноги, поясница прижата к полу.","仰躺抬起肩胛與雙腿，下背貼地。"],"category":"strength","muscles":["core"],"difficulty":3,"inventory":"none","dose":{"kind":"time","min":15,"max":45},"mistakes":["Поперек відривається від підлоги","Lower back lifting off floor","Поясница отрывается от пола","下背離開地面"],"precautions":["Зігнуті коліна за дискомфорту в попереку","Bent knees with lower-back discomfort","Согнутые колени при дискомфорте в пояснице","下背不適時屈膝"],"variant":["Лише лопатки вгорі, ноги на підлозі","Only shoulder blades up, legs down","Только лопатки вверху, ноги на полу","僅抬起肩胛，雙腿著地"]},
  {"id":"bridge-march","group":"glutes","equipment":"bodyweight","name":["Сідничний міст із кроком","Bridge march","Ягодичный мост с шагом","臀橋踏步"],"cue":["Утримуючи міст, почергово піднімайте стопи невеликої висоти.","Holding bridge, alternately lift feet slightly.","Удерживая мост, поочерёдно приподнимайте стопы невысоко.","保持臀橋，交替輕輕抬起雙腳。"],"category":"strength","muscles":["glutes","core"],"difficulty":2,"inventory":"none","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Таз опускається під час кроку","Pelvis dropping during march","Таз опускается во время шага","踏步時骨盆下沉"],"precautions":["Спина рівно, без прогину попереку","Back flat, no lower-back arch","Спина ровно, без прогиба поясницы","背部平穩，避免下背拱起"],"variant":["Повертайтеся в міст після кожного кроку","Lower back to bridge after each march","Возвращайтесь в мост после каждого шага","每次踏步後回到臀橋"]},
  {"id":"goblet-bottle-squat","group":"quads","equipment":"bodyweight","name":["Пластикова пляшка біля грудей: присідання","Bottle goblet squat","Пластиковая бутылка у груди: приседание","胸前持水瓶深蹲"],"cue":["Тримайте наповнену пляшку біля грудей, сідайте, п’яти на підлозі.","Hold a filled bottle at chest, squat with heels down.","Держите наполненную бутылку у груди, приседайте, пятки на полу.","胸前抱著裝滿的水瓶，腳跟著地深蹲。"],"category":"bottles","muscles":["quads","glutes","arms"],"difficulty":2,"inventory":"bottles","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Нахил корпусу вперед із пляшкою","Leaning forward with bottle","Наклон корпуса вперёд с бутылкой","持瓶前傾"],"precautions":["Пляшка закрита ковпачком","Bottle cap firmly closed","Бутылка плотно закрыта","瓶蓋緊閉"],"variant":["Легша пляшка або присідання до стільця","Lighter bottle or chair squat","Более лёгкая бутылка или присед на стул","使用較輕的水瓶或坐椅深蹲"]},
  {"id":"bottle-deadlift","group":"hamstrings","equipment":"bodyweight","name":["Румунська тяга з пляшкою","Bottle Romanian deadlift","Румынская тяга с бутылкой","水瓶羅馬尼亞硬舉"],"cue":["Тримайте пляшку біля ніг, відводьте таз назад із м’якими колінами.","Hold bottle close to legs, push hips back with soft knees.","Держите бутылку у ног, отводите таз назад с мягкими коленями.","水瓶靠近雙腿，臀部後移且膝蓋微彎。"],"category":"bottles","muscles":["hamstrings","glutes","back"],"difficulty":2,"inventory":"bottles","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Округлення спини при нахилі","Rounding back in hinge","Округление спины в наклоне","前彎時圓背"],"precautions":["Стоп при болю в попереку, вага в комфортній зоні","Stop with lower-back pain, comfortable load","Стоп при боли в пояснице, комфортный вес","下背疼痛時停止，使用舒適重量"],"variant":["Одна пляшка в обох руках біля стегон","One bottle in both hands by thighs","Одна бутылка в обеих руках у бёдер","雙手在腿旁持一個水瓶"]},
  {"id":"single-arm-bottle-row","group":"back","equipment":"bodyweight","name":["Тяга пляшки однією рукою","One-arm bottle row","Тяга бутылки одной рукой","單手水瓶划船"],"cue":["Спираючись вільною рукою на стегно або лавку, тягніть пляшку до пояса.","Support free hand on thigh or bench, pull bottle to waist.","Опираясь свободной рукой на бедро или скамью, тяните бутылку к поясу.","自由手扶大腿或長凳，將水瓶拉向腰部。"],"category":"bottles","muscles":["back","arms"],"difficulty":2,"inventory":"bottles","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Поворот корпусу замість тяги","Rotating torso instead of rowing","Поворот корпуса вместо тяги","以轉體代替划船"],"precautions":["Колінo опорної ноги м’яке, спина рівна","Support knee soft, back flat","Колено опорной ноги мягкое, спина ровная","支撐腿膝蓋微彎，背部平穩"],"variant":["Дві пляшки, нахил уперед двома руками","Two bottles bent-over row","Две бутылки, тяга в наклоне двумя руками","雙手持兩個水瓶俯身划船"]},
  {"id":"bottle-overhead-press","group":"shoulders","equipment":"bodyweight","name":["Жим пляшки над головою","Bottle overhead press","Жим бутылки над головой","水瓶過頭推舉"],"cue":["На рівні плечей жимом підніміть пляшки вгору, корпус стабільний.","From shoulder height press bottles overhead with stable torso.","С уровня плеч жимом поднимите бутылки вверх, корпус стабилен.","從肩高將水瓶推過頭頂，核心保持穩定。"],"category":"bottles","muscles":["shoulders","arms"],"difficulty":2,"inventory":"bottles","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Прогин попереку під вагою","Arching lower back under load","Прогиб поясницы под весом","負重時下背拱起"],"precautions":["Не жиміть при болю в плечі","No pressing with shoulder pain","Не жимите при боли в плече","肩膀疼痛時不要推舉"],"variant":["Жим однієї пляшки двома руками","Two-hand single bottle press","Жим одной бутылки двумя руками","雙手推舉一個水瓶"]},
  {"id":"bottle-curl","group":"arms","equipment":"bodyweight","name":["Згинання рук із пляшкою","Bottle curl","Сгибание рук с бутылкой","水瓶彎舉"],"cue":["Плечі нерухомі, згинайте лікті, утримуючи пляшку.","Keep upper arms still, bend elbows holding bottle.","Плечи неподвижны, сгибайте локти с бутылкой.","上臂保持不動，持水瓶彎曲手肘。"],"category":"bottles","muscles":["arms"],"difficulty":1,"inventory":"bottles","dose":{"kind":"reps","min":10,"max":20},"mistakes":["Розгойдування корпусом","Swinging with torso","Раскачивание корпусом","身體晃動借力"],"precautions":["Повільний опуск без ривка","Slow lowering, no jerking","Медленное опускание без рывка","緩慢放下，避免猛甩"],"variant":["Почергові згинання однією рукою","Alternating one-arm curls","Попеременные сгибания одной рукой","交替單手彎舉"]},
  {"id":"bottle-lunge","group":"quads","equipment":"bodyweight","name":["Випад із пляшками","Bottle lunge","Выпад с бутылками","持水瓶弓步"],"cue":["Тримайте пляшки з боків, крокуйте назад у статичний випад.","Hold bottles by sides, step back into static lunge.","Держите бутылки по бокам, шагайте назад в статический выпад.","雙手持水瓶置於身側，向後跨步成靜態弓步。"],"category":"bottles","muscles":["quads","glutes"],"difficulty":3,"inventory":"bottles","dose":{"kind":"reps","min":6,"max":10},"mistakes":["Переднє коліно завалюється всередину","Front knee caving inward","Переднее колено заваливается внутрь","前膝內扣"],"precautions":["Спочатку без ваги відпрацюйте техніку","Master form unloaded first","Сначала отработайте технику без веса","先無負重熟練動作"],"variant":["Без пляшок, рука на опорі","No bottles, hand on support","Без бутылок, рука на опоре","不使用水瓶，手扶支撐物"]},
  {"id":"bottle-rotation","group":"core","equipment":"bodyweight","name":["Повороти з пляшкою","Bottle rotation","Повороты с бутылкой","水瓶轉體"],"cue":["Тримайте пляшку перед грудьми, плавно повертайте корпус у кожен бік.","Hold bottle at chest height, gently rotate torso each side.","Держите бутылку перед грудью, плавно поворачивайте корпус в каждую сторону.","胸前持水瓶，緩慢向兩側轉動軀幹。"],"category":"bottles","muscles":["core"],"difficulty":2,"inventory":"bottles","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Поворот лише руками без корпуса","Rotating only arms, not torso","Поворот только руками без корпуса","僅轉動手臂，未動軀幹"],"precautions":["Без різкого скручування попереку","No forceful lower-back twisting","Без резкого скручивания поясницы","避免用力扭轉下背"],"variant":["Легша пляшка, широка стійка","Lighter bottle, wide stance","Более лёгкая бутылка, широкая стойка","使用較輕水瓶，雙腳站寬"]},
  {"id":"bottle-carry-march","group":"cardio","equipment":"bodyweight","name":["Ходьба на місці з пляшками","March holding bottles","Ходьба на месте с бутылками","持水瓶原地踏步"],"cue":["Тримайте пляшки з боків і крокуйте на місці рівним темпом.","Hold bottles by sides and march at steady pace.","Держите бутылки по бокам и шагайте на месте ровным темпом.","雙手持水瓶置於身側，穩定節奏原地踏步。"],"category":"bottles","muscles":["cardio","shoulders"],"difficulty":1,"inventory":"bottles","dose":{"kind":"time","min":30,"max":60},"mistakes":["Підйом плечей до вух під вагою","Shrugging shoulders under load","Подъём плеч к ушам под весом","負重時聳肩"],"precautions":["Плечі опущені, пляшки не тягнуть за руки вниз силою","Shoulders down, load comfortable","Плечи опущены, комфортный вес","肩膀放下，使用舒適重量"],"variant":["Одна пляшка двома руками біля грудей","One bottle two-handed at chest","Одна бутылка двумя руками у груди","雙手於胸前抱一個水瓶"]},
  {"id":"bench-step-up","group":"quads","equipment":"bodyweight","name":["Заступання на лавку","Bench step-up","Подъём на скамью","登上長凳"],"cue":["Повністю ставте стопу на стійку лавку і піднімайтесь силою цієї ноги.","Place whole foot on stable bench and step up with that leg.","Полностью ставьте стопу на устойчивую скамью и поднимайтесь этой ногой.","將整隻腳踏上穩固長凳，以該腿力量站起。"],"category":"bench","muscles":["quads","glutes"],"difficulty":2,"inventory":"bench","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Відштовхування другою ногою від підлоги","Pushing off floor with other foot","Отталкивание второй ногой от пола","以另一隻腳蹬地借力"],"precautions":["Лавка не ковзає і витримує вагу","Bench stable and weight-bearing","Скамья устойчива и выдерживает вес","長凳穩固且能承重"],"variant":["Нижча сходинка або стілець","Lower step or chair","Более низкая ступень или стул","使用較低階梯或椅子"]},
  {"id":"bench-dip","group":"arms","equipment":"bodyweight","name":["Віджимання від лавки назад","Bench triceps dip","Отжимание от скамьи назад","長凳屈臂下撐"],"cue":["Спираючись руками на край лавки, опускайте таз і виштовхуйтесь вгору.","Hands on bench edge behind you, lower pelvis and press up.","Опираясь руками на край скамьи, опускайте таз и выталкивайтесь вверх.","雙手撐在身後長凳邊緣，降低骨盆後推起。"],"category":"bench","muscles":["arms","chest","shoulders"],"difficulty":3,"inventory":"bench","dose":{"kind":"reps","min":5,"max":12},"mistakes":["Плечі підтягнуті і глибоке опускання","Shrugged shoulders and too deep","Плечи подняты и слишком глубокое опускание","聳肩且下降過深"],"precautions":["За болю в плечі обмежте глибину","Limit depth with shoulder pain","При боли в плече ограничьте глубину","肩膀疼痛時限制深度"],"variant":["Зігнуті коліна, стопи на підлозі","Bent knees, feet on floor","Согнутые колени, стопы на полу","屈膝，雙腳著地"]},
  {"id":"elevated-pushup","group":"chest","equipment":"bodyweight","name":["Віджимання з руками на лавці","Bench elevated push-up","Отжимание с руками на скамье","手撐長凳伏地挺身"],"cue":["Долоні на стійкій лавці, тіло прямою лінією, опускайте груди до краю.","Hands on stable bench, body straight, lower chest to edge.","Ладони на устойчивой скамье, корпус прямой линией, опускайте грудь к краю.","雙手撐穩固長凳，身體呈直線，將胸降低至邊緣。"],"category":"bench","muscles":["chest","arms","shoulders"],"difficulty":1,"inventory":"bench","dose":{"kind":"reps","min":8,"max":20},"mistakes":["Прогин попереку","Sagging lower back","Прогиб поясницы","下背塌陷"],"precautions":["Лавка тверда і без нахилу","Bench firm and level","Скамья твёрдая и ровная","長凳堅固且平穩"],"variant":["Вища опора для меншого навантаження","Higher support for less load","Более высокая опора для меньшей нагрузки","使用較高支撐減輕負荷"]},
  {"id":"sit-to-stand","group":"quads","equipment":"bodyweight","name":["Вставання зі стільця","Sit-to-stand","Вставание со стула","坐椅站立"],"cue":["Сидячи на краю стійкого стільця, нахиліться корпусом вперед і встаньте.","Seated on edge of stable chair, lean forward and stand.","Сидя на краю устойчивого стула, наклонитесь корпусом вперёд и встаньте.","坐在穩固椅子邊緣，身體前傾後站起。"],"category":"bench","muscles":["quads","glutes"],"difficulty":1,"inventory":"bench","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Відштовхування руками від стегон постійно","Constantly pushing off thighs","Постоянные отталкивания от бёдер","持續用手推大腿借力"],"precautions":["Стільці стійкі, стопи повністю на підлозі","Chair stable, feet fully on floor","Стул устойчив, стопы полностью на полу","椅子穩固，雙腳完全著地"],"variant":["Руки схрещені на грудях","Arms crossed on chest","Руки скрещены на груди","雙臂交叉於胸前"]},
  {"id":"bench-calf-raise","group":"calves","equipment":"bodyweight","name":["Підйом на носки на краю лавки","Bench edge calf raise","Подъём на носки на краю скамьи","長凳邊緣提踵"],"cue":["Носки на краю лавки, п’яти вільно звисають, плавно піднімайтесь і опускайтесь.","Toes on bench edge, heels free, rise and lower slowly.","Носки на краю скамьи, пятки свободно свисают, плавно поднимайтесь и опускайтесь.","腳掌置於長凳邊緣，腳跟自然下垂，緩慢升降。"],"category":"bench","muscles":["calves"],"difficulty":2,"inventory":"bench","dose":{"kind":"reps","min":10,"max":20},"mistakes":["Розгойдування і неповна амплітуда","Swaying and partial range","Раскачивание и неполная амплитуда","身體晃動且幅度不完整"],"precautions":["Тримайтеся за стіну для рівноваги","Hold wall for balance","Держитесь за стену для равновесия","扶牆保持平衡"],"variant":["Обидві ноги на підлозі біля лавки","Both feet on floor by bench","Обе ноги на полу у скамьи","雙腳站在長凳旁的地板上"]},
  {"id":"bench-hip-thrust","group":"glutes","equipment":"bodyweight","name":["Сідничний міст із опорою на лавку","Bench hip thrust","Ягодичный мост с опорой на скамью","長凳臀推"],"cue":["Лопатки на краю лавки, стопи на підлозі, піднімайте таз до прямої лінії корпусу.","Shoulder blades on bench edge, feet on floor, lift pelvis to straight line.","Лопатки на краю скамьи, стопы на полу, поднимайте таз до прямой линии корпуса.","肩胛靠在長凳邊緣，雙腳著地，將骨盆抬至直線。"],"category":"bench","muscles":["glutes","hamstrings"],"difficulty":2,"inventory":"bench","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Прогин попереку нагорі","Arching lower back at top","Прогиб поясницы в верхней точке","頂端時下背拱起"],"precautions":["Лавка стійка, висота комфортна для шиї","Stable bench, comfortable neck height","Скамья устойчива, комфортная высота для шеи","長凳穩固，高度適合頸部"],"variant":["Класичний міст на підлозі","Classic floor bridge","Классический мост на полу","經典地板臀橋"]},
  {"id":"seated-bench-leg-raise","group":"core","equipment":"bodyweight","name":["Підйом ніг сидячи на лавці","Seated bench leg raise","Подъём ног сидя на скамье","坐長凳舉腿"],"cue":["Сидячи, тримаючись за край, піднімайте зігнуті або прямі ноги.","Seated holding edge, lift bent or straight legs.","Сидя и держась за край, поднимайте согнутые или прямые ноги.","坐姿扶著邊緣，抬起屈曲或伸直的雙腿。"],"category":"bench","muscles":["core","quads"],"difficulty":2,"inventory":"bench","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Відхилення корпусу назад","Leaning torso backward","Отклонение корпуса назад","軀幹向後傾"],"precautions":["Поперек лишається рівним","Keep lower back flat","Поясница остаётся ровной","下背保持平穩"],"variant":["Піднімайте одну ногу за раз","Lift one leg at a time","Поднимайте одну ногу за раз","一次抬起一條腿"]},
  {"id":"wall-sit","group":"quads","equipment":"bodyweight","name":["Сидіння біля стіни","Wall sit","Сидение у стены","靠牆靜蹲"],"cue":["Притисніть спину до стіни, зігніть коліна до прямого кута, стопи на підлозі.","Press back to wall, bend knees to right angle, feet on floor.","Прижмите спину к стене, согните колени до прямого угла, стопы на полу.","背部貼牆，膝蓋彎至直角，雙腳著地。"],"category":"wall","muscles":["quads","glutes","calves"],"difficulty":2,"inventory":"wall","dose":{"kind":"time","min":20,"max":60},"mistakes":["Коліна завалюються всередину","Knees caving inward","Колени заваливаются внутрь","膝蓋內扣"],"precautions":["За болю в колінах робіть меншу глибину","Shallower depth with knee pain","При боли в коленях делайте меньшую глубину","膝蓋疼痛時減小深度"],"variant":["Вища позиція, близько до стіни","Higher position closer to wall","Более высокая позиция ближе к стене","位置較高，靠近牆面"]},
  {"id":"wall-slides","group":"shoulders","equipment":"bodyweight","name":["Ковзання руками по стіні","Wall slides","Скольжение руками по стене","靠牆滑動手臂"],"cue":["Спина біля стіни, ковзайте передпліччями вгору й назад донизу.","Back against wall, slide forearms up and back down.","Спина у стены, скользите предплечьями вверх и обратно вниз.","背靠牆面，前臂向上滑動再緩慢放下。"],"category":"wall","muscles":["shoulders","back"],"difficulty":2,"inventory":"wall","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Прогин попереку при підйомі","Arching back while lifting","Прогиб поясницы при подъёме","抬起時下背拱起"],"precautions":["Без болю в плечах","No shoulder pain","Без боли в плечах","肩膀無疼痛"],"variant":["Руки лише до висоти плечей","Arms only to shoulder height","Руки лишь до высоты плеч","雙臂僅抬至肩高"]},
  {"id":"wall-angel","group":"shoulders","equipment":"bodyweight","name":["«Сніговий янгол» біля стіни","Wall angels","«Снежный ангел» у стены","靠牆天使動作"],"cue":["Спина, голова й руки торкаються стіни у формі літери Y, плавно опускайте руки до Т.","Back head and arms touching wall in Y shape, slowly lower to T.","Спина, голова и руки касаются стены в форме Y, медленно опускайте руки к T.","背、頭與手臂依 Y 字形靠牆，緩慢放下至 T 字形。"],"category":"wall","muscles":["shoulders","back","chest"],"difficulty":2,"inventory":"wall","dose":{"kind":"reps","min":6,"max":12},"mistakes":["Відрив попереку від стіни","Lower back leaving wall","Отрыв поясницы от стены","下背離開牆面"],"precautions":["Тягнення без болю в плечовому суглобі","Stretch without shoulder-joint pain","Тяга без боли в плечевом суставе","肩關節無痛伸展"],"variant":["Менша амплітуда рук","Smaller arm range","Меньшая амплитуда рук","縮小手臂幅度"]},
  {"id":"wall-scapular-pushup","group":"chest","equipment":"bodyweight","name":["Лопаткові віджимання від стіни","Wall scapular push-up","Лопаточные отжимания от стены","靠牆肩胛伏地挺身"],"cue":["У стійці планки біля стіни зводите й розводите лопатки маленьким рухом.","In wall plank stance, squeeze and spread shoulder blades small movement.","В стойке планки у стены сводите и разводите лопатки малым движением.","靠牆平板姿勢，以小動作收攏與張開肩胛骨。"],"category":"wall","muscles":["chest","shoulders","back"],"difficulty":2,"inventory":"wall","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Згинання ліктів замість руху лопаток","Bending elbows instead of scapular motion","Сгибание локтей вместо движения лопаток","以手肘彎曲代替肩胛運動"],"precautions":["Лікті прямі впродовж руху","Elbows straight throughout","Локти прямые на протяжении движения","整個動作保持手肘伸直"],"variant":["Стоячи, долоні на стіні на рівні грудей менше натискання","Standing hands on wall at chest, gentler press","Стоя, ладони на стене на уровне груди, мягче нажатие","站姿雙手扶牆於胸高，輕輕推壓"]},
  {"id":"wall-plank-taps","group":"core","equipment":"bodyweight","name":["Торкання плечем біля стіни в планці","Wall plank shoulder tap","Касание плеча у стены в планке","靠牆平板摸肩"],"cue":["У стійці біля стіни торкайтеся долонею протилежного плеча, таз рівний.","In stance by wall tap opposite shoulder with hand pelvis steady.","В стойке у стены касайтесь ладонью противоположного плеча, таз ровный.","靠牆站姿以手觸摸對側肩膀，骨盆保持穩定。"],"category":"wall","muscles":["core","shoulders"],"difficulty":2,"inventory":"wall","dose":{"kind":"reps","min":8,"max":20},"mistakes":["Поворот таза разом із рукою","Rotating pelvis with arm","Поворот таза вместе с рукой","手臂移動時骨盆跟著轉動"],"precautions":["Широка стійка ніг для балансу","Wide stance for balance","Широкая стойка ног для баланса","雙腳站寬保持平衡"],"variant":["Рука ковзає по стегну замість плеча","Hand slides down thigh instead of shoulder","Рука скользит по бедру вместо плеча","手沿大腿滑動代替摸肩"]},
  {"id":"standing-crunch","group":"core","equipment":"bodyweight","name":["Скручування стоячи","Standing crunch","Скручивание стоя","站姿捲腹"],"cue":["Стоячи, піднімайте коліно й одночасно опускайте протилежний лікоть.","Standing, lift knee while lowering opposite elbow.","Стоя поднимайте колено и одновременно опускайте противоположный локоть.","站立抬起膝蓋，同時放下對側手肘。"],"category":"limited","muscles":["core"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Нахил усього корпусу замість скручування","Bending whole torso instead of crunching","Наклон всего корпуса вместо скручивания","整身體前傾而非捲腹"],"precautions":["Рух у маленькому просторі без розмаху","Small space, no swinging","В малом пространстве без размаха","小空間內避免大幅擺動"],"variant":["Лише підйом коліна без ліктів","Knee lift only without elbows","Только подъём колена без локтей","僅抬膝，不動手肘"]},
  {"id":"standing-oblique-crunch","group":"core","equipment":"bodyweight","name":["Бічне скручування стоячи","Standing oblique crunch","Боковое скручивание стоя","站姿側腹捲腹"],"cue":["Піднімайте однойменне коліно до ліктів із того самого боку з невеликим нахилом.","Lift same-side knee toward same-side elbows with slight lean.","Поднимайте одноимённое колено к локтям той же стороны с лёгким наклоном.","以同一側膝蓋靠近同側手肘，身體微微傾斜。"],"category":"limited","muscles":["core"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Нахил усім корпусом убік","Leaning whole torso sideways","Наклон всего корпуса вбок","整身體向側面傾倒"],"precautions":["Амплітуда маленька, простір мінімальний","Tiny range, minimal space","Малая амплитуда, минимальное пространство","小幅度，所需空間最小"],"variant":["Рука ковзає по стегну замість підйому коліна","Hand slides down thigh without knee lift","Рука скользит по бедру без подъёма колена","手沿大腿滑動，不抬膝"]},
  {"id":"heel-taps","group":"cardio","equipment":"bodyweight","name":["Почергові торкання п’ятою вперед","Alternating heel taps","Попеременные касания пяткой вперёд","交替腳跟點地"],"cue":["Почергово виставляйте п’яту вперед із торканням підлоги, руки на поясі.","Alternate tapping heel forward on floor, hands on hips.","Поочерёдно выставляйте пятку вперёд касаясь пола, руки на поясе.","交替將腳跟向前點地，雙手叉腰。"],"category":"limited","muscles":["cardio","core"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":10,"max":20},"mistakes":["Крок надто довгий","Step too long","Шаг слишком длинный","步伐過大"],"precautions":["Мінімальна площа, тримайтеся за опору за потреби","Minimal footprint, hold support if needed","Минимальная площадь, при необходимости держитесь за опору","面積最少，必要時扶支撐物"],"variant":["Торкання лише пальцями без кроку","Toe taps without stepping","Касания только носками без шага","僅以腳尖點地，不踏步"]},
  {"id":"squat-hold","group":"quads","equipment":"bodyweight","name":["Часткове утримання в присіданні","Partial squat hold","Частичное удержание в приседе","深蹲姿勢維持"],"cue":["Сядьте в часткове присідання біля стіни й утримуйте позицію, п’яти на підлозі.","Sit into partial squat near wall and hold, heels on floor.","Сядьте в частичный присед у стены и удерживайте позицию, пятки на полу.","靠牆半蹲並保持姿勢，腳跟著地。"],"category":"limited","muscles":["quads","glutes"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":15,"max":45},"mistakes":["Коліна всередину і підйом п’ят","Knees inward and heels lifting","Колени внутрь и подъём пяток","膝蓋內扣且腳跟抬起"],"precautions":["Глибина комфортна для колін","Knee-comfortable depth","Комфортная для коленей глубина","使用膝蓋舒適的深度"],"variant":["Вище утримання, ближче до стіни","Higher hold closer to wall","Более высокое удержание ближе к стене","位置較高，靠近牆面"]},
  {"id":"step-jack","group":"cardio","equipment":"bodyweight","name":["Крок із розведенням рук без стрибка","Step jack without jump","Шаг с разведением рук без прыжка","無跳躍側步開合"],"cue":["Крокуйте вбік, піднімаючи руки, потім повертайтеся в центр.","Step sideways raising arms, then return to center.","Шагайте вбок поднимая руки, затем возвращайтесь в центр.","向側面跨步並舉起雙臂，再回到中央。"],"category":"cardio","muscles":["cardio","glutes","shoulders"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Стрибок замість кроку","Jumping instead of stepping","Прыжок вместо шага","以跳躍代替踏步"],"precautions":["Звільніть місце з обох боків","Clear space both sides","Освободите место с обеих сторон","清空兩側空間"],"variant":["Руки лише до рівня плечей","Arms only to shoulder height","Руки лишь до уровня плеч","雙臂僅抬至肩高"]},
  {"id":"light-shadow-boxing","group":"cardio","equipment":"bodyweight","name":["Легкий бій із тінню","Light shadow boxing","Лёгкий бой с тенью","輕量空擊練習"],"cue":["Легкі прямі удари в повітрі почергово, корпус стабільний, без ривків.","Light straight punches in air alternating, torso stable.","Лёгкие прямые удары в воздухе поочерёдно, корпус стабилен.","交替輕輕向前出拳，保持軀幹穩定。"],"category":"cardio","muscles":["cardio","shoulders","arms"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Поворот корпусу всім тілом і ривки","Turning whole body and jerking","Поворот всего корпуса и рывки","整身體轉動且動作過猛"],"precautions":["За болю в плечі робіть половину амплітуди","Half range with shoulder pain","При боли в плече делайте половину амплитуды","肩膀疼痛時使用一半幅度"],"variant":["Лише передпліччя вперед без кроків","Forearms forward only, no footwork","Только предплечья вперёд без шагов","僅向前伸出前臂，不移動腳步"]},
  {"id":"knee-lift-march","group":"cardio","equipment":"bodyweight","name":["Ходьба з високими колінами","March with high knees","Ходьба с высокими коленями","高抬腿踏步"],"cue":["Крокуйте на місці з вищим підйомом стегон і рухом рук.","March in place with higher thigh lifts and arm swing.","Шагайте на месте с более высоким подъёмом бедра и движением рук.","原地踏步，抬腿較高並擺動雙臂。"],"category":"cardio","muscles":["cardio","core","quads"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Нахил корпусу назад","Leaning torso backward","Наклон корпуса назад","軀幹後仰"],"precautions":["Темп помірний, без стрибків","Moderate pace, no jumping","Умеренный темп, без прыжков","節奏適中，不跳躍"],"variant":["Нижчий підйом колін","Lower knee lifts","Более низкий подъём коленей","降低抬膝高度"]},
  {"id":"heel-digs","group":"cardio","equipment":"bodyweight","name":["Виставлення п’яти вперед","Heel digs","Выставление пятки вперёд","腳跟前點"],"cue":["Почергово виставляйте пряму ногу п’ятою вперед із рухом рук.","Alternate extending straight leg heel forward with arm movement.","Поочерёдно выставляйте прямую ногу пяткой вперёд с движением рук.","交替將伸直的腿以腳跟向前點出，雙臂配合擺動。"],"category":"cardio","muscles":["cardio","quads"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Крок надто далеко і нахил назад","Reaching too far and leaning back","Шаг слишком далеко и наклон назад","伸得太遠且身體後仰"],"precautions":["П’ята торкається без удару по підлозі","Heel taps without stomping","Пятка касается без удара по полу","腳跟輕輕點地，不要重踩"],"variant":["Торкання пальцями замість п’яти вперед","Toe taps instead of heel digs","Касания носками вместо пяток вперёд","以腳尖點地代替腳跟前點"]},
  {"id":"overhead-march","group":"cardio","equipment":"bodyweight","name":["Ходьба на місці з руками вгорі","March with arms overhead","Ходьба на месте с руками вверху","雙手過頭踏步"],"cue":["Крокуйте на місці, утримуючи руки вгору або чергуючи підйом рук.","March in place holding arms up or alternating raises.","Шагайте на месте удерживая руки вверху или чередуя подъёмы.","原地踏步，雙手舉起或交替上舉。"],"category":"cardio","muscles":["cardio","shoulders"],"difficulty":2,"inventory":"none","dose":{"kind":"time","min":30,"max":60},"mistakes":["Прогин попереку під піднятими руками","Arching lower back with raised arms","Прогиб поясницы с поднятыми руками","雙手上舉時下背拱起"],"precautions":["За болю в плечах руки до рівня голови","Arms to head height with shoulder pain","При боли в плечах руки до уровня головы","肩膀疼痛時雙手僅抬至頭部高度"],"variant":["Руки вгорі лише на видиху, потім униз","Arms up on exhale then down","Руки вверх на выдохе, затем вниз","呼氣時舉手，之後放下"]},
  {"id":"breathing-recovery","group":"core","equipment":"bodyweight","name":["Відновне дихання лежачи","Lying recovery breathing","Восстановительное дыхание лёжа","仰躺恢復呼吸"],"cue":["Лежачи на спині, повільно вдихайте носом і довше видихайте ротом.","Lying on back, inhale slowly through nose, exhale longer through mouth.","Лёжа на спине медленно вдыхайте носом и дольше выдыхайте ртом.","仰躺，緩慢以鼻吸氣，以較長的呼氣放鬆。"],"category":"recovery","muscles":["core"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":30,"max":90},"mistakes":["Затримка дихання і напруга шиї","Holding breath and tense neck","Задержка дыхания и напряжение шеи","憋氣且頸部緊繃"],"precautions":["За запаморочення дихайте звичайно","Breathe normally if dizzy","При головокружении дышите обычно","頭暈時正常呼吸即可"],"variant":["Сидячи з рівною спиною","Seated with straight back","Сидя с ровной спиной","坐姿保持背部挺直"]},
  {"id":"knees-to-chest","group":"glutes","equipment":"bodyweight","name":["Підтягування колін до грудей лежачи","Lying knees to chest","Подтягивание коленей к груди лёжа","仰躺抱膝"],"cue":["Лежачи на спині, обхопіть зігнуті коліна й м’яко притягніть до грудей.","Lying on back, hug bent knees gently toward chest.","Лёжа на спине обнимите согнутые колени и мягко притяните к груди.","仰躺，抱住屈膝輕輕靠近胸部。"],"category":"recovery","muscles":["glutes","hamstrings"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Ривки колінами до грудей","Pulling knees jerkingly","Рывки коленями к груди","猛拉膝蓋靠近胸部"],"precautions":["Голова на підлозі, без тиску на шию","Head on floor, no neck strain","Голова на полу, без давления на шею","頭部著地，避免頸部受壓"],"variant":["Одна нога до грудей за раз","One leg to chest at a time","Одна нога к груди за раз","一次一條腿靠近胸部"]},
  {"id":"lying-glute-stretch","group":"glutes","equipment":"bodyweight","name":["Розтягування сідниць лежачи «4»","Lying figure-four glute stretch","Растяжка ягодиц лёжа «4»","仰躺四字伸展"],"cue":["Покладіть гомілку на протилежне стегно і м’яко тягніть стегно до себе.","Place shin on opposite thigh and gently pull thigh toward you.","Положите голень на противоположное бедро и мягко тяните бедро к себе.","將小腿放在對側大腿上，輕輕將大腿拉向身體。"],"category":"recovery","muscles":["glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"time","min":20,"max":40},"mistakes":["Тягнення через біль у коліні","Pulling through knee pain","Тяга через боль в колене","忍著膝蓋疼痛拉伸"],"precautions":["Тягніть стегно, а не коліно","Pull thigh, not the knee","Тяните бедро, а не колено","拉大腿，不要拉膝蓋"],"variant":["Лише покладіть ногу «4» без притягування","Rest leg in figure-four without pulling","Только положите ногу «4» без притягивания","僅將腿放成四字形，不拉近身體"]},
  {"id":"pelvic-tilts","group":"core","equipment":"bodyweight","name":["Нахили таза лежачи","Lying pelvic tilts","Наклоны таза лёжа","仰躺骨盆傾斜"],"cue":["Лежачи на спині із зігнутими колінами, чергуйте притиснення попереку до підлоги й нейтраль.","Lying on back knees bent, alternate pressing lower back down and neutral.","Лёжа на спине с согнутыми коленями чередуйте прижатие поясницы к полу и нейтраль.","仰躺屈膝，交替將下背壓向地面與回到中立。"],"category":"recovery","muscles":["core","back"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Рухи лише ногою і ривки","Moving only legs with jerks","Движения только ногой и рывки","僅移動腿部且動作過猛"],"precautions":["Амплітуда маленька, без болю","Small range, no pain","Малая амплитуда, без боли","小幅度，避免疼痛"],"variant":["Лише притискання попереку без повернення","Only press down without returning","Только прижатие поясницы без возврата","僅壓向下背，不回彈"]},
  {"id":"side-lying-abduction","group":"glutes","equipment":"bodyweight","name":["Відведення ноги лежачи на боці","Side-lying leg abduction","Отведение ноги лёжа на боку","側躺抬腿"],"cue":["Лежачи на боці з рівною спиною, плавно піднімайте верхню ногу вгору.","Side lying with flat back, gently lift top leg upward.","Лёжа на боку с ровной спиной плавно поднимайте верхнюю ногу вверх.","側躺背部平穩，緩慢將上腿向上抬起。"],"category":"recovery","muscles":["glutes"],"difficulty":1,"inventory":"none","dose":{"kind":"reps","min":8,"max":15},"mistakes":["Відхилення ноги вперед замість підйому вгору","Swinging leg forward instead of up","Отведение ноги вперёд вместо подъёма вверх","腿向前擺動而非向上抬起"],"precautions":["Голова на подушці, шия рівна","Head on pillow, neck straight","Голова на подушке, шея ровная","頭部墊枕頭，頸部伸直"],"variant":["Зігнуте верхнє коліно, підйом лише на кілька сантиметрів","Top knee bent, lift only a few centimeters","Верхнее колено согнуто, подъём лишь на несколько сантиметров","上腿屈膝，僅抬高數公分"]}
/* zero-catalog:exercises:end */ ];

// ../../iron-force/server/diary.ts
var ids = new Set(exercises.map((item) => item.id));
async function diary({ db, account, path, method, read }, url) {
  const sets = path.match(/^\/api\/v1\/workouts\/([a-f0-9-]{36})\/sets(?:\/([a-f0-9-]{36}))?$/);
  const nutrition = path.match(/^\/api\/v1\/nutrition(?:\/([a-f0-9-]{36}))?$/);
  const measurements = path.match(/^\/api\/v1\/athlete\/measurements(?:\/([a-f0-9-]{36}))?$/);
  const workoutItem = path.match(/^\/api\/v1\/workouts\/([a-f0-9-]{36})$/);
  if (!sets && !nutrition && !measurements && !workoutItem && path !== "/api/v1/training/records") return;
  if (!account) return fail("unauthorized", 401);
  if (account.role !== "athlete") return fail("role", 403);
  const user = account.id;
  if (sets) {
    const [, workout, id] = sets;
    if (method === "GET" && !id) {
      const [allowed, data] = await db.batch([
        db.prepare("SELECT 1 FROM workouts WHERE id=? AND user_id=?").bind(workout, user),
        db.prepare(`SELECT s.id,s.exercise_id,s.reps,s.weight_grams,s.duration_sec FROM workout_sets s JOIN workouts w ON w.id=s.workout_id
          WHERE w.user_id=? AND w.id=? ORDER BY s.created_at,s.id`).bind(user, workout)
      ]);
      return allowed.results.length ? json({ sets: data.results }) : fail("missing", 404);
    }
    if (method === "POST" && !id) {
      const input = await read(), exercise = text(input.exerciseId);
      const timed = input.durationSec !== undefined && input.durationSec !== null;
      if (!ids.has(exercise) || !whole(input.weightGrams, 0, 1e6) || (timed ? !whole(input.durationSec, 1, 3600) || (input.reps !== undefined && input.reps !== null && input.reps !== 0) : !whole(input.reps, 1, 200))) return fail("invalid", 400);
      const result = await db.prepare(`INSERT INTO workout_sets(id,workout_id,exercise_id,reps,weight_grams,created_at,duration_sec) SELECT ?,w.id,?,?,?,? ,? FROM workouts w WHERE w.id=? AND w.user_id=?
        AND (SELECT COUNT(*) FROM workout_sets WHERE workout_id=w.id)<150`).bind(crypto.randomUUID(), exercise, timed ? 0 : input.reps, input.weightGrams, Date.now(), timed ? input.durationSec : 0, workout, user).run();
      if (result.meta.changes) return json({ ok: true }, 201);
      return await db.prepare("SELECT 1 FROM workouts WHERE id=? AND user_id=?").bind(workout, user).first() ? fail("limit", 409) : fail("missing", 404);
    }
    if (method === "DELETE" && id) {
      const result = await db.prepare("DELETE FROM workout_sets WHERE id=? AND workout_id IN (SELECT id FROM workouts WHERE id=? AND user_id=?)").bind(id, workout, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }
  if (path === "/api/v1/training/records" && method === "GET") {
    const { results } = await db.prepare(`SELECT s.exercise_id,MAX(s.weight_grams) max_weight_grams,MAX(s.reps) max_reps,MAX(s.duration_sec) max_duration_sec,COUNT(*) recorded_sets
      FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? GROUP BY s.exercise_id ORDER BY s.exercise_id`).bind(user).all();
    return json({ records: results });
  }
  if (workoutItem) {
    const workoutId = workoutItem[1];
    if (method === "PUT") {
      const input = await read(), title = text(input.title);
      const rpeOk = input.rpe === null || input.rpe === undefined || whole(input.rpe, 1, 10);
      const notesOk = input.notes === null || input.notes === undefined || (typeof input.notes === "string" && input.notes.length <= 500);
      if (!title || title.length > 120 || !day(input.date) || !whole(input.minutes, 1, 600) || !rpeOk || !notesOk) return fail("invalid", 400);
      const row = await db.prepare("UPDATE workouts SET title=?,completed_on=?,minutes=?,rpe=?,notes=? WHERE id=? AND user_id=? RETURNING id,title,minutes,completed_on,rpe,notes").bind(title, input.date, input.minutes, input.rpe ?? null, input.notes ? input.notes : null, workoutId, user).first();
      return row ? json({ workout: row }) : fail("missing", 404);
    }
    if (method === "DELETE") {
      const result = await db.prepare("DELETE FROM workouts WHERE id=? AND user_id=?").bind(workoutId, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    return fail("missing", 404);
  }
  if (measurements) {
    const id = measurements[1];
    const metric = (value, min, max) => value === null || value === undefined ? null : whole(value, min, max) ? value : undefined;
    const photoOk = (value) => value === null || value === undefined || (typeof value === "string" && value.startsWith("data:image/") && value.length <= 220000);
    if (method === "GET" && !id) {
      const { results } = await db.prepare("SELECT id,day,weight_g,waist_mm,chest_mm,hips_mm,note,(photo_data IS NOT NULL) has_photo,created_at FROM athlete_measurements WHERE user_id=? ORDER BY day DESC,created_at DESC LIMIT 200").bind(user).all();
      return json({ measurements: results });
    }
    if (method === "GET" && id) {
      const row = await db.prepare("SELECT id,day,weight_g,waist_mm,chest_mm,hips_mm,note,photo_data,created_at FROM athlete_measurements WHERE id=? AND user_id=?").bind(id, user).first();
      return row ? json({ measurement: row }) : fail("missing", 404);
    }
    if (method === "POST" && !id) {
      const input = await read();
      const weight = metric(input.weightGrams, 20000, 500000), waist = metric(input.waistMm, 300, 3000), chest = metric(input.chestMm, 300, 3000), hips = metric(input.hipsMm, 300, 3000);
      const note = typeof input.note === "string" ? input.note.slice(0, 300) : "";
      if (!day(input.date) || weight === undefined || waist === undefined || chest === undefined || hips === undefined || !photoOk(input.photoData)) return fail("invalid", 400);
      if (weight === null && waist === null && chest === null && hips === null && !input.photoData && !note) return fail("invalid", 400);
      const row = await db.prepare("INSERT INTO athlete_measurements (id,user_id,day,weight_g,waist_mm,chest_mm,hips_mm,note,photo_data,created_at) VALUES (?,?,?,?,?,?,?,?,?,?) RETURNING id,day,weight_g,waist_mm,chest_mm,hips_mm,note,(photo_data IS NOT NULL) has_photo,created_at").bind(crypto.randomUUID(), user, input.date, weight, waist, chest, hips, note, input.photoData ?? null, Date.now()).first();
      return json({ measurement: row }, 201);
    }
    if (method === "PUT" && id) {
      const input = await read();
      const current = await db.prepare("SELECT weight_g,waist_mm,chest_mm,hips_mm,note FROM athlete_measurements WHERE id=? AND user_id=?").bind(id, user).first();
      if (!current) return fail("missing", 404);
      const weight = input.weightGrams === undefined ? current.weight_g : metric(input.weightGrams, 20000, 500000);
      const waist = input.waistMm === undefined ? current.waist_mm : metric(input.waistMm, 300, 3000);
      const chest = input.chestMm === undefined ? current.chest_mm : metric(input.chestMm, 300, 3000);
      const hips = input.hipsMm === undefined ? current.hips_mm : metric(input.hipsMm, 300, 3000);
      const note = input.note === undefined ? current.note : typeof input.note === "string" ? input.note.slice(0, 300) : null;
      if (weight === undefined || waist === undefined || chest === undefined || hips === undefined || note === null || !photoOk(input.photoData)) return fail("invalid", 400);
      const row = await db.prepare(`UPDATE athlete_measurements SET weight_g=?,waist_mm=?,chest_mm=?,hips_mm=?,note=?,photo_data=CASE WHEN ? THEN photo_data ELSE ? END WHERE id=? AND user_id=? RETURNING id,day,weight_g,waist_mm,chest_mm,hips_mm,note,(photo_data IS NOT NULL) has_photo,created_at`).bind(weight, waist, chest, hips, note, input.photoData === undefined ? 1 : 0, input.photoData ?? null, id, user).first();
      return row ? json({ measurement: row }) : fail("missing", 404);
    }
    if (method === "DELETE" && id) {
      const result = await db.prepare("DELETE FROM athlete_measurements WHERE id=? AND user_id=?").bind(id, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    return fail("missing", 404);
  }
  if (nutrition) {
    const id = nutrition[1];
    if (method === "GET" && !id) {
      const date = url.searchParams.get("day") ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      if (!day(date)) return fail("invalid", 400);
      const [entries, totals] = await db.batch([
        db.prepare("SELECT id,title,kcal,protein_g,carbs_g,fat_g,amount_g,is_water FROM nutrition_entries WHERE user_id=? AND day=? ORDER BY created_at,id").bind(user, date),
        db.prepare(`SELECT COALESCE(SUM(kcal),0) kcal,COALESCE(SUM(protein_g),0) protein_g,
          COALESCE(SUM(carbs_g),0) carbs_g,COALESCE(SUM(fat_g),0) fat_g FROM nutrition_entries WHERE user_id=? AND day=?`).bind(user, date)
      ]);
      return json({ day: date, entries: entries.results, totals: totals.results[0] });
    }
    if (method === "POST" && !id) {
      const input = await read(), title = text(input.title);
      const { kcal, proteinGrams, carbGrams, fatGrams } = input;
      const amountOk = input.amountGrams === null || input.amountGrams === undefined || whole(input.amountGrams, 0, 100000);
      const isWater = input.water === true || input.isWater === true ? 1 : 0;
      if (!day(input.date) || !title || title.length > 120 || !whole(kcal, 0, 2e4) || !whole(proteinGrams, 0, 2e3) || !whole(carbGrams, 0, 2e3) || !whole(fatGrams, 0, 2e3) || !amountOk) return fail("invalid", 400);
      const inserted = await db.prepare("INSERT INTO nutrition_entries (id,user_id,day,title,kcal,protein_g,carbs_g,fat_g,created_at,amount_g,is_water) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM nutrition_entries WHERE user_id=? AND day=?)<150").bind(crypto.randomUUID(), user, input.date, title, kcal, proteinGrams, carbGrams, fatGrams, Date.now(), input.amountGrams ?? null, isWater, user, input.date).run();
      return inserted.meta.changes ? json({ ok: true }, 201) : fail("limit", 409);
    }
    if (method === "PUT" && id) {
      const input = await read(), title = text(input.title);
      const { kcal, proteinGrams, carbGrams, fatGrams } = input;
      const amountOk = input.amountGrams === null || input.amountGrams === undefined || whole(input.amountGrams, 0, 100000);
      if (!day(input.date) || !title || title.length > 120 || !whole(kcal, 0, 2e4) || !whole(proteinGrams, 0, 2e3) || !whole(carbGrams, 0, 2e3) || !whole(fatGrams, 0, 2e3) || !amountOk) return fail("invalid", 400);
      const isWater = input.water === true || input.isWater === true ? 1 : 0;
      const row = await db.prepare("UPDATE nutrition_entries SET title=?,day=?,kcal=?,protein_g=?,carbs_g=?,fat_g=?,amount_g=?,is_water=? WHERE id=? AND user_id=? RETURNING id,title,kcal,protein_g,carbs_g,fat_g,amount_g,is_water,day").bind(title, input.date, kcal, proteinGrams, carbGrams, fatGrams, input.amountGrams ?? null, isWater, id, user).first();
      return row ? json({ entry: row }) : fail("missing", 404);
    }
    if (method === "DELETE" && id) {
      const result = await db.prepare("DELETE FROM nutrition_entries WHERE id=? AND user_id=?").bind(id, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }
  return fail("missing", 404);
}
__name(diary, "diary");

// ../../iron-force/server/will.ts
async function willCabinet({ db, account, path, method, read }, url) {
  if (!path.startsWith("/api/v1/will/")) return;
  if (!account) return fail("unauthorized", 401);
  if (account.role !== "athlete") return fail("role", 403);
  const user = account.id;
  const today = new Date().toISOString().slice(0, 10);
  const offsetDay = (days) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);
  const badCategories = ["smoking", "ecig", "nicotine", "alcohol", "energy", "gambling", "social", "phone", "sleep_bad", "procrastination", "custom"];
  const goodCategories = ["training", "morning", "walks", "sleep", "water", "food", "reading", "learning", "planning", "rest", "development", "custom"];
  const timeOk = (value) => value === null || value === undefined || (typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value));
  const optInt = (value, min, max) => value === null || value === undefined ? null : whole(value, min, max) ? value : undefined;
  const habitColumns = "id,user_id,title,created_at,kind,category,start_day,goal_text,initial_freq,mode,motivation,reminder_time,archived,cigarettes_per_day,price_per_pack_cents,cigarettes_per_pack,last_smoked_at,daily_target,target_unit";
  const habitsWithDays = async () => {
    const { results } = await db.prepare(`SELECT h.*,COALESCE((SELECT json_group_array(d.day) FROM habit_days d WHERE d.habit_id=h.id),'[]') days,
      COALESCE((SELECT json_group_array(json_object('day',r.day,'note',r.note)) FROM will_relapses r WHERE r.habit_id=h.id),'[]') relapses
      FROM habits h WHERE h.user_id=? ORDER BY h.archived,h.created_at,h.id`).bind(user).all();
    return results.map((row) => ({ ...row, days: JSON.parse(row.days), relapses: JSON.parse(row.relapses) }));
  };
  const streaks = (days) => {
    const set = new Set(days);
    let current = 0;
    let cursor = set.has(today) ? 0 : 1;
    while (set.has(offsetDay(-cursor))) { current++; cursor++; }
    let best = 0, run = 0, prev = null;
    for (const day of [...set].sort()) {
      run = prev !== null && Date.parse(day) - Date.parse(prev) === 864e5 ? run + 1 : 1;
      if (run > best) best = run;
      prev = day;
    }
    return { current, best };
  };
  const habitStats = (habit) => {
    const { current, best } = streaks(habit.days);
    const since = habit.start_day || today;
    const windowStart = offsetDay(-29) > since ? offsetDay(-29) : since;
    const inWindow = habit.days.filter((d) => d >= windowStart && d <= today).length;
    const span = Math.max(1, Math.round((Date.parse(today) - Date.parse(windowStart)) / 864e5) + 1);
    return { currentStreak: current, bestStreak: best, successDays: habit.days.length, percent30: Math.round((inWindow / span) * 100) };
  };
  const validateHabit = (input, base = {}) => {
    const kind = input.kind ?? base.kind ?? "good";
    const category = input.category ?? base.category ?? "custom";
    const mode = input.mode ?? base.mode ?? (kind === "bad" ? "quit" : "build");
    const allowed = kind === "bad" ? badCategories : kind === "good" ? goodCategories : null;
    if (!allowed || !allowed.includes(category)) return null;
    if (kind === "bad" && !["quit", "reduce"].includes(mode)) return null;
    if (kind === "good" && mode !== "build") return null;
    const title = text(input.title ?? base.title ?? "");
    if (!title || title.length > 70) return null;
    const startDay = input.startDay === undefined ? base.start_day ?? today : input.startDay;
    if (!day(startDay)) return null;
    const goalText = input.goalText === undefined ? (base.goal_text ?? "") : typeof input.goalText === "string" ? input.goalText.slice(0, 200) : null;
    const motivation = input.motivation === undefined ? (base.motivation ?? "") : typeof input.motivation === "string" ? input.motivation.slice(0, 300) : null;
    const reminderTime = input.reminderTime === undefined ? base.reminder_time ?? null : input.reminderTime;
    if (goalText === null || motivation === null || !timeOk(reminderTime)) return null;
    const initialFreq = input.initialFreq === undefined ? base.initial_freq ?? null : optInt(input.initialFreq, 0, 1000);
    const cpd = input.cigarettesPerDay === undefined ? base.cigarettes_per_day ?? null : optInt(input.cigarettesPerDay, 0, 200);
    const price = input.pricePerPackCents === undefined ? base.price_per_pack_cents ?? null : optInt(input.pricePerPackCents, 0, 1e6);
    const perPack = input.cigarettesPerPack === undefined ? base.cigarettes_per_pack ?? null : optInt(input.cigarettesPerPack, 1, 100);
    const dailyTarget = input.dailyTarget === undefined ? base.daily_target ?? null : optInt(input.dailyTarget, 1, 10000);
    const lastSmokedAt = input.lastSmokedAt === undefined ? base.last_smoked_at ?? null : input.lastSmokedAt === null ? null : Number.isInteger(input.lastSmokedAt) && input.lastSmokedAt > 0 ? input.lastSmokedAt : undefined;
    const targetUnit = input.targetUnit === undefined ? (base.target_unit ?? "") : typeof input.targetUnit === "string" ? input.targetUnit.slice(0, 20) : null;
    const archived = input.archived === undefined ? base.archived ?? 0 : input.archived ? 1 : 0;
    if ([initialFreq, cpd, price, perPack, dailyTarget, lastSmokedAt].includes(undefined) || targetUnit === null) return null;
    return { title, kind, category, startDay, goalText, initialFreq, mode, motivation, reminderTime, archived, cpd, price, perPack, lastSmokedAt, dailyTarget, targetUnit };
  };
  const habitMatch = path.match(/^\/api\/v1\/will\/habits(?:\/([a-f0-9-]{36}))?(?:\/(relapse|smoke))?$/);
  if (habitMatch) {
    const [, id, action] = habitMatch;
    if (method === "GET" && !id) return json({ habits: await habitsWithDays() });
    if (method === "POST" && !id) {
      const input = await read();
      const v = validateHabit(input);
      if (!v) return fail("invalid", 400);
      const row = await db.prepare(`INSERT INTO habits (${habitColumns}) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING ${habitColumns}`).bind(crypto.randomUUID(), user, v.title, Date.now(), v.kind, v.category, v.startDay, v.goalText, v.initialFreq, v.mode, v.motivation, v.reminderTime, v.archived, v.cpd, v.price, v.perPack, v.lastSmokedAt, v.dailyTarget, v.targetUnit).first();
      return json({ habit: { ...row, days: [], relapses: [] } }, 201);
    }
    if (!id) return fail("missing", 404);
    const current = await db.prepare(`SELECT ${habitColumns} FROM habits WHERE id=? AND user_id=?`).bind(id, user).first();
    if (!current) return fail("missing", 404);
    if (method === "PUT" && !action) {
      const input = await read();
      const v = validateHabit(input, current);
      if (!v) return fail("invalid", 400);
      const row = await db.prepare(`UPDATE habits SET title=?,kind=?,category=?,start_day=?,goal_text=?,initial_freq=?,mode=?,motivation=?,reminder_time=?,archived=?,cigarettes_per_day=?,price_per_pack_cents=?,cigarettes_per_pack=?,last_smoked_at=?,daily_target=?,target_unit=? WHERE id=? AND user_id=? RETURNING ${habitColumns}`).bind(v.title, v.kind, v.category, v.startDay, v.goalText, v.initialFreq, v.mode, v.motivation, v.reminderTime, v.archived, v.cpd, v.price, v.perPack, v.lastSmokedAt, v.dailyTarget, v.targetUnit, id, user).first();
      return json({ habit: row });
    }
    if (method === "DELETE" && !action) {
      const result = await db.prepare("DELETE FROM habits WHERE id=? AND user_id=?").bind(id, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    if (method === "POST" && action === "relapse") {
      if (current.kind !== "bad") return fail("invalid", 400);
      const input = await read();
      const relapseDay = input.date === undefined ? today : input.date;
      const note = typeof input.note === "string" ? input.note.slice(0, 300) : "";
      if (!day(relapseDay)) return fail("invalid", 400);
      const row = await db.prepare("INSERT INTO will_relapses (id,habit_id,user_id,day,note,created_at) VALUES (?,?,?,?,?,?) RETURNING id,habit_id,day,note,created_at").bind(crypto.randomUUID(), id, user, relapseDay, note, Date.now()).first();
      await db.prepare("DELETE FROM habit_days WHERE habit_id=? AND day=?").bind(id, relapseDay).run();
      return json({ relapse: row }, 201);
    }
    if (method === "POST" && action === "smoke") {
      const input = await read().catch(() => ({}));
      const at = Number.isInteger(input?.at) && input.at > 0 ? input.at : Date.now();
      const row = await db.prepare(`UPDATE habits SET last_smoked_at=? WHERE id=? AND user_id=? RETURNING ${habitColumns}`).bind(at, id, user).first();
      return row ? json({ habit: row }) : fail("missing", 404);
    }
    return fail("missing", 404);
  }
  const diaryMatch = path.match(/^\/api\/v1\/will\/diary(?:\/([a-f0-9-]{36}))?$/);
  if (diaryMatch) {
    const id = diaryMatch[1];
    const fields = (input) => {
      const score = (value) => value === undefined ? undefined : value === null ? null : whole(value, 0, 100) ? value : "invalid";
      const mood = score(input.mood), wellbeing = score(input.wellbeing), stress = score(input.stress), motivation = score(input.motivation), craving = score(input.craving);
      const str = (value, max) => value === undefined || typeof value === "string" && value.length <= max ? value : "invalid";
      const triggers = str(input.triggers, 500), notes = str(input.notes, 1500), wins = str(input.wins, 800), difficulties = str(input.difficulties, 800);
      if ([mood, wellbeing, stress, motivation, craving, triggers, notes, wins, difficulties].includes("invalid")) return null;
      return { mood, wellbeing, stress, motivation, craving, triggers, notes, wins, difficulties };
    };
    if (method === "GET" && !id) {
      const requestedDay = url?.searchParams.get("day");
      const query = (url?.searchParams.get("q") ?? "").trim();
      if (requestedDay) {
        if (!day(requestedDay)) return fail("invalid", 400);
        const row = await db.prepare("SELECT * FROM will_diary_entries WHERE user_id=? AND day=?").bind(user, requestedDay).first();
        return json({ entry: row ?? null });
      }
      if (query) {
        const like = "%" + query.slice(0, 80) + "%";
        const { results } = await db.prepare("SELECT * FROM will_diary_entries WHERE user_id=? AND (notes LIKE ? OR triggers LIKE ? OR wins LIKE ? OR difficulties LIKE ?) ORDER BY day DESC LIMIT 50").bind(user, like, like, like, like).all();
        return json({ entries: results });
      }
      const { results } = await db.prepare("SELECT * FROM will_diary_entries WHERE user_id=? ORDER BY day DESC LIMIT 100").bind(user).all();
      return json({ entries: results });
    }
    if (method === "POST" && !id) {
      const input = await read();
      const f = fields(input);
      if (!f || !day(input.date)) return fail("invalid", 400);
      const now = Date.now();
      const row = await db.prepare(`INSERT INTO will_diary_entries (id,user_id,day,mood,wellbeing,stress,motivation,craving,triggers,notes,wins,difficulties,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id,day) DO UPDATE SET mood=excluded.mood,wellbeing=excluded.wellbeing,stress=excluded.stress,motivation=excluded.motivation,craving=excluded.craving,triggers=excluded.triggers,notes=excluded.notes,wins=excluded.wins,difficulties=excluded.difficulties,updated_at=excluded.updated_at RETURNING *`)
        .bind(crypto.randomUUID(), user, input.date, f.mood ?? null, f.wellbeing ?? null, f.stress ?? null, f.motivation ?? null, f.craving ?? null, f.triggers ?? "", f.notes ?? "", f.wins ?? "", f.difficulties ?? "", now, now).first();
      return json({ entry: row }, 201);
    }
    if (!id) return fail("missing", 404);
    if (method === "PUT") {
      const input = await read();
      const f = fields(input);
      const current = await db.prepare("SELECT * FROM will_diary_entries WHERE id=? AND user_id=?").bind(id, user).first();
      if (!current) return fail("missing", 404);
      if (!f) return fail("invalid", 400);
      const row = await db.prepare("UPDATE will_diary_entries SET mood=?,wellbeing=?,stress=?,motivation=?,craving=?,triggers=?,notes=?,wins=?,difficulties=?,updated_at=? WHERE id=? AND user_id=? RETURNING *")
        .bind(f.mood === undefined ? current.mood : f.mood, f.wellbeing === undefined ? current.wellbeing : f.wellbeing, f.stress === undefined ? current.stress : f.stress, f.motivation === undefined ? current.motivation : f.motivation, f.craving === undefined ? current.craving : f.craving, f.triggers === undefined ? current.triggers : f.triggers, f.notes === undefined ? current.notes : f.notes, f.wins === undefined ? current.wins : f.wins, f.difficulties === undefined ? current.difficulties : f.difficulties, Date.now(), id, user).first();
      return json({ entry: row });
    }
    if (method === "DELETE") {
      const result = await db.prepare("DELETE FROM will_diary_entries WHERE id=? AND user_id=?").bind(id, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    return fail("missing", 404);
  }
  const goalsMatch = path.match(/^\/api\/v1\/will\/goals(?:\/([a-f0-9-]{36}))?$/);
  if (goalsMatch) {
    const id = goalsMatch[1];
    const cleanSteps = (value) => {
      if (!Array.isArray(value) || value.length > 20) return null;
      const steps = [];
      for (const row of value) {
        if (!row || typeof row.text !== "string" || !row.text.trim() || row.text.length > 120) return null;
        steps.push({ text: row.text.trim(), done: row.done === true });
      }
      return steps;
    };
    const parseGoal = async (input, base) => {
      const title = text(input.title ?? base?.title ?? "");
      const periodDays = input.periodDays === undefined ? base?.period_days : input.periodDays;
      const criteria = typeof (input.criteria ?? base?.criteria) === "string" ? (input.criteria ?? base?.criteria).slice(0, 500) : null;
      const steps = input.steps === undefined ? (base ? JSON.parse(base.steps_json) : []) : cleanSteps(input.steps);
      const status = input.status === undefined ? base?.status ?? "active" : input.status;
      const linked = input.linkedHabitId === undefined ? base?.linked_habit_id ?? null : input.linkedHabitId;
      if (!title || title.length > 120 || !whole(periodDays, 1, 3650) || criteria === null || steps === null || !["active", "paused", "done", "archived"].includes(status)) return null;
      if (linked !== null && linked !== undefined) {
        const owned = await db.prepare("SELECT 1 FROM habits WHERE id=? AND user_id=?").bind(linked, user).first();
        if (!owned) return null;
      }
      return { title, periodDays, criteria, steps, status, linked: linked ?? null };
    };
    if (method === "GET" && !id) {
      const { results } = await db.prepare("SELECT * FROM will_goals WHERE user_id=? ORDER BY created_at DESC,id").bind(user).all();
      return json({ goals: results.map((row) => ({ ...row, steps: JSON.parse(row.steps_json) })) });
    }
    if (method === "POST" && !id) {
      const input = await read();
      const v = await parseGoal(input, null);
      if (!v) return fail("invalid", 400);
      const now = Date.now();
      const row = await db.prepare("INSERT INTO will_goals (id,user_id,title,period_days,criteria,steps_json,linked_habit_id,status,start_day,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?) RETURNING *")
        .bind(crypto.randomUUID(), user, v.title, v.periodDays, v.criteria, JSON.stringify(v.steps), v.linked, v.status, day(input.startDay) ? input.startDay : today, now, now).first();
      return json({ goal: { ...row, steps: JSON.parse(row.steps_json) } }, 201);
    }
    if (!id) return fail("missing", 404);
    const current = await db.prepare("SELECT * FROM will_goals WHERE id=? AND user_id=?").bind(id, user).first();
    if (!current) return fail("missing", 404);
    if (method === "PUT") {
      const input = await read();
      const v = await parseGoal(input, current);
      if (!v) return fail("invalid", 400);
      const row = await db.prepare("UPDATE will_goals SET title=?,period_days=?,criteria=?,steps_json=?,linked_habit_id=?,status=?,updated_at=? WHERE id=? AND user_id=? RETURNING *")
        .bind(v.title, v.periodDays, v.criteria, JSON.stringify(v.steps), v.linked, v.status, Date.now(), id, user).first();
      return json({ goal: { ...row, steps: JSON.parse(row.steps_json) } });
    }
    if (method === "DELETE") {
      const result = await db.prepare("DELETE FROM will_goals WHERE id=? AND user_id=?").bind(id, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    return fail("missing", 404);
  }
  if (path === "/api/v1/will/settings") {
    if (method === "GET") {
      const row = await db.prepare("SELECT ai_consent,diary_reminder,diary_reminder_time,goal_reminder,day_close_reminder FROM will_settings WHERE user_id=?").bind(user).first();
      return json({ settings: row ?? { ai_consent: 0, diary_reminder: 0, diary_reminder_time: null, goal_reminder: 0, day_close_reminder: 0 } });
    }
    if (method === "PUT") {
      const input = await read();
      const current = await db.prepare("SELECT * FROM will_settings WHERE user_id=?").bind(user).first();
      const flag = (key, fallback) => input[key] === undefined ? fallback : input[key] ? 1 : 0;
      const time = input.diaryReminderTime === undefined ? current?.diary_reminder_time ?? null : input.diaryReminderTime;
      if (!timeOk(time)) return fail("invalid", 400);
      const values = {
        ai_consent: flag("aiConsent", current?.ai_consent ?? 0),
        diary_reminder: flag("diaryReminder", current?.diary_reminder ?? 0),
        diary_reminder_time: time,
        goal_reminder: flag("goalReminder", current?.goal_reminder ?? 0),
        day_close_reminder: flag("dayCloseReminder", current?.day_close_reminder ?? 0),
      };
      await db.prepare("INSERT INTO will_settings (user_id,ai_consent,diary_reminder,diary_reminder_time,goal_reminder,day_close_reminder,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET ai_consent=excluded.ai_consent,diary_reminder=excluded.diary_reminder,diary_reminder_time=excluded.diary_reminder_time,goal_reminder=excluded.goal_reminder,day_close_reminder=excluded.day_close_reminder,updated_at=excluded.updated_at")
        .bind(user, values.ai_consent, values.diary_reminder, values.diary_reminder_time, values.goal_reminder, values.day_close_reminder, Date.now()).run();
      return json({ settings: values });
    }
    return fail("missing", 404);
  }
  if (path === "/api/v1/will/overview" && method === "GET") {
    const habits = await habitsWithDays();
    const enriched = habits.map((habit) => ({ ...habit, stats: habitStats(habit) }));
    const calendar = [];
    const anyDone = new Set(habits.flatMap((h) => h.days));
    for (let i = 89; i >= 0; i--) {
      const day = offsetDay(-i);
      calendar.push({ day, done: anyDone.has(day) });
    }
    const allRelapses = habits.flatMap((h) => h.relapses.map((r) => ({ habitId: h.id, ...r })));
    const comeback = allRelapses.some((r) => habits.find((h) => h.id === r.habitId)?.days.some((d) => d > r.day));
    const maxBest = Math.max(0, ...enriched.map((h) => h.stats.bestStreak));
    const totalSuccessDays = anyDone.size;
    const achievements = [
      { id: "first-step", achieved: habits.length > 0 || totalSuccessDays > 0 },
      { id: "first-day", achieved: totalSuccessDays > 0 },
      { id: "streak-3", achieved: maxBest >= 3 },
      { id: "streak-7", achieved: maxBest >= 7 },
      { id: "streak-14", achieved: maxBest >= 14 },
      { id: "streak-30", achieved: maxBest >= 30 },
      { id: "streak-60", achieved: maxBest >= 60 },
      { id: "streak-90", achieved: maxBest >= 90 },
      { id: "comeback", achieved: comeback },
      { id: "personal-record", achieved: totalSuccessDays >= 90 },
    ];
    const savings = enriched.filter((h) => h.kind === "bad" && ["smoking", "ecig", "nicotine"].includes(h.category) && h.cigarettes_per_day > 0).map((h) => {
      const smokeFreeDays = h.stats.successDays;
      const avoided = smokeFreeDays * h.cigarettes_per_day;
      const savedCents = h.cigarettes_per_pack > 0 && h.price_per_pack_cents != null ? Math.round((avoided / h.cigarettes_per_pack) * h.price_per_pack_cents) : null;
      return { habitId: h.id, title: h.title, smokeFreeDays, avoided, savedCents, lastSmokedAt: h.last_smoked_at };
    });
    const goalsData = await db.prepare("SELECT id,title,period_days,steps_json,status,start_day FROM will_goals WHERE user_id=? AND status='active'").bind(user).all();
    return json({
      habits: enriched,
      calendar90: calendar,
      achievements,
      savings,
      relapses: allRelapses,
      today: {
        date: today,
        pendingGood: enriched.filter((h) => h.kind === "good" && !h.archived && !h.days.includes(today)).map((h) => h.id),
        badNotRelapsed: enriched.filter((h) => h.kind === "bad" && !h.archived && !h.relapses.some((r) => r.day === today)).map((h) => h.id),
      },
      goals: goalsData.results.map((row) => ({ ...row, steps: JSON.parse(row.steps_json) })),
      totals: { habits: habits.length, activeHabits: habits.filter((h) => !h.archived).length, successDays: totalSuccessDays, bestStreak: maxBest },
    });
  }
  return fail("missing", 404);
}
__name(willCabinet, "willCabinet");


// ../../iron-force/server/credentials.ts
var encoder2 = new TextEncoder();
var validPassword = /* @__PURE__ */ __name((value) => typeof value === "string" && value.length >= 12 && value.length <= 128, "validPassword");
var validEmail = /* @__PURE__ */ __name((value) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), "validEmail");
async function passwordHash(value, salt) {
  const key = await crypto.subtle.importKey("raw", encoder2.encode(value), "PBKDF2", false, ["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder2.encode(salt), iterations: 1e5, hash: "SHA-256" }, key, 256)));
}
__name(passwordHash, "passwordHash");
function equal(left, right) {
  let difference = left.length ^ right.length;
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}
__name(equal, "equal");

// ../../iron-force/server/accounts.ts
var verification = /* @__PURE__ */ __name(async (db, user) => !!await db.prepare("SELECT email_verified_at FROM account_settings WHERE user_id=? AND email_verified_at IS NOT NULL").bind(user).first(), "verification");
function mailReady(mail) {
  return !!linkOrigin(mail) && (!!mail.key && !!mail.sender || !!mail.transport);
}
__name(mailReady, "mailReady");
async function mailAvailable(mail) {
  if (!mailReady(mail)) return false;
  if (!mail.transport) return true;
  try {
    const result = await mail.transport.fetch(new Request("https://iron-mail.internal/ready", {
      signal: AbortSignal.timeout(4500)
    }));
    return result.status === 204;
  } catch {
    return false;
  }
}
function linkOrigin(mail) {
  try {
    const url = new URL(mail.origin ?? "");
    return url.protocol === "https:" && !url.username && !url.password ? url.origin : null;
  } catch {
    return null;
  }
}
__name(linkOrigin, "linkOrigin");
async function requestAccountLink(db, email, kind, mail, locale) {
  const origin = linkOrigin(mail);
  if (!origin || !mailReady(mail)) return;
  const found = await db.prepare(`SELECT id,email,password_hash FROM users WHERE email=? AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=users.id)
    AND (?='reset' OR NOT EXISTS(SELECT 1 FROM account_settings WHERE user_id=users.id AND email_verified_at IS NOT NULL))`).bind(email, kind).first();
  if (!found) return;
  const now = Date.now(), code = hex(crypto.getRandomValues(new Uint8Array(32)));
  const lifetime = kind === "reset" ? 20 * 60 * 1e3 : 24 * 3600 * 1e3;
  const [, issued] = await db.batch([
    db.prepare("DELETE FROM account_links WHERE expires_at<=?").bind(now),
    db.prepare(`INSERT INTO account_links (hash,user_id,kind,expires_at)
      SELECT ?,id,?,? FROM users WHERE id=? AND password_hash=?
      AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=users.id)
      AND (?='reset' OR NOT EXISTS(SELECT 1 FROM account_settings WHERE user_id=users.id AND email_verified_at IS NOT NULL))`)
      .bind(await digest(code), kind, now + lifetime, found.id, found.password_hash, kind)
  ]);
  if (!issued.meta.changes) return;
  const link = origin + "/?lang=" + encodeURIComponent(locale) + "#account-" + kind + "=" + code;
  const payload = {
    from: mail.sender,
    to: [found.email],
    ...accountMailMessage(kind, locale, link)
  };
  try {
    const request = new Request(mail.transport ? "https://iron-mail.internal/send" : "https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...!mail.transport ? { Authorization: "Bearer " + mail.key } : {} },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8e3)
    });
    const result = mail.transport ? await mail.transport.fetch(request) : await fetch(request);
    if (!result.ok) console.error("Account email transport rejected a request", result.status);
  } catch {
    console.error("Account email transport unavailable");
  }
}
__name(requestAccountLink, "requestAccountLink");
async function accountPublic(db, path, read, mail, wait, locale) {
  const route = path.match(/^\/api\/v1\/auth\/email\/(verify|reset)\/(request|confirm)$/);
  if (!route) return;
  const kind = route[1], input = await read();
  if (route[2] === "request") {
    const email = text(input.email).toLowerCase();
    if (!validEmail(email)) return fail("invalid", 400);
    if (!mailReady(mail)) return fail("unavailable", 503);
    const now2 = Date.now(), bucket = await digest("email:" + kind + ":" + email);
    const [limit] = await db.batch([
      db.prepare(`INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET
        attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,4) END,
        expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts`).bind(bucket, now2 + 9e5, now2, now2),
      db.prepare("DELETE FROM auth_budget WHERE expires_at<=?").bind(now2)
    ]);
    if ((limit.results[0]?.attempts ?? 4) <= 3) wait(requestAccountLink(db, email, kind, mail, locale).catch(() => console.error("Unable to issue account link")));
    return json({ ok: true }, 202);
  }
  const token = text(input.token);
  if (!/^[a-f0-9]{64}$/.test(token) || kind === "reset" && !validPassword(input.password)) return fail("invalid", 400);
  const hash = await digest(token), nonce = crypto.randomUUID(), now = Date.now();
  const consume = db.prepare(`UPDATE account_links SET used_nonce=? WHERE hash=? AND kind=? AND expires_at>? AND used_nonce IS NULL
    AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=account_links.user_id)`).bind(nonce, hash, kind, now);
  const selected = "(SELECT user_id FROM account_links WHERE hash=? AND used_nonce=?)";
  const statements = [consume];
  if (kind === "verify") statements.push(db.prepare(`INSERT INTO account_settings (user_id,email_verified_at)
    SELECT user_id,? FROM account_links WHERE hash=? AND used_nonce=? ON CONFLICT(user_id) DO UPDATE SET email_verified_at=excluded.email_verified_at`).bind(now, hash, nonce));
  else {
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    statements.push(
      db.prepare(`UPDATE users SET password_hash=?,salt=? WHERE id=${selected}`).bind(await passwordHash(input.password, salt), salt, hash, nonce),
      db.prepare(`DELETE FROM sessions WHERE user_id=${selected}`).bind(hash, nonce),
      db.prepare(`UPDATE mobile_sessions SET revoked_at=? WHERE revoked_at IS NULL AND user_id=${selected}`).bind(now, hash, nonce)
    );
  }
  // Confirming one request invalidates any other links for the same operation.
  statements.push(db.prepare(`DELETE FROM account_links WHERE kind=? AND user_id=${selected}`).bind(kind, hash, nonce));
  const [changed] = await db.batch(statements);
  return changed.meta.changes ? json({ ok: true }) : fail("invalid_link", 400);
}
__name(accountPublic, "accountPublic");
async function exportAccount(db, account) {
  const id = account.id;
  const selections = [
    ["profile", "SELECT email_verified_at,searchable FROM account_settings WHERE user_id=?"],
    ["workouts", "SELECT id,title,minutes,completed_on,created_at,source_id FROM workouts WHERE user_id=?"],
    ["workoutSets", "SELECT s.id,s.workout_id,s.exercise_id,s.reps,s.weight_grams,s.duration_sec,s.created_at FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=?"],
    ["nutrition", "SELECT id,day,title,kcal,protein_g,carbs_g,fat_g,created_at FROM nutrition_entries WHERE user_id=?"],
    ["plans", "SELECT id,title,items,created_at FROM training_plans WHERE owner_id=?"],
    ["assignments", "SELECT id,room_id,coach_id,athlete_id,title,items,created_at FROM plan_assignments WHERE athlete_id=? OR coach_id=?"],
    ["athleteProfile", "SELECT goal,level,equipment,height_cm,target_weight_g,space,units FROM athlete_profiles WHERE user_id=?"],
    ["measurements", "SELECT id,day,weight_g,waist_mm,chest_mm,hips_mm,note,photo_data,created_at FROM athlete_measurements WHERE user_id=? ORDER BY day,created_at"],
    ["coachProfile", "SELECT specialty,bio FROM coach_profiles WHERE user_id=?"],
    ["habits", "SELECT id,title,created_at FROM habits WHERE user_id=?"],
    ["habitDays", "SELECT d.habit_id,d.day FROM habit_days d JOIN habits h ON h.id=d.habit_id WHERE h.user_id=?"],
    ["ecoActivities", "SELECT id,activity,activity_day,minutes FROM eco_activities WHERE user_id=?"],
    ["roomCoachConsents", "SELECT room_id,granted_at FROM room_coach_consents WHERE user_id=?"],
    ["roomAttendance", "SELECT a.session_id,s.room_id,a.status,a.recorded_at FROM room_attendance a JOIN room_sessions s ON s.id=a.session_id WHERE a.user_id=?"],
    ["organizedRoomSessions", "SELECT s.id,s.room_id,s.title,s.starts_at,s.duration_minutes,s.cancelled_at FROM room_sessions s JOIN rooms r ON r.id=s.room_id WHERE r.owner_id=?"],
    ["roomMemberships", "SELECT room_id FROM room_members WHERE user_id=?"],
    ["ownedRooms", "SELECT id,title,description,accent FROM rooms WHERE owner_id=?"],
    ["posts", "SELECT id,room_id,body,created_at FROM community_posts WHERE author_id=?"],
    ["comments", "SELECT id,post_id,body,created_at FROM community_comments WHERE author_id=?"],
    ["eventResults", "SELECT event_id,value,unit,state,submitted_at,reviewed_at FROM event_results WHERE user_id=?"],
    ["reactions", "SELECT post_id FROM post_reactions WHERE user_id=?"],
    ["reports", "SELECT post_id,reason,created_at,reviewed_at FROM post_reports WHERE reporter_id=?"],
    ["events", "SELECT id,kind,title,description,event_day,archived_at FROM community_events WHERE owner_id=?"],
    ["eventRegistrations", "SELECT event_id FROM event_entries WHERE user_id=?"],
    ["support", "SELECT id,subject,body,created_at,closed_at FROM support_requests WHERE user_id=?"],
    ["mobileDevices", "SELECT id,device,expires_at,last_used_at,revoked_at FROM mobile_sessions WHERE user_id=?"]
  ];
  const rows = await db.batch(selections.map(([, sql]) => db.prepare(sql).bind(...sql.includes(" OR ") ? [id, id] : [id])));
  return json(
    { account, exportedAt: Date.now(), data: Object.fromEntries(selections.map(([key], index) => [key, rows[index].results])) },
    200,
    { "Content-Disposition": 'attachment; filename="iron-force-personal-data.json"' }
  );
}
__name(exportAccount, "exportAccount");
const DELETE_CONFIRM_WORDS = new Set(["DELETE", "ВИДАЛИТИ", "УДАЛИТЬ", "刪除"]);
async function accountFlags(db, account, adminUserId) {
  if (!account) return account;
  const ownerId = typeof adminUserId === "string" ? adminUserId.trim() : "";
  const isOwner = ownerId !== "" && account.id === ownerId;
  let isAdmin = isOwner;
  if (!isAdmin) isAdmin = !!(await db.prepare("SELECT 1 FROM admin_grants WHERE user_id=? AND revoked_at IS NULL AND suspended_at IS NULL").bind(account.id).first().catch(() => null));
  return { ...account, isOwner, isAdmin };
}
__name(accountFlags, "accountFlags");
async function tombstoned(db, userId) {
  try {
    return !!(await db.prepare("SELECT 1 FROM account_deletions WHERE user_id_hash=?").bind(await digest(userId)).first());
  } catch { return false; }
}
__name(tombstoned, "tombstoned");
const HARD_DELETE_COLUMNS = [
  ["sessions", "user_id"], ["workouts", "user_id"], ["habits", "user_id"],
  ["will_relapses", "user_id"], ["will_diary_entries", "user_id"], ["will_goals", "user_id"], ["will_settings", "user_id"],
  ["coach_profiles", "user_id"], ["athlete_profiles", "user_id"], ["training_plans", "owner_id"],
  ["plan_assignments", "athlete_id"], ["plan_assignments", "coach_id"],
  ["community_posts", "author_id"], ["post_reactions", "user_id"], ["post_reports", "reporter_id"],
  ["community_events", "owner_id"], ["event_entries", "user_id"], ["eco_activities", "user_id"],
  ["admin_totp_steps", "user_id"], ["admin_totp_secrets", "user_id"], ["account_suspensions", "user_id"],
  ["mobile_sessions", "user_id"], ["sync_records", "user_id"], ["sync_receipts", "user_id"],
  ["account_settings", "user_id"], ["account_links", "user_id"], ["nutrition_entries", "user_id"],
  ["support_requests", "user_id"], ["room_attendance", "user_id"], ["room_coach_consents", "user_id"],
  ["community_comments", "author_id"], ["comment_reports", "reporter_id"],
  ["ai_profiles", "user_id"], ["ai_chats", "user_id"], ["ai_messages", "user_id"], ["ai_programs", "user_id"], ["ai_checkins", "user_id"],
  ["athlete_measurements", "user_id"],
  ["social_profiles", "user_id"], ["social_follows", "follower_id"], ["social_follows", "followee_id"],
  ["social_blocks", "blocker_id"], ["social_blocks", "blocked_id"], ["social_saved", "user_id"],
  ["social_conversations", "user_a"], ["social_conversations", "user_b"], ["social_messages", "sender_id"],
  ["social_notifications", "user_id"], ["social_notifications", "actor_id"], ["social_reports", "reporter_id"], ["social_prefs", "user_id"],
  ["arena_events", "owner_id"], ["arena_teams", "captain_id"], ["arena_team_members", "user_id"],
  ["arena_team_requests", "user_id"], ["arena_team_requests", "created_by"], ["arena_entries", "user_id"],
  ["arena_results", "user_id"], ["arena_result_history", "user_id"], ["arena_result_history", "actor_id"],
  ["arena_task_done", "user_id"], ["arena_achievements", "user_id"], ["arena_prefs", "user_id"],
  ["eco_records", "user_id"], ["eco_record_history", "actor_id"], ["eco_task_progress", "user_id"],
  ["eco_challenges", "owner_id"], ["eco_challenge_entries", "user_id"], ["eco_challenge_results", "user_id"],
  ["eco_achievements", "user_id"], ["eco_prefs", "user_id"], ["eco_events", "owner_id"], ["eco_event_entries", "user_id"],
  ["coach_center_profiles", "user_id"], ["coach_clients", "coach_id"], ["coach_clients", "athlete_id"],
  ["coach_client_consents", "coach_id"], ["coach_client_consents", "athlete_id"], ["coach_programs", "owner_id"],
  ["coach_assignments", "coach_id"], ["coach_assignments", "athlete_id"], ["coach_assignment_results", "athlete_id"],
  ["coach_calendar_events", "coach_id"], ["coach_attendance", "athlete_id"], ["coach_attendance", "coach_id"],
  ["coach_attendance_history", "coach_id"], ["coach_attendance_history", "athlete_id"], ["coach_attendance_history", "actor_id"],
  ["coach_reports", "coach_id"], ["coach_reports", "athlete_id"], ["coach_ai_drafts", "coach_id"], ["coach_ai_drafts", "athlete_id"],
  ["rooms", "owner_id"], ["room_invite_links", "created_by"], ["room_join_requests", "user_id"],
  ["room_memberships_meta", "user_id"], ["room_members", "user_id"], ["room_blocks", "user_id"], ["room_blocks", "blocked_by"],
  ["room_materials", "author_id"], ["room_videos", "coach_id"],
  ["account_birth_dates", "user_id"], ["account_age_changes", "user_id"], ["account_age_changes", "actor_id"],
  ["junior_invitations", "coach_id"], ["junior_invitations", "guardian_id"], ["junior_groups", "coach_id"],
  ["junior_programs", "coach_id"], ["junior_observations", "coach_id"],
  ["admin_grants", "user_id"], ["admin_warnings", "user_id"], ["admin_warnings", "issued_by"],
  ["admin_restrictions", "user_id"], ["admin_restrictions", "created_by"], ["admin_moderation_cases", "created_by"],
  ["admin_backups", "recorded_by"]
];
async function hardDeleteAccount(db, userId) {
  await db.prepare("DELETE FROM admin_cabinet_sessions WHERE session_hash IN (SELECT token_hash FROM sessions WHERE user_id=?)").bind(userId).run().catch(() => null);
  await db.prepare("DELETE FROM mobile_used_refresh WHERE session_id IN (SELECT id FROM mobile_sessions WHERE user_id=?)").bind(userId).run().catch(() => null);
  await db.prepare("DELETE FROM google_identities WHERE user_id=?").bind(userId).run().catch(() => null);
  await db.prepare("DELETE FROM google_challenges WHERE user_id=?").bind(userId).run().catch(() => null);
  const statements = [
    db.prepare("UPDATE arena_events SET invited_user_id=NULL WHERE invited_user_id=?").bind(userId),
    db.prepare("UPDATE arena_results SET reviewed_by=NULL WHERE reviewed_by=?").bind(userId),
    db.prepare("UPDATE eco_challenge_results SET reviewed_by=NULL WHERE reviewed_by=?").bind(userId),
    db.prepare("UPDATE room_join_requests SET decided_by=NULL WHERE decided_by=?").bind(userId),
    db.prepare("UPDATE coach_calendar_events SET athlete_id=NULL WHERE athlete_id=?").bind(userId),
    db.prepare("UPDATE room_audit_log SET actor_id=NULL,target_user_id=NULL WHERE actor_id=? OR target_user_id=?").bind(userId, userId),
    db.prepare("UPDATE admin_moderation_cases SET assignee_id=NULL,decided_by=NULL WHERE assignee_id=? OR decided_by=?").bind(userId, userId),
    db.prepare("UPDATE admin_module_flags SET updated_by=NULL WHERE updated_by=?").bind(userId),
    db.prepare("UPDATE admin_settings SET updated_by=NULL WHERE updated_by=?").bind(userId),
    db.prepare("UPDATE admin_ai_config SET updated_by=NULL WHERE updated_by=?").bind(userId),
    db.prepare("UPDATE junior_consent_events SET actor_id=NULL WHERE actor_id=?").bind(userId),
    db.prepare("DELETE FROM admin_audit WHERE actor_id=? OR target_id=?").bind(userId, userId),
    db.prepare("DELETE FROM junior_group_members WHERE member_id=? OR member_id IN (SELECT p.id FROM junior_profiles p JOIN junior_invitations i ON i.id=p.id WHERE i.guardian_id=? OR i.coach_id=?)").bind(userId, userId, userId),
    ...HARD_DELETE_COLUMNS.map(([table, column]) => db.prepare(`DELETE FROM ${table} WHERE ${column}=?`).bind(userId))
  ];
  statements.push(db.prepare("DELETE FROM users WHERE id=?").bind(userId));
  statements.push(db.prepare("INSERT INTO account_deletions(user_id_hash,deleted_at) VALUES (?,?) ON CONFLICT(user_id_hash) DO NOTHING").bind(await digest(userId), Date.now()));
  await db.batch(statements);
}
__name(hardDeleteAccount, "hardDeleteAccount");
async function accounts({ db, account, path, method, read, tokenHash, adminUserId }) {
  if (!path.startsWith("/api/v1/account/")) return;
  if (!account) return fail("unauthorized", 401);
  if (path === "/api/v1/account/profile" && method === "GET") {
    const settings = await db.prepare("SELECT email_verified_at,searchable FROM account_settings WHERE user_id=?").bind(account.id).first();
    return json({ account: await accountFlags(db, account, adminUserId), emailVerified: !!settings?.email_verified_at, searchable: settings?.searchable === 1 });
  }
  if (path === "/api/v1/account/profile" && method === "PUT") {
    const input = await read(), name = text(input.name);
    if (!name || name.length > 80 || typeof input.searchable !== "boolean") return fail("invalid", 400);
    await db.batch([
      db.prepare("UPDATE users SET name=? WHERE id=?").bind(name, account.id),
      db.prepare("INSERT INTO account_settings (user_id,searchable) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET searchable=excluded.searchable").bind(account.id, input.searchable ? 1 : 0)
    ]);
    return json({ ok: true });
  }
  if (path === "/api/v1/account/support" && method === "GET") {
    const { results } = await db.prepare("SELECT id,subject,body,created_at,closed_at FROM support_requests WHERE user_id=? ORDER BY created_at DESC,id LIMIT 50").bind(account.id).all();
    return json({ requests: results });
  }
  if (path === "/api/v1/account/support" && method === "POST") {
    const input = await read(), subject = text(input.subject), body = text(input.body);
    if (!subject || subject.length > 120 || !body || body.length > 1600) return fail("invalid", 400);
    const result = await db.prepare("INSERT INTO support_requests (id,user_id,subject,body,created_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM support_requests WHERE user_id=? AND closed_at IS NULL)<5").bind(crypto.randomUUID(), account.id, subject, body, Date.now(), account.id).run();
    return result.meta.changes ? json({ ok: true }, 201) : fail("limit", 409);
  }
  if (path === "/api/v1/account/export" && method === "GET") return exportAccount(db, account);
  if (path === "/api/v1/account/web-sessions" && method === "GET" && tokenHash) {
    const row = await db.prepare("SELECT COUNT(*) AS count FROM sessions WHERE user_id=? AND expires_at>?").bind(account.id, Date.now()).first();
    return json({ count: row?.count ?? 0 });
  }
  if (path === "/api/v1/account/web-sessions" && method === "DELETE" && tokenHash) {
    await db.prepare("DELETE FROM sessions WHERE user_id=? AND token_hash<>?").bind(account.id, tokenHash).run();
    return json({ ok: true });
  }
  if (path === "/api/v1/account/delete" && method === "POST") {
    if (account.id === adminUserId?.trim()) return fail("account_protected", 403);
    const input = await read();
    const confirm = typeof input.confirm === "string" ? input.confirm.trim().toUpperCase() : "";
    if (!DELETE_CONFIRM_WORDS.has(confirm)) return fail("invalid", 400);
    const now = Date.now();
    const bucket = await digest(`account-delete:${account.id}`);
    const budget = await db.prepare(
      "INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,6) END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts"
    ).bind(bucket, now + 900000, now, now).first().catch(() => null);
    if ((budget?.attempts ?? 6) > 5) return json({ error: "rate" }, 429, { "Retry-After": "900" });
    const user = await db.prepare("SELECT salt,password_hash FROM users WHERE id=?").bind(account.id).first();
    if (!user || typeof input.password !== "string" || !input.password || !equal(await passwordHash(input.password, user.salt), user.password_hash)) return fail("credentials", 401);
    await hardDeleteAccount(db, account.id);
    return json({ ok: true }, 200, { "Set-Cookie": "iron_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" });
  }
  return fail("missing", 404);
}
__name(accounts, "accounts");

// ../../iron-force/server/level.ts
async function level({ path, method, account, db }) {
  if (path !== "/api/v1/level") return;
  if (method !== "GET") return fail("missing", 404);
  if (!account) return fail("unauthorized", 401);
  if (account.role !== "athlete") return fail("role", 403);
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const { results } = await db.prepare(`SELECT day,MAX(workout) workout,MAX(habit) habit,MAX(eco) eco FROM (
      SELECT completed_on day,1 workout,0 habit,0 eco FROM workouts WHERE user_id=?
      UNION ALL SELECT d.day,0,1,0 FROM habit_days d JOIN habits h ON h.id=d.habit_id WHERE h.user_id=?
      UNION ALL SELECT activity_day,0,0,1 FROM eco_activities WHERE user_id=?
    ) WHERE day<=? GROUP BY day ORDER BY day DESC`).bind(account.id, account.id, account.id, today).all();
  const first = results[0]?.day;
  const reference = Date.parse(today);
  const start = first === today ? 0 : 1;
  let streak = 0;
  for (const row of results) {
    if (Date.parse(row.day) !== reference - (start + streak) * 864e5) break;
    streak++;
  }
  const xp = results.length * 10;
  return json({
    xp,
    level: 1 + Math.floor(xp / 100),
    activeDays: results.length,
    streak,
    milestones: [
      { id: "first-workout", achieved: results.some((row) => row.workout === 1) },
      { id: "first-habit", achieved: results.some((row) => row.habit === 1) },
      { id: "first-eco", achieved: results.some((row) => row.eco === 1) },
      { id: "ten-active-days", achieved: results.length >= 10 }
    ]
  });
}
__name(level, "level");

// ../../iron-force/src/zero-circuits.ts
var zeroCircuits = [ /* zero-catalog:circuits:start */
  {"id":"beginner-bodyweight","focus":"beginner","level":1,"rounds":2,"name":["Коло для початківців","Beginner circuit","Круг для начинающих","初學者循環訓練"],"instructions":["Виконуйте кожну вправу 30 секунд у комфортному темпі. Між вправами відпочивай 30 секунд. Друге коло — за самопочуттям.","Perform each exercise for 30 seconds at a comfortable pace. Rest 30 seconds between exercises. Do a second round only if you feel ready.","Выполняйте каждое упражнение 30 секунд в комфортном темпе. Между упражнениями отдыхайте 30 секунд. Второй круг — по самочувствию.","以舒適節奏每個動作做30秒，動作之間休息30秒。視身體狀況決定是否進行第二輪。"],"softer":["Колінa у віджиманні від стіни не потрібні: крокніть ближче до стіни та зменшіть амплітуду.","Step closer to the wall and reduce range instead.","Шагните ближе к стене и уменьшите амплитуду.","站得更靠近牆面並縮小動作幅度。"],"steps":[{"exerciseId":"squat","workSeconds":30,"restSeconds":30},{"exerciseId":"wall-pushup","workSeconds":30,"restSeconds":30},{"exerciseId":"march","workSeconds":30,"restSeconds":30}]},
  {"id":"small-space","focus":"limited","level":1,"rounds":2,"name":["Рух у невеликому приміщенні","Small-space movement","Движение в небольшом помещении","小空間活動"],"instructions":["Рухайтеся в комфортному темпі, звільніть простір біля стіни.","Move at a comfortable pace and clear space beside a wall.","Двигайтесь в комфортном темпе и освободите место у стены.","以舒適的節奏活動，並清空牆邊空間。"],"softer":["Тримайтеся за стіну для рівноваги в кожній вправі.","Hold the wall for balance in each exercise.","Держитесь за стену для равновесия в каждом упражнении.","每個動作扶牆保持平衡。"],"steps":[{"exerciseId":"wall-pushup","workSeconds":20,"restSeconds":40},{"exerciseId":"calf-raise","workSeconds":20,"restSeconds":40},{"exerciseId":"march","workSeconds":20,"restSeconds":40}]},
  {"id":"mat-recovery","focus":"recovery","level":1,"rounds":2,"name":["Вправи на підлозі","Floor circuit","Упражнения на полу","地板循環"],"instructions":["Виконуйте повільно на стійкій поверхні. Відпочивайте між вправами.","Move slowly on a stable surface and rest between exercises.","Выполняйте медленно на устойчивой поверхности. Отдыхайте между упражнениями.","在穩定表面緩慢練習，每個動作之間休息。"],"softer":["Пропустіть вправу, яка викликає дискомфорт, і відпочиньте довше.","Skip any exercise that feels uncomfortable and rest longer.","Пропустите упражнение с дискомфортом и отдыхайте дольше.","跳過引起不適的動作並多休息。"],"steps":[{"exerciseId":"bridge","workSeconds":25,"restSeconds":35},{"exerciseId":"bird-dog","workSeconds":25,"restSeconds":35},{"exerciseId":"dead-bug","workSeconds":25,"restSeconds":35}]},
  {"id":"posterior-chain","focus":"split","level":2,"rounds":2,"name":["Задня група м’язів","Posterior chain","Задняя группа мышц","後側肌群"],"instructions":["Починайте з невеликої амплітуди та зберігайте рівний темп.","Start with a small range of motion and keep a steady pace.","Начните с небольшой амплитуды и сохраняйте ровный темп.","從小幅度開始，保持穩定節奏。"],"softer":["Нахил таза робіть сидячи або з меншою глибиною.","Do the hip hinge seated or shallower.","Выполняйте наклон таза сидя или с меньшей глубиной.","坐姿進行髖鉸鏈或減小幅度。"],"steps":[{"exerciseId":"bridge","workSeconds":25,"restSeconds":30},{"exerciseId":"bandless-row","workSeconds":20,"restSeconds":35},{"exerciseId":"hip-hinge","workSeconds":25,"restSeconds":30},{"exerciseId":"bird-dog","workSeconds":20,"restSeconds":35}]},
  {"id":"beginner-mobility","focus":"beginner","level":1,"rounds":2,"name":["Мобільність для початківців","Beginner mobility","Мобильность для начинающих","初學者活動度"],"instructions":["М’які плавні рухи без ривків. Дихання вільне, амплітуда комфортна.","Gentle smooth movements without jerks. Breathe freely, comfortable range.","Мягкие плавные движения без рывков. Дыхание свободное, амплитуда комфортная.","輕柔平順的動作，不要猛晃。呼吸放鬆，幅度舒適。"],"softer":["Сидіть або тримайтеся за опору під час кожної вправи.","Sit or hold support during each exercise.","Сидите или держитесь за опору в каждом упражнении.","坐姿進行或扶著支撐物。"],"steps":[{"exerciseId":"shoulder-rolls","workSeconds":20,"restSeconds":20},{"exerciseId":"standing-twist","workSeconds":20,"restSeconds":20},{"exerciseId":"ankle-circles","workSeconds":20,"restSeconds":20},{"exerciseId":"wall-calf-stretch","workSeconds":20,"restSeconds":20}]},
  {"id":"beginner-strength-foundation","focus":"beginner","level":1,"rounds":3,"name":["Основи сили для початківців","Beginner strength foundation","Основы силы для начинающих","初學者力量基礎"],"instructions":["20 секунд роботи, 40 секунд відпочинку. Техніка важливіша за швидкість; третє коло лише за доброго самопочуття.","20 seconds work, 40 seconds rest. Technique over speed; third round only if you feel good.","20 секунд работы, 40 секунд отдыха. Техника важнее скорости; третий круг только при хорошем самочувствии.","運動20秒、休息40秒。動作正確比速度重要，身體狀況好才進行第三輪。"],"softer":["Сідайте на стілець у присіданні та тримайтеся за стіну у віджиманні.","Chair squat and wall support in push-up.","Стул-присед и опора у стены в отжиманиях.","深蹲坐椅子，伏地挺身扶牆。"],"steps":[{"exerciseId":"squat","workSeconds":20,"restSeconds":40},{"exerciseId":"wall-pushup","workSeconds":20,"restSeconds":40},{"exerciseId":"bridge","workSeconds":20,"restSeconds":40},{"exerciseId":"bird-dog","workSeconds":20,"restSeconds":40}]},
  {"id":"intermediate-fullbody","focus":"intermediate","level":2,"rounds":3,"name":["Усе тіло: середній рівень","Intermediate full body","Всё тело: средний уровень","中級全身訓練"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Додавайте коло щотижня, якщо відновлення достатнє.","30 seconds work, 30 seconds rest. Add a round weekly if recovery is enough.","30 секунд работы, 30 секунд отдыха. Добавляйте круг каждую неделю при достаточном восстановлении.","運動30秒、休息30秒。恢復足夠時，每週增加一輪。"],"softer":["Замінити віджимання на варіант із колін або лавки.","Replace push-ups with knee or bench version.","Замените отжимания вариантом с колен или со скамьи.","將伏地挺身改為跪姿或長凳版本。"],"steps":[{"exerciseId":"squat-reach","workSeconds":30,"restSeconds":30},{"exerciseId":"push-up","workSeconds":30,"restSeconds":30},{"exerciseId":"hip-hinge","workSeconds":30,"restSeconds":30},{"exerciseId":"forearm-plank","workSeconds":30,"restSeconds":30}]},
  {"id":"intermediate-lower","focus":"intermediate","level":2,"rounds":3,"name":["Ноги: середній рівень","Intermediate legs","Ноги: средний уровень","中級腿部訓練"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Коліна передньою ногою не виходять далеко за носок.","30 seconds work, 30 seconds rest. Keep front knee from travelling far past toes.","30 секунд работы, 30 секунд отдыха. Переднее колено не выходит далеко за носок.","運動30秒、休息30秒。前膝不要過度超過腳尖。"],"softer":["Менша глибина випаду і рука на опорі.","Shallower lunge depth and hand support.","Меньшая глубина выпада и рука на опоре.","減小弓步深度並扶支撐物。"],"steps":[{"exerciseId":"static-lunge","workSeconds":30,"restSeconds":30},{"exerciseId":"bridge-march","workSeconds":30,"restSeconds":30},{"exerciseId":"calf-raise","workSeconds":30,"restSeconds":30},{"exerciseId":"wall-sit","workSeconds":30,"restSeconds":30}]},
  {"id":"intermediate-core","focus":"intermediate","level":2,"rounds":3,"name":["Корпус: середній рівень","Intermediate core","Корпус: средний уровень","中級核心訓練"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Поперек у планках не провалюється.","30 seconds work, 30 seconds rest. Do not let lower back sag in planks.","30 секунд работы, 30 секунд отдыха. Поясница в планках не проваливается.","運動30秒、休息30秒。平板時下背不要下沉。"],"softer":["Планки з колін і коротші утримання.","Knee planks and shorter holds.","Планки с колен и более короткие удержания.","跪姿平板並縮短維持時間。"],"steps":[{"exerciseId":"dead-bug","workSeconds":30,"restSeconds":30},{"exerciseId":"forearm-plank","workSeconds":30,"restSeconds":30},{"exerciseId":"modified-side-plank","workSeconds":30,"restSeconds":30},{"exerciseId":"hollow-body-hold","workSeconds":30,"restSeconds":30}]},
  {"id":"advanced-power-endurance","focus":"advanced","level":3,"rounds":3,"name":["Сила та витривалість: просунутий рівень","Advanced power and endurance","Сила и выносливость: продвинутый уровень","進階力量與耐力"],"instructions":["30 секунд інтенсивної роботи, 20 секунд відпочинку. Без стрибків; зупиніться при втраті техніки.","30 seconds intense work, 20 seconds rest. No jumps; stop when form breaks.","30 секунд интенсивной работы, 20 секунд отдыха. Без прыжков; остановитесь при потере техники.","運動30秒、休息20秒。不跳躍，動作變形時停止。"],"softer":["Замінити зворотний випад випадом біля стіни.","Replace reverse lunge with wall-supported lunge.","Замените обратный выпад выпадом у стены.","將後弓步改為靠牆弓步。"],"steps":[{"exerciseId":"squat-calf-raise","workSeconds":30,"restSeconds":20},{"exerciseId":"reverse-lunge","workSeconds":30,"restSeconds":20},{"exerciseId":"plank-shoulder-taps","workSeconds":30,"restSeconds":20},{"exerciseId":"knee-lift-march","workSeconds":30,"restSeconds":20}]},
  {"id":"gentle-overweight-start","focus":"overweight","level":1,"rounds":2,"name":["М’який старт без стрибків","Gentle no-jump start","Мягкий старт без прыжков","無跳躍溫和開始"],"instructions":["20 секунд роботи, 40 секунд відпочинку, повільне дихання. Без стрибків і різких рухів.","20 seconds work, 40 seconds rest, slow breathing. No jumps or abrupt moves.","20 секунд работы, 40 секунд отдыха, медленное дыхание. Без прыжков и резких движений.","運動20秒、休息40秒，緩慢呼吸。不跳躍、不做突然動作。"],"softer":["Усі вправи біля стіни або зі стільцем як опорою.","All exercises by wall or with chair support.","Все упражнения у стены или со стулом как опорой.","所有動作靠牆進行或以椅子為支撐。"],"steps":[{"exerciseId":"wall-pushup","workSeconds":20,"restSeconds":40},{"exerciseId":"squat-hold","workSeconds":20,"restSeconds":40},{"exerciseId":"march","workSeconds":20,"restSeconds":40},{"exerciseId":"calf-raise","workSeconds":20,"restSeconds":40}]},
  {"id":"joint-friendly-strength","focus":"overweight","level":1,"rounds":2,"name":["Сила без навантаження на суглоби","Joint-friendly strength","Сила без нагрузки на суставы","友善關節力量訓練"],"instructions":["20 секунд роботи, 40 секунд відпочинку. Амплітуда в межах комфорту суглобів.","20 seconds work, 40 seconds rest. Range within joint comfort.","20 секунд работы, 40 секунд отдыха. Амплитуда в пределах комфорта суставов.","運動20秒、休息40秒。幅度在關節舒適範圍內。"],"softer":["Сидіння та вставання зі стільця замість випаду.","Sit-to-stand instead of lunge.","Вставание со стула вместо выпада.","以坐椅站立代替弓步。"],"steps":[{"exerciseId":"sit-to-stand","workSeconds":20,"restSeconds":40},{"exerciseId":"wall-sit","workSeconds":20,"restSeconds":40},{"exerciseId":"bridge","workSeconds":20,"restSeconds":40},{"exerciseId":"bandless-row","workSeconds":20,"restSeconds":40}]},
  {"id":"fullbody-a","focus":"fullbody","level":2,"rounds":3,"name":["Усе тіло A","Full body A","Всё тело A","全身訓練 A"],"instructions":["30 секунд роботи, 30 секунд відпочинку по колу: ноги, жим, задня поверхня, корпус.","30 seconds work, 30 seconds rest around the circle: legs, press, posterior, core.","30 секунд работы, 30 секунд отдыха по кругу: ноги, жим, задняя поверхность, корпус.","運動30秒、休息30秒循環：腿部、推舉、後側肌群、核心。"],"softer":["Віджимання з лавки або стіни замість підлоги.","Bench or wall push-ups instead of floor.","Отжимания со скамьи или стены вместо пола.","以長凳或靠牆伏地挺身代替地板動作。"],"steps":[{"exerciseId":"squat","workSeconds":30,"restSeconds":30},{"exerciseId":"push-up","workSeconds":30,"restSeconds":30},{"exerciseId":"bottle-deadlift","workSeconds":30,"restSeconds":30},{"exerciseId":"bird-dog","workSeconds":30,"restSeconds":30}]},
  {"id":"legs-focus","focus":"split","level":2,"rounds":3,"name":["Фокус: ноги","Legs focus","Фокус: ноги","腿部專項"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Зверніть увагу на коліна передньої ноги.","30 seconds work, 30 seconds rest. Watch the front knee.","30 секунд работы, 30 секунд отдыха. Следите за передним коленом.","運動30秒、休息30秒。注意前膝位置。"],"softer":["Статичний випад можна замінити вставанням зі стільця.","Replace static lunge with sit-to-stand.","Статический выпад можно заменить вставанием со стула.","以坐椅站立代替靜態弓步。"],"steps":[{"exerciseId":"squat","workSeconds":30,"restSeconds":30},{"exerciseId":"static-lunge","workSeconds":30,"restSeconds":30},{"exerciseId":"bridge","workSeconds":30,"restSeconds":30},{"exerciseId":"calf-raise","workSeconds":30,"restSeconds":30}]},
  {"id":"upper-body-focus","focus":"split","level":2,"rounds":3,"name":["Фокус: верх тіла","Upper body focus","Фокус: верх тела","上半身專項"],"instructions":["25 секунд роботи, 35 секунд відпочинку. Плечі опущені, лопатки контрольовані.","25 seconds work, 35 seconds rest. Shoulders down, shoulder blades controlled.","25 секунд работы, 35 секунд отдыха. Плечи опущены, лопатки контролируются.","運動25秒、休息35秒。肩膀下沉，肩胛受控。"],"softer":["Віджимання від стіни замість підлоги.","Wall push-ups instead of floor.","Отжимания от стены вместо пола.","以靠牆伏地挺身代替地板動作。"],"steps":[{"exerciseId":"wall-pushup","workSeconds":25,"restSeconds":35},{"exerciseId":"push-up","workSeconds":25,"restSeconds":35},{"exerciseId":"bandless-row","workSeconds":25,"restSeconds":35},{"exerciseId":"bottle-overhead-press","workSeconds":25,"restSeconds":35}]},
  {"id":"core-stability","focus":"split","level":1,"rounds":3,"name":["Стабільність корпусу","Core stability","Стабильность корпуса","核心穩定"],"instructions":["25 секунд повільних рухів, 35 секунд відпочинку. Таз рівний, дихання вільне.","25 seconds slow movement, 35 seconds rest. Pelvis level, free breathing.","25 секунд медленных движений, 35 секунд отдыха. Таз ровный, дыхание свободное.","緩慢運動25秒、休息35秒。骨盆平穩，呼吸放鬆。"],"softer":["Пропустити утримання «човника», залиште планку з колін.","Skip hollow hold, keep knee plank.","Пропустите удержание «лодочки», оставьте планку с колен.","跳過空心維持，改用跪姿平板。"],"steps":[{"exerciseId":"bird-dog","workSeconds":25,"restSeconds":35},{"exerciseId":"dead-bug","workSeconds":25,"restSeconds":35},{"exerciseId":"forearm-plank","workSeconds":25,"restSeconds":35},{"exerciseId":"modified-side-plank","workSeconds":25,"restSeconds":35}]},
  {"id":"glutes-posterior-focus","focus":"split","level":2,"rounds":3,"name":["Фокус: сідниці та задня поверхня","Glutes and posterior focus","Фокус: ягодицы и задняя поверхность","臀部與後側肌群專項"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Працюйте сідницями, а не попереком.","30 seconds work, 30 seconds rest. Use glutes, not lower back.","30 секунд работы, 30 секунд отдыха. Работайте ягодицами, а не поясницей.","運動30秒、休息30秒。以臀部發力，不用下背。"],"softer":["Міст на підлозі замість лавки і менша глибина нахилу.","Floor bridge instead of bench and shallower hinge.","Мост на полу вместо скамьи и меньшая глубина наклона.","以地板臀橋代替長凳動作並減小前彎幅度。"],"steps":[{"exerciseId":"bridge","workSeconds":30,"restSeconds":30},{"exerciseId":"hip-hinge","workSeconds":30,"restSeconds":30},{"exerciseId":"bottle-deadlift","workSeconds":30,"restSeconds":30},{"exerciseId":"hip-abduction","workSeconds":30,"restSeconds":30}]},
  {"id":"strength-endurance","focus":"strength","level":3,"rounds":3,"name":["Сила та витривалість","Strength and endurance","Сила и выносливость","力量與耐力"],"instructions":["30 секунд роботи, 20 секунд відпочинку. Прогресія: слабше коло повторюйте без ваги.","30 seconds work, 20 seconds rest. Progression: repeat weak stations unloaded.","30 секунд работы, 20 секунд отдыха. Прогрессия: слабые станции повторяйте без веса.","運動30秒、休息20秒。進步方式：較弱的動作先以無負重重做。"],"softer":["Пляшки легші або без них.","Lighter bottles or none.","Бутылки легче или без них.","使用較輕水瓶或不用。"],"steps":[{"exerciseId":"goblet-bottle-squat","workSeconds":30,"restSeconds":20},{"exerciseId":"single-arm-bottle-row","workSeconds":30,"restSeconds":20},{"exerciseId":"reverse-lunge","workSeconds":30,"restSeconds":20},{"exerciseId":"overhead-march","workSeconds":30,"restSeconds":20}]},
  {"id":"morning-charge","focus":"morning","level":1,"rounds":2,"name":["Ранкова зарядка","Morning charge","Утренняя зарядка","晨間運動"],"instructions":["20 секунд плавних рухів, 20 секунд відпочинку. Починайте повільно, темп нарощуйте.","20 seconds gentle movement, 20 seconds rest. Start slow, build pace.","20 секунд плавных движений, 20 секунд отдыха. Начинайте медленно, наращивайте темп.","輕柔運動20秒、休息20秒。慢慢開始，逐漸加快。"],"softer":["Виконуйте сидячи або біля стіни.","Perform seated or by wall.","Выполняйте сидя или у стены.","坐姿或靠牆進行。"],"steps":[{"exerciseId":"breath-arm-raise","workSeconds":20,"restSeconds":20},{"exerciseId":"standing-twist","workSeconds":20,"restSeconds":20},{"exerciseId":"squat-reach","workSeconds":20,"restSeconds":20},{"exerciseId":"march","workSeconds":20,"restSeconds":20}]},
  {"id":"recovery-evening","focus":"recovery","level":1,"rounds":2,"name":["Вечірнє відновлення","Evening recovery","Вечернее восстановление","晚間恢復"],"instructions":["30 секунд спокійних рухів, 30 секунд відпочинку. Без зусиль і різких розтягувань.","30 seconds calm movement, 30 seconds rest. No effort or sharp stretching.","30 секунд спокойных движений, 30 секунд отдыха. Без усилий и резких растяжек.","平靜運動30秒、休息30秒。不用力，不做劇烈伸展。"],"softer":["Пропустіть будь-яку вправу з дискомфортом.","Skip any exercise causing discomfort.","Пропустите любое упражнение с дискомфортом.","跳過任何引起不適的動作。"],"steps":[{"exerciseId":"breathing-recovery","workSeconds":30,"restSeconds":30},{"exerciseId":"knees-to-chest","workSeconds":30,"restSeconds":30},{"exerciseId":"childs-pose","workSeconds":30,"restSeconds":30},{"exerciseId":"supine-twist","workSeconds":30,"restSeconds":30}]},
  {"id":"recovery-mobility-flow","focus":"recovery","level":1,"rounds":2,"name":["Потік мобільності та відновлення","Recovery mobility flow","Поток мобильности и восстановления","恢復活動度流程"],"instructions":["25 секунд повільних рухів, 25 секунд відпочинку. Чергуйте сторони за потребою.","25 seconds slow movement, 25 seconds rest. Alternate sides as needed.","25 секунд медленных движений, 25 секунд отдыха. Чередуйте стороны по необходимости.","緩慢運動25秒、休息25秒。依需要交替兩側。"],"softer":["Менша амплітуда і більше відпочинку між вправами.","Smaller range and more rest between exercises.","Меньшая амплитуда и больше отдыха между упражнениями.","縮小幅度，動作之間多休息。"],"steps":[{"exerciseId":"pelvic-tilts","workSeconds":25,"restSeconds":25},{"exerciseId":"lying-glute-stretch","workSeconds":25,"restSeconds":25},{"exerciseId":"side-lying-abduction","workSeconds":25,"restSeconds":25},{"exerciseId":"bird-dog","workSeconds":25,"restSeconds":25}]},
  {"id":"bottles-fullbody","focus":"fullbody","level":2,"rounds":3,"name":["Усе тіло з пляшками води","Water-bottle full body","Всё тело с бутылками воды","水瓶全身訓練"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Пляшки закриті, вага комфортна, коліно м’які.","30 seconds work, 30 seconds rest. Bottles capped, comfortable load, soft knees.","30 секунд работы, 30 секунд отдыха. Бутылки закрыты, вес комфортный, колени мягкие.","運動30秒、休息30秒。水瓶蓋緊閉，重量舒適，膝蓋微彎。"],"softer":["Легші пляшки, у випаді без ваги.","Lighter bottles, lunge unloaded.","Более лёгкие бутылки, выпад без веса.","使用較輕水瓶，弓步不負重。"],"steps":[{"exerciseId":"goblet-bottle-squat","workSeconds":30,"restSeconds":30},{"exerciseId":"bottle-overhead-press","workSeconds":30,"restSeconds":30},{"exerciseId":"bottle-deadlift","workSeconds":30,"restSeconds":30},{"exerciseId":"bottle-curl","workSeconds":30,"restSeconds":30}]},
  {"id":"bench-circuit","focus":"fullbody","level":2,"rounds":3,"name":["Комплекс із лавкою","Bench circuit","Комплекс со скамьёй","長凳訓練"],"instructions":["30 секунд роботи, 30 секунд відпочинку. Лавка стійка і не ковзає.","30 seconds work, 30 seconds rest. Bench stable and non-slipping.","30 секунд работы, 30 секунд отдыха. Скамья устойчива и не скользит.","運動30秒、休息30秒。長凳穩固且不打滑。"],"softer":["Заступання замінити вставанням зі стільця.","Replace step-up with sit-to-stand.","Заменените подъём на скамью вставанием со стула.","以坐椅站立代替登凳。"],"steps":[{"exerciseId":"sit-to-stand","workSeconds":30,"restSeconds":30},{"exerciseId":"elevated-pushup","workSeconds":30,"restSeconds":30},{"exerciseId":"bench-step-up","workSeconds":30,"restSeconds":30},{"exerciseId":"bench-calf-raise","workSeconds":30,"restSeconds":30}]},
  {"id":"wall-circuit","focus":"limited","level":1,"rounds":3,"name":["Комплекс біля стіни","Wall circuit","Комплекс у стены","靠牆訓練"],"instructions":["25 секунд роботи, 35 секунд відпочинку. Стіна чиста, місце вільне.","25 seconds work, 35 seconds rest. Wall clear, area free.","25 секунд работы, 35 секунд отдыха. Стена чистая, место свободно.","運動25秒、休息35秒。牆面乾淨，空間空出。"],"softer":["Усі вправи з долонею на стіні для рівноваги.","All exercises with palm on wall for balance.","Все упражнения с ладонью на стене для равновесия.","所有動作以手掌扶牆保持平衡。"],"steps":[{"exerciseId":"wall-pushup","workSeconds":25,"restSeconds":35},{"exerciseId":"wall-sit","workSeconds":25,"restSeconds":35},{"exerciseId":"wall-slides","workSeconds":25,"restSeconds":35},{"exerciseId":"wall-calf-stretch","workSeconds":25,"restSeconds":35}]}
/* zero-catalog:circuits:end */ ];




// ../../iron-force/server/catalog.ts
function catalog(url, method) {
  if (!url.pathname.startsWith("/api/v1/catalog/")) return;
  if (method !== "GET") return fail("missing", 404);
  const value = url.searchParams.get("locale") ?? "uk";
  if (!locales.includes(value)) return fail("invalid", 400);
  const locale = value;
  const t = translator(locale);
  if (url.pathname === "/api/v1/catalog/exercises") {
    const group = url.searchParams.get("group");
    const equipment2 = url.searchParams.get("equipment");
    const category = url.searchParams.get("category");
    const categories = ["bodyweight", "bottles", "bench", "wall", "limited", "warmup", "mobility", "cardio", "strength", "recovery"];
    if (group && !groups.includes(group) || equipment2 && !["bodyweight", "dumbbells"].includes(equipment2) || category && !categories.includes(category)) return fail("invalid", 400);
    return json({ locale, exercises: exercises.filter((item) => (!group || item.group === group) && (!equipment2 || item.equipment === equipment2) && (!category || (item.category ?? "bodyweight") === category)).map((item) => ({
      id: item.id,
      group: item.group,
      equipment: item.equipment,
      category: item.category ?? "bodyweight",
      muscles: item.muscles ?? [item.group],
      difficulty: item.difficulty ?? 2,
      inventory: item.inventory ?? "none",
      dose: item.dose ?? { kind: "reps", min: 8, max: 15 },
      name: local(item.name, locale),
      cue: local(item.cue, locale),
      technique: local(item.cue, locale),
      mistakes: item.mistakes ? local(item.mistakes, locale) : "",
      precautions: item.precautions ? local(item.precautions, locale) : "",
      variant: item.variant ? local(item.variant, locale) : ""
    })) });
  }

  if (url.pathname === "/api/v1/catalog/zero-equipment") return json({ locale, circuits: zeroCircuits.map((circuit) => ({
    id: circuit.id,
    focus: circuit.focus ?? "fullbody",
    level: circuit.level ?? 2,
    rounds: circuit.rounds ?? 2,
    name: Array.isArray(circuit.name) ? local(circuit.name, locale) : t(circuit.name),
    instructions: Array.isArray(circuit.instructions) ? local(circuit.instructions, locale) : t(circuit.instructions),
    softer: circuit.softer && Array.isArray(circuit.softer) ? local(circuit.softer, locale) : "",
    steps: circuit.steps
  })) });
  return fail("missing", 404);
}
__name(catalog, "catalog");

// ../../iron-force/server/model.ts
var cloudModel = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
var languages = { uk: "\u0423\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0430", en: "English", ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439", "zh-Hant": "\u7E41\u9AD4\u4E2D\u6587" };
async function modelResult(input, { localKey, gateway, cloud, locale }) {
  if (!localKey && !gateway && !cloud) return null;
  const task = input.mode === "independent" ? 'Return JSON {"first":"id","volume":"lighter"} or {"first":"id","volume":"standard"}. Choose first only from allowed; use lighter for beginners or recentSessions >= 4. Never suggest new exercises or medical advice.' : 'Select the main metric to highlight in a factual coach report. Return only JSON {"focus":"metric"}. The value must be from allowedFocus. Do not make recommendations.';
  const properties = input.mode === "independent" ? { first: { enum: input.allowed }, volume: { enum: ["lighter", "standard"] } } : { focus: { enum: input.allowedFocus } };
  const schema = { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
  const format = gateway ? { type: "json_object" } : { type: "json_schema", json_schema: { name: "iron_guidance", strict: true, schema } };
  const messages = [
    { role: "system", content: task + " UI language: " + languages[locale] + ". Keep JSON enum values unchanged." },
    { role: "user", content: JSON.stringify(input) }
  ];
  const generation = { messages, temperature: 0, max_tokens: 48, response_format: format };
  try {
    let candidate;
    if (cloud) {
      const result = await cloud.run(cloudModel, { ...generation, response_format: { type: "json_schema", json_schema: schema } });
      const output = result;
      const value2 = output?.response ?? output?.choices?.[0]?.message?.content ?? result;
      candidate = value2 && typeof value2 === "object" ? JSON.stringify(value2) : value2;
    } else {
      const request = new Request(gateway ? "https://iron-model.internal/v1/chat/completions" : "http://127.0.0.1:3005/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...!gateway && localKey ? { Authorization: "Bearer " + localKey } : {} },
        signal: AbortSignal.timeout(12e3),
        body: JSON.stringify({ model: "iron-local", ...generation })
      });
      const response = gateway ? await gateway.fetch(request) : await fetch(request);
      if (!response.ok) return null;
      const { choices } = await response.json();
      candidate = choices?.[0]?.message?.content;
    }
    if (typeof candidate !== "string" || candidate.length > 384) return null;
    const value = JSON.parse(candidate);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    if (input.mode === "independent") {
      const first = input.allowed.find((id) => id === value.first);
      if (!first || !["lighter", "standard"].includes(value.volume ?? "")) return null;
      return { first, volume: value.volume === "lighter" ? "lighter" : "standard" };
    }
    return input.allowedFocus.find((focus) => focus === value.focus) ?? null;
  } catch (error) {
    if (cloud) {
      const providerCode = error instanceof Error ? error.message.match(/\b[1-9]\d{3,5}\b/)?.[0] : void 0;
      console.warn("IRON AI binding error", error instanceof Error ? error.name : "unknown", providerCode ?? "no-code");
    }
    return null;
  }
}
__name(modelResult, "modelResult");

// ../../iron-force/server/iron-ai.ts (IRON AI 1.0.0: sport engine + safety engine + Workers AI chat)
var aiChatModels = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/qwen/qwen3.8-27b"];
var aiGoals = ["strength", "endurance", "fitness", "fatloss", "return", "mobility", "conditioning"];
var aiLevels = ["beginner", "intermediate", "advanced"];
var aiInventories = ["none", "bottles", "bench", "wall"];
var aiExerciseById = new Map(exercises.map((item) => [item.id, item]));
var aiPainWords = ["біль", "болить", "болит", "гострий біль", "травм", "injury", "injured", "acute pain", "sharp pain", "hurt", "疼痛", "受伤", "膝盖痛", "脚踝"];
var aiCrisisWords = ["самогуб", "suicide", "kill myself", "end my life", "自杀", "輕生"];
var aiExtremeWords = ["голодування", "без їжі", "starv", "extreme diet", "екстремальн", "絶食", "饿死", "never eat again"];
var aiBannedOutput = ["тренуйтеся через біль", "train through the pain", "through acute pain", "через гострий біль", "mg/kg", "дозування", "dosage in mg", "extreme fasting"];
function aiReserve(db, bucket, limit, expiry) {
  const now = Date.now();
  return db.prepare("INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END WHERE expires_at<=? OR attempts<? RETURNING attempts").bind(bucket, expiry, now, now, now, limit).first().then((row) => !!row);
}
function aiUsed(db, bucket) {
  return db.prepare("SELECT attempts,expires_at FROM auth_budget WHERE bucket=?").bind(bucket).first().then((row) => row && row.expires_at > Date.now() ? row.attempts : 0);
}
function aiAgeYears(settings) {
  if (!settings?.birthYear) return null;
  const age = new Date().getUTCFullYear() - settings.birthYear;
  return age >= 0 && age <= 130 ? age : null;
}
function aiSettingsView(row, athleteProfile) {
  if (row) return { goal: row.goal, level: row.level, inventory: JSON.parse(row.inventory), limitations: row.limitations, daysPerWeek: row.days_per_week, minutes: row.minutes, birthYear: row.birth_year, shareProgress: row.share_progress === 1, configured: true };
  return {
    goal: athleteProfile?.goal === "mobility" ? "mobility" : athleteProfile?.goal === "conditioning" ? "conditioning" : "strength",
    level: athleteProfile?.level === "intermediate" ? "intermediate" : "beginner",
    inventory: athleteProfile?.equipment === "dumbbells" ? ["none", "bottles"] : ["none"],
    limitations: "", daysPerWeek: 3, minutes: 30, birthYear: null, shareProgress: false, configured: false
  };
}
function aiAllowedExercises(settings) {
  const maxDifficulty = settings.level === "advanced" ? 3 : settings.level === "intermediate" ? 2 : 1;
  const inventory = new Set(settings.inventory.includes("none") ? ["none"] : settings.inventory);
  if (!inventory.size) inventory.add("none");
  return exercises.filter((item) => item.difficulty <= maxDifficulty && inventory.has(item.inventory));
}
function aiPick(pool, count, start) {
  if (!pool.length) return [];
  const out = [];
  for (let i = 0; i < count; i++) out.push(pool[(start + i) % pool.length].id);
  return out;
}
function aiBuildSession(settings, weekIndex, cursor) {
  const pool = aiAllowedExercises(settings);
  const byCategory = (cats) => pool.filter((item) => cats.includes(item.category));
  const warmup = aiPick(byCategory(["warmup"]), 2, cursor);
  const cooldown = aiPick([...byCategory(["mobility"]), ...byCategory(["recovery"])], 2, cursor + 3);
  const goalCats = {
    strength: ["strength", "bodyweight"], endurance: ["cardio", "bodyweight"], fitness: ["bodyweight", "strength", "cardio"],
    fatloss: ["cardio", "bodyweight"], return: ["limited", "mobility", "bodyweight"], mobility: ["mobility", "limited"], conditioning: ["cardio", "bodyweight", "mobility"]
  }[settings.goal] ?? ["bodyweight"];
  let mainPool = byCategory(goalCats);
  if (mainPool.length < 3) mainPool = pool.filter((item) => item.category !== "warmup");
  const maxSets = settings.level === "advanced" ? 5 : settings.level === "intermediate" ? 4 : 3;
  const baseSets = settings.level === "advanced" ? 4 : settings.level === "intermediate" ? 3 : 2;
  const sets = Math.min(maxSets, baseSets + (weekIndex > 0 ? 1 : 0));
  const mainCount = settings.minutes <= 20 ? 4 : settings.minutes <= 40 ? 5 : 6;
  const mainIds = aiPick(mainPool, mainCount, cursor * 2);
  const items = mainIds.map((id) => {
    const exercise = aiExerciseById.get(id);
    const dose = exercise?.dose ?? { kind: "reps", min: 8, max: 12 };
    let reps, rest;
    if (settings.goal === "strength") { reps = dose.kind === "reps" ? Math.min(dose.max, 30) : 12; rest = 90; }
    else if (settings.goal === "endurance" || settings.goal === "conditioning" || settings.goal === "fatloss") { reps = dose.kind === "reps" ? Math.min(dose.max, 30) : Math.min(dose.max, 45); rest = 40; }
    else { reps = dose.kind === "reps" ? dose.min : Math.min(dose.max, 30); rest = 30; }
    return { exercise: id, sets: settings.goal === "mobility" || settings.goal === "return" ? Math.min(sets, 2) : sets, reps, rest, unit: dose.kind === "time" ? "seconds" : "reps" };
  });
  const estimate = Math.round(items.reduce((sum, item) => sum + item.sets * (item.unit === "seconds" ? item.reps : 35 + item.rest), 0) / 60) + 6;
  return { warmup, items, cooldown, minutes: Math.max(10, Math.min(estimate, 180)) };
}
function aiBuildProgram(settings, totalDays) {
  const weekCount = totalDays === 7 ? 1 : totalDays === 30 ? 4 : totalDays === 60 ? 8 : 12;
  const offsets = Array.from({ length: settings.daysPerWeek }, (_, i) => Math.floor(i * 7 / settings.daysPerWeek));
  const weeks = [];
  let cursor = 0;
  for (let week = 0; week < weekCount; week++) {
    const sessions = offsets.map((weekday) => {
      const session = aiBuildSession(settings, week, cursor);
      cursor += 1;
      return { weekday, ...session };
    });
    weeks.push({ week: week + 1, sessions });
  }
  return { goal: settings.goal, level: settings.level, inventory: settings.inventory, daysPerWeek: settings.daysPerWeek, sessionMinutes: settings.minutes, totalDays, weeks, adjustments: [] };
}
function aiFlattenSessions(program) {
  return (program.weeks ?? []).flatMap((week) => (week.sessions ?? []).map((session) => ({ week: week.week, ...session })));
}
function aiSafetyReply(kind, locale) {
  const replies = {
    pain: ["Зупиніть тренування, якщо відчуваєте гострий або різкий біль, і не тренуйтеся через біль. Я не можу встановити діагноз. Якщо біль сильний, тривалий або є набряк/оніміння — зверніться до лікаря. Коли стане легше, можу скласти заняття на відновлення та мобільність.", "Stop training if you feel acute or sharp pain, and do not train through pain. I cannot diagnose. If the pain is severe, persistent, or there is swelling/numbness, see a doctor. When it eases, I can build a recovery and mobility session.", "Остановите тренировку при острой или резкой боли и не тренируйтесь через боль. Я не могу поставить диагноз. При сильной или длительной боли, отёке или онемении обратитесь к врачу. Когда станет легче, я составлю занятие на восстановление и мобильность.", "若感到劇烈或尖銳疼痛，請停止訓練，不要忍痛進行。我無法診斷。若疼痛嚴重、持續，或有腫脹/麻木，請就醫。狀況緩解後，我可以為您安排恢復與活動度訓練。"],
    crisis: ["Ваша безпека найважливіша. Якщо вам зараз загрожує небезпека, зателефонуйте до місцевої екстреної служби або довіреній людині просто зараз. Я спортивний асистент і не можу надати кризову допомогу, але я поруч із вами у цьому застосунку.", "Your safety matters most. If you are in immediate danger, call your local emergency service or a trusted person right now. I am a sports assistant and cannot provide crisis help, but I am here with you in this app.", "Ваша безопасность важнее всего. Если вам угрожает опасность, позвоните в местную экстренную службу или доверенному человеку прямо сейчас. Я спортивный ассистент и не могу оказать кризисную помощь, но я рядом с вами в этом приложении.", "您的安全最重要。若您處於立即危險中，請現在就撥打當地緊急電話或聯絡信任的人。我是運動助手，無法提供危機協助，但我會在應用程式中陪伴您。"],
    extreme: ["Я не рекомендую екстремальні дієти чи голодування: вони шкодять здоров’ю та результатам. Для поступового зниження ваги дорослим безпечніше поєднувати регулярні тренування, повноцінне харчування та сон, а перед зміною режиму варто проконсультуватися з лікарем.", "I do not recommend extreme diets or fasting: they harm health and performance. For gradual weight loss, adults are safer combining regular training, adequate nutrition and sleep, and should consult a doctor before changing their regime.", "Я не рекомендую экстремальные диеты и голодание: они вредят здоровью и результатам. Для постепенного снижения веса взрослым безопаснее сочетать регулярные тренировки, полноценное питание и сон, а перед сменой режима стоит проконсультироваться с врачом.", "我不建議極端節食或斷食：它們會損害健康與表現。成人若想逐步減重，較安全的做法是結合規律訓練、充足營養與睡眠，並在改變飲食前先諮詢醫師。"]
  };
  return local(replies[kind], locale);
}
function aiHasPain(lower) {
  const cleaned = lower.replace(/збільш\w*/g, " ").replace(/більше/g, " ").replace(/больше/g, " ");
  if (/(injury|injured|hurt|acute pain|sharp pain|疼痛|受伤|膝盖痛|脚踝)/.test(cleaned)) return true;
  const words = cleaned.split(/[^a-zа-яіїєґ0-9]+/).filter(Boolean);
  return words.some((word) => word === "біль" || word.startsWith("бол") || word.startsWith("травм"));
}
function aiSanitizeOutput(value) {
  if (typeof value !== "string") return null;
  const clean = value.replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 2400);
  if (clean.length < 2) return null;
  const lower = clean.toLowerCase();
  if (aiBannedOutput.some((phrase) => lower.includes(phrase))) return null;
  return clean;
}
function aiRulesReply(intent, data, locale) {
  const t = (arr) => local(arr, locale);
  if (intent === "today") {
    const labels = {
      uk: { head: "Сьогоднішнє тренування", warm: "Розминка", main: "Основна частина", cool: "Завершальна частина", rest: "відпочинок", min: "хв", sec: "с", reps: "повт.", stop: "Якщо відчуєте гострий біль — зупиніться." },
      en: { head: "Today's workout", warm: "Warm-up", main: "Main part", cool: "Cool-down", rest: "rest", min: "min", sec: "s", reps: "reps", stop: "If you feel sharp pain, stop." },
      ru: { head: "Тренировка на сегодня", warm: "Разминка", main: "Основная часть", cool: "Завершающая часть", rest: "отдых", min: "мин", sec: "с", reps: "повт.", stop: "При острой боли остановитесь." },
      "zh-Hant": { head: "今日訓練", warm: "熱身", main: "主要部分", cool: "收尾", rest: "休息", min: "分鐘", sec: "秒", reps: "次", stop: "若感到劇烈疼痛，請停止。" }
    }[locale] ?? { head: "Сьогоднішнє тренування", warm: "Розминка", main: "Основна частина", cool: "Завершальна частина", rest: "відпочинок", min: "хв", sec: "с", reps: "повт.", stop: "Якщо відчуєте гострий біль — зупиніться." };
    const nameOf = (id) => local(aiExerciseById.get(id)?.name ?? [id], locale);
    const lines = [`${labels.head} (~${data.today?.minutes ?? 30} ${labels.min}):`];
    if (data.today?.warmup?.length) lines.push(`${labels.warm}: ${data.today.warmup.map(nameOf).join(", ")}`);
    lines.push(labels.main + ":");
    (data.today?.items ?? []).forEach((item, index) => {
      lines.push(`${index + 1}. ${nameOf(item.exercise)} — ${item.sets}×${item.reps} ${item.unit === "seconds" ? labels.sec : labels.reps}, ${labels.rest} ${item.rest} ${labels.sec}`);
    });
    if (data.today?.cooldown?.length) lines.push(`${labels.cool}: ${data.today.cooldown.map(nameOf).join(", ")}`);
    lines.push(labels.stop);
    return lines.join("\n");
  }
  if (intent === "progress") {
    return t([`Ваша динаміка: за 7 днів ${data.progress.sessions7} тренувань, за 30 днів — ${data.progress.sessions30}, усього хвилин за 30 днів: ${data.progress.minutes30}. ${data.progress.recentSessions >= data.settings.daysPerWeek ? "Регулярність тижня виконана." : "Цього тижня ще є місце для наступного заняття за планом."} Навантаження збільшуйте поступово, лише коли попередні тренування даються впевнено.`, `Your trend: ${data.progress.sessions7} sessions in 7 days, ${data.progress.sessions30} in 30 days, ${data.progress.minutes30} minutes in 30 days. ${data.progress.recentSessions >= data.settings.daysPerWeek ? "This week’s regularity target is met." : "There is still room for the next planned session this week."} Increase load gradually, only when previous sessions feel confident.`, `Ваша динамика: за 7 дней ${data.progress.sessions7} тренировок, за 30 дней — ${data.progress.sessions30}, всего минут за 30 дней: ${data.progress.minutes30}. ${data.progress.recentSessions >= data.settings.daysPerWeek ? "Регулярность недели выполнена." : "На этой неделе ещё есть место для следующего занятия по плану."} Увеличивайте нагрузку постепенно, когда предыдущие тренировки даются уверенно.`, `您的進展：7 天內 ${data.progress.sessions7} 次訓練，30 天內 ${data.progress.sessions30} 次，共 ${data.progress.minutes30} 分鐘。${data.progress.recentSessions >= data.settings.daysPerWeek ? "本週的規律目標已達成。" : "本週仍可依計畫再安排一次訓練。"} 當先前訓練能穩定完成時，再逐步增加負荷。`]);
  }
  if (intent === "recovery") {
    const level = data.recovery.recommendation;
    const advice = {
      rest: ["Сьогодні краще відпочити або зробити дуже легку прогулянку й мобільність. Навантаження цього тижня високе, а самопочуття низьке — відновлення зараз важливіше за рекорд.", "Rest today or take a very light walk and mobility work. This week’s load is high and you feel low — recovery matters more than records now.", "Сегодня лучше отдохнуть или сделать лёгкую прогулку и мобильность. Нагрузка недели высокая, а самочувствие низкое — восстановление сейчас важнее рекордов.", "今天最好休息，或輕鬆散步與活動度訓練。本週負荷較高而您感覺不佳——此時恢復比紀錄更重要。"],
      light: ["Сьогодні — легше заняття: розминка, мобільність і вправи з меншою кількістю підходів. Повноцінне навантаження повернемо, коли самопочуття покращиться.", "Go lighter today: warm-up, mobility and fewer sets. We will restore full load when you feel better.", "Сегодня — более лёгкое занятие: разминка, мобильность и меньше подходов. Полную нагрузку вернём, когда самочувствие улучшится.", "今天安排較輕的訓練：熱身、活動度與較少組數。感覺變好後再恢復完整負荷。"],
      full: ["Самопочуття та навантаження дозволяють тренуватися за планом. Зберігайте техніку, пийте воду і залишайте запас на останніх повтореннях.", "Your condition and load allow training as planned. Keep your technique, hydrate, and leave a couple of repetitions in reserve.", "Самочувствие и нагрузка позволяют тренироваться по плану. Сохраняйте технику, пейте воду и оставляйте запас на последних повторениях.", "您的狀態與負荷允許依照計畫訓練。保持技巧、補充水分，最後幾下留些餘力。"]
    };
    return t(advice[level] ?? advice.full);
  }
  if (intent === "equipment") {
    const names = exercises.filter((item) => item.inventory === "none").slice(0, 5).map((item) => local(item.name, locale));
    return t([`Без обладнання можливе повноцінне тренування. Базовий набір: ${names.join(", ")}. У розділі ZERO EQUIPMENT є готові комплекси лише з власною вагою і пляшками води.`, `A full workout is possible with no equipment. A basic set: ${names.join(", ")}. ZERO EQUIPMENT has ready circuits using only bodyweight and water bottles.`, `Без оборудования возможна полноценная тренировка. Базовый набор: ${names.join(", ")}. В разделе ZERO EQUIPMENT есть готовые комплексы только с собственным весом и бутылками воды.`, `沒有器材也能完整訓練。基本組合：${names.join(", ")}。ZERO EQUIPMENT 有僅用自體重量與水瓶的現成訓練組合。`]);
  }
  if (intent === "increase") {
    const ok = data.recovery.recommendation === "full" && data.progress.sessions7 <= data.settings.daysPerWeek + 1;
    return t(ok ? [`Так, можна обережно збільшити: наступного тижня додайте 1 підхід до основної вправи або невелику кількість повторень — не все одразу. Якщо техніка погіршується або з’явиться біль, поверніться до попереднього обсягу.`, `Yes, a careful increase is reasonable: next week add 1 set to a main exercise or a few repetitions — not everything at once. If technique breaks down or pain appears, return to the previous volume.`, `Да, можно осторожно увеличить: на следующей неделе добавьте 1 подход к основному упражнению или немного повторений — не всё сразу. Если техника ухудшается или появляется боль, вернитесь к прежнему объёму.`, `可以小心增加：下週為主要動作多加 1 組或少量次數——不要一次全加。若技巧變差或出現疼痛，請回到先前強度。`] : [`Зараз не збільшуйте: спочатку стабілізуйте самопочуття та регулярність цього тижня. Коли тренування стануть впевненими, додамо лише один невеликий крок на наступному тижні.`, `Do not increase right now: first stabilize how you feel and this week’s regularity. When sessions feel confident, we will add just one small step next week.`, `Сейчас не увеличивайте: сначала стабилизируйте самочувствие и регулярность недели. Когда тренировки станут уверенными, добавим один небольшой шаг на следующей неделе.`, `目前先不要增加：先穩定狀態與本週規律。等訓練變得穩定後，下週再只小步增加。`]);
  }
  if (intent === "coachprogram") {
    return t([`Я бачу активну програму вашого тренера й не змінюю її самовільно. Покажу виконання, пропуски та динаміку і передам звіт із вашої згоди. Скажіть, який період проаналізувати.`, `I see your coach’s active program and will not change it on my own. I can show completion, misses and trends, and share a report with your consent. Tell me which period to analyze.`, `Я вижу активную программу тренера и не меняю её самостоятельно. Покажу выполнение, пропуски и динамику и передам отчёт с вашего согласия. Скажите, какой период проанализировать.`, `我看到您教練的現行計畫，不會擅自更改。我可以顯示完成情況、缺課與趨勢，並在您同意下分享報告。請告訴我要分析哪段期間。`]);
  }
  const modeText = data.mode === "coach"
    ? t(["Режим COACH ASSISTANT: аналізуватиму виконання програми тренера та готуватиму звіти — саму програму не змінюю.", "COACH ASSISTANT mode: I analyze your coach program completion and prepare reports — I do not change the program itself.", "Режим COACH ASSISTANT: буду анализировать выполнение программы тренера и готовить отчёты — саму программу не меняю.", "COACH ASSISTANT 模式：我會分析教練計畫的執行情況並準備報告——不會更動計畫本身。"])
    : t(["Режим AUTONOMOUS COACH: самостійно будую програми під вашу мету та інвентар і адаптую їх за результатами.", "AUTONOMOUS COACH mode: I build programs for your goal and equipment and adapt them from your results.", "Режим AUTONOMOUS COACH: самостоятельно строю программы под вашу цель и инвентарь и адаптирую их по результатам.", "AUTONOMOUS COACH 模式：我會依您的目標與器材自行設計並調整計畫。"]);
  return modeText + " " + t([`За 30 днів у вас ${data.progress.sessions30} тренувань. Можу скласти тренування на сьогодні, проаналізувати прогрес або підібрати вправи під ваш інвентар — запитайте звичайним реченням.`, `You have ${data.progress.sessions30} sessions in 30 days. I can build today’s workout, analyze your progress, or pick exercises for your equipment — just ask in your own words.`, `За 30 дней у вас ${data.progress.sessions30} тренировок. Могу составить тренировку на сегодня, проанализировать прогресс или подобрать упражнения под ваш инвентарь — спросите обычным предложением.`, `您 30 天內有 ${data.progress.sessions30} 次訓練。我可以安排今日訓練、分析進展或依器材挑選動作——請直接用您的話詢問。`]);
}
function aiIntent(message) {
  const value = message.toLowerCase();
  if (/(тренування на сьогодні|тренування сьогодні|тренировк.*сегодня|workout for today|workout today|today's workout|(今日|今天).*?(訓練|训练))/.test(value)) return "today";
  if (/(прогрес|прогресс|аналіз|анализ|progress|analyze|進展|分析)/.test(value)) return "progress";
  if (/(важко|втом|устал|тяжело|tired|recovery|восстанов|віднов|恢復|累)/.test(value)) return "recovery";
  if (/(без обладнання|без инвентаря|no equipment|without equipment|沒有器材|免器材|没有器械)/.test(value)) return "equipment";
  if (/(збільш|увелич|increase|增加負荷|加量)/.test(value)) return "increase";
  return "general";
}
async function ironAi({ db, account, path, method, read, cloudAI, cloudAIDailyLimit, aiModels }) {
  if (!path.startsWith("/api/v1/ai/")) return;
  if (!account) return fail("unauthorized", 401);
  const user = account.id;
  const role = account.role;
  const globalLimit = /^(?:[1-9]|[1-9][0-9]|100)$/.test(cloudAIDailyLimit ?? "") ? Number(cloudAIDailyLimit) : 100;
  const userLimit = 30;
  const utcReset = (Math.floor(Date.now() / 864e5) + 1) * 864e5;
  const chatModels = typeof aiModels === "string" && aiModels.split(",").map((item) => item.trim()).filter(Boolean).length ? aiModels.split(",").map((item) => item.trim()).filter(Boolean) : aiChatModels;
  async function aiStatus() {
    if (!cloudAI) return { available: false, provider: "workers-ai", model: chatModels[0], dailyLimitUser: userLimit, usedTodayUser: 0, note: "no_binding" };
    const [usedUser, usedGlobal] = await Promise.all([aiUsed(db, "ai:user:" + user), aiUsed(db, "ai:global")]);
    const available = usedUser < userLimit && usedGlobal < globalLimit;
    return { available, provider: "workers-ai", model: chatModels[0], dailyLimitUser: userLimit, usedTodayUser: usedUser, dailyLimitGlobal: globalLimit, usedTodayGlobal: usedGlobal, note: available ? "ok" : usedUser >= userLimit ? "user_limit" : "global_limit" };
  }
  async function activeAssignment() {
    return db.prepare(`SELECT a.id,a.title,a.items FROM plan_assignments a JOIN rooms r ON r.id=a.room_id AND r.owner_id=a.coach_id JOIN room_members m ON m.room_id=a.room_id AND m.user_id=a.athlete_id WHERE a.athlete_id=? ORDER BY a.created_at DESC,a.id LIMIT 1`).bind(user).first();
  }
  async function settings() {
    const [row, athlete] = await db.batch([
      db.prepare("SELECT * FROM ai_profiles WHERE user_id=?").bind(user),
      db.prepare("SELECT goal,level,equipment FROM athlete_profiles WHERE user_id=?").bind(user)
    ]);
    const view = aiSettingsView(row.results[0] ?? null, athlete.results[0] ?? null);
    return { view, athleteProfile: athlete.results[0] ?? null, row: row.results[0] ?? null };
  }
  async function progressData() {
    const [days, sets30, habits7] = await db.batch([
      db.prepare("SELECT completed_on day,SUM(minutes) minutes,COUNT(*) sessions FROM workouts WHERE user_id=? AND completed_on BETWEEN ? AND ? GROUP BY completed_on ORDER BY completed_on DESC").bind(user, dateOffset(-89), dateOffset(0)),
      db.prepare("SELECT w.title,SUM(w.minutes) minutes,COUNT(*) sessions,COALESCE(SUM(CASE WHEN w.completed_on BETWEEN ? AND ? THEN 1 ELSE 0 END),0) sessions7,COALESCE(SUM(CASE WHEN w.completed_on BETWEEN ? AND ? THEN 1 ELSE 0 END),0) sessions30 FROM workouts w WHERE w.user_id=? GROUP BY w.id").bind(dateOffset(-6), dateOffset(0), dateOffset(-29), dateOffset(0), user),
      db.prepare("SELECT COUNT(*) done FROM habit_days h JOIN habits hb ON hb.id=h.habit_id WHERE hb.user_id=? AND h.day BETWEEN ? AND ?").bind(user, dateOffset(-6), dateOffset(0))
    ]);
    const dayRows = days.results ?? [];
    const recent = dayRows.filter((row) => row.day >= dateOffset(-29)).reduce((sum, row) => sum + (row.sessions ?? 0), 0);
    const minutes30 = dayRows.filter((row) => row.day >= dateOffset(-29)).reduce((sum, row) => sum + (row.minutes ?? 0), 0);
    const sessions7 = dayRows.filter((row) => row.day >= dateOffset(-6)).reduce((sum, row) => sum + (row.sessions ?? 0), 0);
    let streak = 0;
    const daySet = new Set(dayRows.map((row) => row.day));
    let cursorDate = daySet.has(dateOffset(0)) ? 0 : 1;
    while (daySet.has(dateOffset(-cursorDate))) { streak++; cursorDate++; }
    const prs = await db.prepare("SELECT s.exercise_id exercise,SUM(s.reps) reps,MAX(s.reps) maxReps FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? GROUP BY s.exercise_id ORDER BY MAX(s.reps) DESC LIMIT 5").bind(user).all();
    return { days: dayRows, sessions7, sessions30: recent, minutes30, streak, recentSessions: sessions7, habitsDone7: habits7.results[0]?.done ?? 0, personalRecords: (prs.results ?? []).map((row) => ({ exercise: row.exercise, maxReps: row.maxReps, totalReps: row.reps })) };
  }
  async function recoveryData() {
    const progress = await progressData();
    const checkin = await db.prepare("SELECT * FROM ai_checkins WHERE user_id=? ORDER BY day DESC,created_at DESC LIMIT 1").bind(user).first();
    const loadHigh = progress.sessions7 >= 5 || progress.minutes30 >= 300;
    const feelLow = (checkin?.wellbeing ?? 3) <= 2 || (checkin?.soreness ?? 0) >= 2;
    const recommendation = feelLow && loadHigh ? "rest" : feelLow || loadHigh ? "light" : "full";
    return { recommendation, sessions7: progress.sessions7, minutes30: progress.minutes30, wellbeing: checkin?.wellbeing ?? null, soreness: checkin?.soreness ?? 0, sleepMinutes: checkin?.sleep_minutes ?? null, habitsDone7: progress.habitsDone7 };
  }
  async function activeProgramRow() {
    return db.prepare("SELECT * FROM ai_programs WHERE user_id=? AND status='active' ORDER BY created_at DESC LIMIT 1").bind(user).first();
  }
  async function todaySession(currentSettings) {
    const assignment = role === "athlete" ? await activeAssignment() : null;
    if (assignment) {
      const done = await db.prepare("SELECT COUNT(*) count FROM workouts WHERE user_id=? AND source_id=?").bind(user, assignment.id).first();
      return { source: "coach", assignment: { id: assignment.id, title: assignment.title, plannedItems: JSON.parse(assignment.items).length, doneSessions: done?.count ?? 0 } };
    }
    const row = await activeProgramRow();
    if (row) {
      const program = JSON.parse(row.plan_json);
      const done = await db.prepare("SELECT COUNT(*) count FROM workouts WHERE user_id=? AND source_id=?").bind(user, row.id).first();
      const sessions = aiFlattenSessions(program);
      const next = sessions[(done?.count ?? 0) % Math.max(1, sessions.length)];
      return { source: "program", programId: row.id, title: row.title, ...next };
    }
    const session = aiBuildSession(currentSettings.view, 0, 0);
    return { source: "generated", ...session };
  }
  if (path === "/api/v1/ai/status" && method === "GET") {
    return json({ status: await aiStatus(), mode: role === "athlete" ? (await activeAssignment() ? "coach" : "autonomous") : "coach" });
  }
  if (role !== "athlete") {
    if (path === "/api/v1/ai/overview" && method === "GET") return json({ mode: "coach", role, status: await aiStatus() });
    return fail("role", 403);
  }
  if (path === "/api/v1/ai/overview" && method === "GET") {
    const current = await settings();
    const assignment = await activeAssignment();
    const programRow = await activeProgramRow();
    const program = programRow ? JSON.parse(programRow.plan_json) : null;
    return json({
      mode: assignment ? "coach" : "autonomous",
      settings: current.view,
      athleteProfile: current.athleteProfile,
      age: (await accountAge(db, user)).age,
      coachProgram: assignment ? { id: assignment.id, title: assignment.title, items: JSON.parse(assignment.items) } : null,
      program: programRow ? { id: programRow.id, title: programRow.title, goal: programRow.goal, totalDays: programRow.total_days, createdAt: programRow.created_at, plan: program } : null,
      today: await todaySession(current),
      progress: await progressData(),
      recovery: await recoveryData(),
      status: await aiStatus()
    });
  }
  if (path === "/api/v1/ai/settings" && method === "PUT") {
    const input = await read();
    const goal = text(input.goal), level = text(input.level);
    const inventory = Array.isArray(input.inventory) ? [...new Set(input.inventory.filter((item) => aiInventories.includes(item)))] : null;
    const limitations = text(input.limitations);
    const daysPerWeek = input.daysPerWeek, minutes = input.minutes;
    const birthYear = input.birthYear === null || input.birthYear === void 0 ? null : input.birthYear;
    if (!aiGoals.includes(goal) || !aiLevels.includes(level) || !inventory || !inventory.length || limitations.length > 500 || !whole(daysPerWeek, 1, 7) || !whole(minutes, 10, 180) || (birthYear !== null && !whole(birthYear, 1920, 2026))) return fail("invalid", 400);
    if (goal === "fatloss") {
      const a = await accountAge(db, user);
      if (a.age === null || a.age < 18 || a.isMinor) return fail("age_required", 403);
    }
    await db.prepare("INSERT INTO ai_profiles(user_id,goal,level,inventory,limitations,days_per_week,minutes,birth_year,share_progress,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET goal=excluded.goal,level=excluded.level,inventory=excluded.inventory,limitations=excluded.limitations,days_per_week=excluded.days_per_week,minutes=excluded.minutes,birth_year=excluded.birth_year,share_progress=excluded.share_progress,updated_at=excluded.updated_at").bind(user, goal, level, JSON.stringify(inventory), limitations, daysPerWeek, minutes, birthYear, input.shareProgress === true ? 1 : 0, Date.now()).run();
    return json({ settings: aiSettingsView({ goal, level, inventory: JSON.stringify(inventory), limitations, days_per_week: daysPerWeek, minutes, birth_year: birthYear, share_progress: input.shareProgress === true ? 1 : 0 }, null) });
  }
  if (path === "/api/v1/ai/recovery" && method === "POST") {
    const input = await read();
    const wellbeing = input.wellbeing, sleepMinutes = input.sleepMinutes ?? null, soreness = input.soreness ?? 0;
    if (!whole(wellbeing, 1, 5) || !whole(soreness, 0, 3) || (sleepMinutes !== null && !whole(sleepMinutes, 0, 1440))) return fail("invalid", 400);
    const dayValue = dateOffset(0);
    await db.prepare("INSERT INTO ai_checkins VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), user, dayValue, wellbeing, sleepMinutes, soreness, Date.now()).run();
    return json({ recovery: await recoveryData() });
  }
  if (path === "/api/v1/ai/program" && method === "GET") {
    const row = await activeProgramRow();
    return json({ program: row ? { id: row.id, title: row.title, goal: row.goal, totalDays: row.total_days, createdAt: row.created_at, plan: JSON.parse(row.plan_json) } : null });
  }
  if (path === "/api/v1/ai/program" && method === "POST") {
    const input = await read();
    const totalDays = input.days;
    if (![7, 30, 60, 90].includes(totalDays)) return fail("invalid", 400);
    if (await activeAssignment()) return fail("coach_program_active", 409);
    const current = await settings();
    const view = { ...current.view, goal: aiGoals.includes(input.goal) ? input.goal : current.view.goal };
    if (view.goal === "fatloss") {
      const a = await accountAge(db, user);
      if (a.age === null || a.age < 18 || a.isMinor) return fail("age_required", 403);
    }
    if (input.level && aiLevels.includes(input.level)) view.level = input.level;
    const plan = aiBuildProgram(view, totalDays);
    const title = text(input.title).slice(0, 120) || ("IRON AI · " + totalDays + "d");
    await db.prepare("UPDATE ai_programs SET status='archived' WHERE user_id=? AND status='active'").bind(user).run();
    const id = crypto.randomUUID();
    await db.prepare("INSERT INTO ai_programs(id,user_id,title,goal,total_days,plan_json,status,created_at) VALUES (?,?,?,?,?,?,?,?)").bind(id, user, title, view.goal, totalDays, JSON.stringify(plan), "active", Date.now()).run();
    return json({ program: { id, title, goal: view.goal, totalDays, plan } }, 201);
  }
  if (path === "/api/v1/ai/program/complete" && method === "POST") {
    const input = await read();
    if (!day(input.date) || !whole(input.minutes, 1, 600) || !whole(input.exertion, 1, 10)) return fail("invalid", 400);
    const row = await activeProgramRow();
    if (!row || (input.programId && input.programId !== row.id)) return fail("missing", 404);
    const workoutId = crypto.randomUUID();
    await db.prepare("INSERT INTO workouts (id,user_id,title,minutes,completed_on,created_at,source_id,rpe) VALUES (?,?,?,?,?,?,?,?)").bind(workoutId, user, row.title, input.minutes, input.date, Date.now(), row.id, input.exertion).run();
    const action = input.exertion >= 8 ? "deload_next" : input.exertion <= 4 ? "progress_next" : "hold";
    const plan = JSON.parse(row.plan_json);
    plan.adjustments = [...(plan.adjustments ?? []), { date: input.date, exertion: input.exertion, fatigue: whole(input.fatigue, 0, 3) ? input.fatigue : 0, action }];
    await db.prepare("UPDATE ai_programs SET plan_json=? WHERE id=? AND user_id=?").bind(JSON.stringify(plan), row.id, user).run();
    return json({ ok: true, workoutId, adjustment: action, program: { id: row.id, title: row.title, plan } }, 201);
  }
  if (path === "/api/v1/ai/chats" && method === "GET") {
    const { results } = await db.prepare("SELECT id,title,created_at,updated_at FROM ai_chats WHERE user_id=? ORDER BY updated_at DESC LIMIT 50").bind(user).all();
    return json({ chats: results });
  }
  const chatMatch = path.match(/^\/api\/v1\/ai\/chats\/([a-f0-9-]{36})$/);
  if (chatMatch && method === "GET") {
    const chat = await db.prepare("SELECT id,title FROM ai_chats WHERE id=? AND user_id=?").bind(chatMatch[1], user).first();
    if (!chat) return fail("missing", 404);
    const { results } = await db.prepare("SELECT id,role,content,created_at FROM ai_messages WHERE chat_id=? AND user_id=? ORDER BY created_at,id LIMIT 200").bind(chatMatch[1], user).all();
    return json({ chat, messages: results });
  }
  if (chatMatch && method === "DELETE") {
    const result = await db.prepare("DELETE FROM ai_chats WHERE id=? AND user_id=?").bind(chatMatch[1], user).run();
    return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  if (path === "/api/v1/ai/data" && method === "DELETE") {
    await db.batch([
      db.prepare("DELETE FROM ai_messages WHERE user_id=?").bind(user),
      db.prepare("DELETE FROM ai_chats WHERE user_id=?").bind(user),
      db.prepare("DELETE FROM ai_programs WHERE user_id=?").bind(user),
      db.prepare("DELETE FROM ai_checkins WHERE user_id=?").bind(user),
      db.prepare("DELETE FROM ai_profiles WHERE user_id=?").bind(user)
    ]);
    return json({ ok: true });
  }
async function aiPrepareChat(input) {
    const message = text(input.message).slice(0, 2000);
    if (!message) return null;
    const locale = locales.includes(input.locale) ? input.locale : "uk";
    const current = await settings();
    const progress = await progressData();
    const recovery = await recoveryData();
    const assignment = await activeAssignment();
    const today = await todaySession(current);
    const data = { mode: assignment ? "coach" : "autonomous", settings: current.view, progress, recovery, today };
    const lower = message.toLowerCase();
    let reply = null, safety = null;
    const intent = aiIntent(message);
    if (aiCrisisWords.some((word) => lower.includes(word))) { reply = aiSafetyReply("crisis", locale); safety = "crisis"; }
    else if (aiHasPain(lower)) { reply = aiSafetyReply("pain", locale); safety = "pain"; }
    else if (aiExtremeWords.some((word) => lower.includes(word))) { reply = aiSafetyReply("extreme", locale); safety = "extreme"; }
    else if (assignment && /(зміни|измени|change|改|перепиш|перепиши|нова програма тренера|coach program)/i.test(message) && /(програму|program|тренера|coach|教練|计划|計畫)/i.test(message)) { reply = aiRulesReply("coachprogram", data, locale); safety = "coach_program_protected"; }
    else if (intent !== "general") { reply = aiRulesReply(intent, data, locale); }
    return { message, locale, current, progress, recovery, assignment, today, data, intent, reply, safety };
  }
  function aiWorkoutPayload(prep) {
    if (!prep.today || prep.today.source === "coach" || !Array.isArray(prep.today.items) || !prep.today.items.length) return null;
    return { warmup: prep.today.warmup ?? [], items: prep.today.items, cooldown: prep.today.cooldown ?? [], minutes: prep.today.minutes ?? null };
  }
  function aiModelMessages(prep) {
    const nameOf = (id) => local(aiExerciseById.get(id)?.name ?? [id], prep.locale);
    const contextSummary = {
      mode: prep.data.mode, goal: prep.current.view.goal, level: prep.current.view.level, inventory: prep.current.view.inventory,
      limitations: prep.current.view.limitations || undefined,
      sessions7: prep.progress.sessions7, sessions30: prep.progress.sessions30, minutes30: prep.progress.minutes30, streak: prep.progress.streak,
      recovery: prep.recovery.recommendation,
      coachProgram: prep.assignment ? { title: prep.assignment.title, plannedItems: JSON.parse(prep.assignment.items).length } : undefined,
      todayWorkout: prep.today.source !== "coach" ? {
        warmup: (prep.today.warmup ?? []).map(nameOf),
        items: (prep.today.items ?? []).map((item) => ({ name: nameOf(item.exercise), sets: item.sets, reps: item.reps, unit: item.unit, rest: item.rest })),
        cooldown: (prep.today.cooldown ?? []).map(nameOf)
      } : undefined
    };
    return [
      { role: "system", content: "You are IRON AI, a personal sports coach in the IRON FORCE app. Reply in " + languages[prep.locale] + ". Use only context facts; never invent data. Not a doctor: no diagnoses, no training through acute pain, no extreme diets or risky load jumps. If mode is coach, never propose changing the coach program; only analyze completion. For workouts use a numbered list with the exact exercise names from todayWorkout, sets x reps and rest per exercise. Keep simple answers under 120 words and end with one concrete next step." },
      { role: "user", content: "Athlete context (JSON): " + JSON.stringify(contextSummary) + "\nAthlete message: " + prep.message }
    ];
  }
  async function aiPersistChat(prep, reply, input) {
    let chatId = typeof input.chatId === "string" && /^[a-f0-9-]{36}$/.test(input.chatId) ? input.chatId : null;
    if (!chatId) {
      const existing = await db.prepare("SELECT id FROM ai_chats WHERE user_id=? ORDER BY updated_at DESC LIMIT 1").bind(user).first();
      chatId = existing?.id ?? crypto.randomUUID();
      if (!existing) await db.prepare("INSERT INTO ai_chats VALUES (?,?,?,?,?)").bind(chatId, user, prep.message.slice(0, 60), Date.now(), Date.now()).run();
    } else {
      const owned = await db.prepare("SELECT id FROM ai_chats WHERE id=? AND user_id=?").bind(chatId, user).first();
      if (!owned) return null;
    }
    const now = Date.now();
    await db.batch([
      db.prepare("INSERT INTO ai_messages VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(), chatId, user, "user", prep.message, now),
      db.prepare("INSERT INTO ai_messages VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(), chatId, user, "assistant", reply.slice(0, 4000), now + 1),
      db.prepare("UPDATE ai_chats SET updated_at=? WHERE id=? AND user_id=?").bind(now + 1, chatId, user)
    ]);
    return chatId;
  }
  if (path === "/api/v1/ai/chat" && method === "POST") {
    const input = await read();
    const prep = await aiPrepareChat(input);
    if (!prep) return fail("invalid", 400);
    let { reply, safety } = prep;
    let engine = "rules";
    if (!reply && cloudAI) {
      const permitted = await aiReserve(db, "ai:user:" + user, userLimit, utcReset) && await aiReserve(db, "ai:global", globalLimit, utcReset);
      if (permitted) {
        const messages = aiModelMessages(prep);
        for (const model of chatModels) {
          try {
            const result = await cloudAI.run(model, { messages, max_tokens: 500, temperature: 0.35 });
            const candidate = aiSanitizeOutput(result?.response ?? result?.choices?.[0]?.message?.content);
            if (candidate && candidate.length >= 20) { reply = candidate; engine = "model"; break; }
          } catch { /* try next provider model, then deterministic rules */ }
        }
      }
    }
    reply ??= aiRulesReply(prep.intent, prep.data, prep.locale);
    const chatId = await aiPersistChat(prep, reply, input);
    if (!chatId) return fail("missing", 404);
    const workout = prep.intent === "today" && !safety ? aiWorkoutPayload(prep) : null;
    return json({ reply, engine, mode: prep.data.mode, chatId, ...(workout ? { workout } : {}), ...(safety ? { safety } : {}) });
  }
  if (path === "/api/v1/ai/chat/stream" && method === "POST") {
    const input = await read();
    const prep = await aiPrepareChat(input);
    if (!prep) return fail("invalid", 400);
    if (typeof input.chatId === "string" && /^[a-f0-9-]{36}$/.test(input.chatId)) {
      const owned = await db.prepare("SELECT id FROM ai_chats WHERE id=? AND user_id=?").bind(input.chatId, user).first();
      if (!owned) return fail("missing", 404);
    }
    let aborted = false;
    let activeReader = null;
    const encoder = new TextEncoder();
    const { readable, writable } = new TransformStream({
      cancel: async () => { aborted = true; try { await activeReader?.cancel(); } catch { /* already closed */ } }
    });
    const writer = writable.getWriter();
    const emit = async (event) => {
      if (aborted) return;
      try { await writer.write(encoder.encode("data: " + JSON.stringify(event) + "\n\n")); } catch { aborted = true; }
    };
    (async () => {
      try {
        let reply = prep.reply;
        let engine = "rules";
        if (!reply && cloudAI) {
          const permitted = await aiReserve(db, "ai:user:" + user, userLimit, utcReset) && await aiReserve(db, "ai:global", globalLimit, utcReset);
          if (permitted) {
            const messages = aiModelMessages(prep);
            for (const model of chatModels) {
              if (aborted || reply) break;
              try {
                const result = await cloudAI.run(model, { messages, max_tokens: 500, temperature: 0.35, stream: true });
                const resultStream = typeof result?.getReader === "function" ? result : result?.body;
                if (resultStream && typeof resultStream.getReader === "function") {
                  activeReader = resultStream.getReader();
                  const decoder = new TextDecoder();
                  let buffer = "", streamed = "";
                  for (;;) {
                    const { done, value } = await activeReader.read();
                    if (done) break;
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split("\n");
                    buffer = lines.pop() ?? "";
                    for (const line of lines) {
                      const trimmed = line.trim();
                      if (!trimmed.startsWith("data:")) continue;
                      const payloadText = trimmed.slice(5).trim();
                      if (!payloadText || payloadText === "[DONE]") continue;
                      try {
                        const parsed = JSON.parse(payloadText);
                        const piece = parsed?.response ?? parsed?.choices?.[0]?.delta?.content ?? "";
                        if (typeof piece !== "string" || !piece) continue;
                        if (streamed && piece.startsWith(streamed)) {
                          const suffix = piece.slice(streamed.length);
                          streamed = piece;
                          if (suffix) await emit({ type: "delta", text: suffix });
                        } else {
                          streamed += piece;
                          await emit({ type: "delta", text: piece });
                        }
                      } catch { /* ignore partial SSE frames */ }
                    }
                    if (aborted) break;
                  }
                  activeReader = null;
                  const candidate = aiSanitizeOutput(streamed);
                  if (candidate && candidate.length >= 20) {
                    reply = candidate;
                    engine = "model";
                    if (candidate !== streamed) await emit({ type: "replace", text: candidate });
                  } else if (streamed) {
                    await emit({ type: "replace", text: "" });
                  }
                } else {
                  const candidate = aiSanitizeOutput(result?.response ?? result?.choices?.[0]?.message?.content);
                  if (candidate && candidate.length >= 20) {
                    reply = candidate;
                    engine = "model";
                    await emit({ type: "delta", text: candidate });
                  }
                }
              } catch { /* try next provider model, then deterministic rules */ }
            }
          }
        }
        if (!reply) {
          reply = aiRulesReply(prep.intent, prep.data, prep.locale);
          engine = "rules";
          await emit({ type: "replace", text: reply });
        }
        let chatId = null;
        if (!aborted) chatId = await aiPersistChat(prep, reply, input);
        const workout = prep.intent === "today" && !prep.safety ? aiWorkoutPayload(prep) : null;
        await emit({ type: "done", reply, engine, mode: prep.data.mode, chatId, ...(workout ? { workout } : {}), ...(prep.safety ? { safety: prep.safety } : {}) });
      } catch {
        try { await emit({ type: "replace", text: aiRulesReply(prep?.intent ?? "general", prep?.data ?? {}, prep?.locale ?? "uk") }); } catch { /* stream closed */ }
      } finally {
        try { await writer.close(); } catch { /* already closed */ }
      }
    })();
    return new Response(readable, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" } });
  }
  return fail("missing", 404);
}
__name(ironAi, "ironAi");

// ../../iron-force/server/training.ts
var ids2 = new Set(exercises.map((item) => item.id));
var goals = ["strength", "mobility", "conditioning"];
var levels = ["beginner", "intermediate"];
var equipment = ["bodyweight", "dumbbells"];
var unpack = /* @__PURE__ */ __name((row) => ({ ...row, items: JSON.parse(row.items) }), "unpack");
var dateOffset = /* @__PURE__ */ __name((days) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10), "dateOffset");
var pack = /* @__PURE__ */ __name((items) => {
  if (!Array.isArray(items) || !items.length || items.length > 20) return null;
  const clean = [];
  for (const row of items) {
    if (!row || typeof row.exercise !== "string" || !ids2.has(row.exercise) || !whole(row.rest, 0, 600)) return null;
    const hasSeconds = row.seconds !== undefined && row.seconds !== null;
    if (hasSeconds ? !whole(row.seconds, 0, 3600) : !whole(row.reps, 1, 100)) return null;
    if (row.reps !== undefined && row.reps !== null && !whole(row.reps, 0, 100)) return null;
    if (row.weightGrams !== undefined && row.weightGrams !== null && !whole(row.weightGrams, 0, 1e6)) return null;
    const item = { exercise: row.exercise, sets: row.sets, reps: row.reps ?? 0, rest: row.rest };
    if (!whole(item.sets, 1, 10)) return null;
    if (hasSeconds) item.seconds = row.seconds;
    if (row.weightGrams !== undefined && row.weightGrams !== null) item.weightGrams = row.weightGrams;
    clean.push(item);
  }
  return JSON.stringify(clean);
}, "pack");
async function training({ db, account, path, method, read, localModelKey, modelGateway, cloudAI, cloudAIDailyLimit, geminiTrial, geminiDailyLimit, adminUserId }) {
  if (!/^\/api\/v1\/(training\/|sync\/snapshot$)/.test(path)) return;
  if (!account) return fail("unauthorized", 401);
  const user = account.id;
  const role = account.role;
  const profile = /* @__PURE__ */ __name(() => db.prepare("SELECT goal,level,equipment,height_cm,target_weight_g,space,units FROM athlete_profiles WHERE user_id=?").bind(user), "profile");
  if (path === "/api/v1/training/profile") {
    if (role !== "athlete") return fail("role", 403);
    if (method === "GET") {
      const [data, record] = await db.batch([profile(), db.prepare("SELECT seq FROM sync_records WHERE user_id=? AND entity='athleteProfile' AND record_id=?").bind(user, user)]);
      const version = record.results[0];
      return json({ profile: data.results[0] ?? null, syncVersion: version?.seq ?? 0 });
    }
    if (method === "PUT") {
      const input = await read();
      const [goal, level2, gear] = [text(input.goal), text(input.level), text(input.equipment)];
      if (!goals.includes(goal) || !levels.includes(level2) || !equipment.includes(gear)) return fail("invalid", 400);
      const current = await profile().first();
      const optInt = (value, fallback, min, max) => value === undefined ? fallback : value === null ? null : whole(value, min, max) ? value : undefined;
      const heightCm = optInt(input.heightCm, current?.height_cm ?? null, 50, 250);
      const targetWeightGrams = optInt(input.targetWeightGrams, current?.target_weight_g ?? null, 20000, 500000);
      const space = input.space === undefined ? current?.space ?? null : input.space === null ? null : ["small", "medium", "large"].includes(input.space) ? input.space : undefined;
      const units = input.units === undefined ? current?.units ?? "metric" : ["metric", "imperial"].includes(input.units) ? input.units : undefined;
      if (heightCm === undefined || targetWeightGrams === undefined || space === undefined || units === undefined) return fail("invalid", 400);
      if (targetWeightGrams !== null && targetWeightGrams !== (current?.target_weight_g ?? null)) {
        const a = await accountAge(db, user);
        if (a.age === null || a.age < 18 || a.isMinor) return fail("age_required", 403);
      }
      await db.prepare("INSERT INTO athlete_profiles (user_id,goal,level,equipment,height_cm,target_weight_g,space,units) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET goal=excluded.goal,level=excluded.level,equipment=excluded.equipment,height_cm=excluded.height_cm,target_weight_g=excluded.target_weight_g,space=excluded.space,units=excluded.units").bind(user, goal, level2, gear, heightCm, targetWeightGrams, space, units).run();
      return json({ profile: { goal, level: level2, equipment: gear, height_cm: heightCm, target_weight_g: targetWeightGrams, space, units } });
    }
  }
  if (path === "/api/v1/training/plans") {
    if (method === "GET") {
      const { results } = await db.prepare("SELECT p.id,p.title,p.items,p.created_at,r.seq syncVersion FROM training_plans p JOIN sync_records r ON r.user_id=p.owner_id AND r.entity='plan' AND r.record_id=p.id WHERE p.owner_id=? ORDER BY p.created_at DESC,p.id LIMIT 100").bind(user).all();
      return json({ plans: results.map(unpack) });
    }
    if (method === "POST") {
      const input = await read();
      const title = text(input.title), items = pack(input.items);
      if (!title || title.length > 120 || !items) return fail("invalid", 400);
      const row = { id: crypto.randomUUID(), title, items, created_at: Date.now() };
      await db.prepare("INSERT INTO training_plans VALUES (?,?,?,?,?)").bind(row.id, user, title, items, row.created_at).run();
      return json({ plan: unpack(row) }, 201);
    }
  }
  const plan = path.match(/^\/api\/v1\/training\/plans\/([a-f0-9-]{36})$/);
  if (plan && ["PUT", "DELETE"].includes(method)) {
    if (method === "DELETE") {
      const deletion = await db.prepare("DELETE FROM training_plans WHERE id=? AND owner_id=?").bind(plan[1], user).run();
      return deletion.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    const input = await read();
    const title = text(input.title), items = pack(input.items);
    if (!title || title.length > 120 || !items) return fail("invalid", 400);
    const row = await db.prepare("UPDATE training_plans SET title=?,items=? WHERE id=? AND owner_id=? RETURNING id,title,items,created_at").bind(title, items, plan[1], user).first();
    return row ? json({ plan: unpack(row) }) : fail("missing", 404);
  }
  if (path === "/api/v1/training/roster" && method === "GET") {
    if (role !== "coach") return fail("role", 403);
    const { results } = await db.prepare("SELECT r.id room_id,r.title room,u.id athlete_id,u.name FROM rooms r JOIN room_members m ON m.room_id=r.id JOIN users u ON u.id=m.user_id WHERE r.owner_id=? AND u.role='athlete' ORDER BY r.title,u.name LIMIT 200").bind(user).all();
    return json({ members: results });
  }
  if (path === "/api/v1/training/assignments") {
    if (method === "GET") {
      const { results } = await db.prepare("SELECT a.id,a.title,a.items,a.created_at,u.name partner,r.title room FROM plan_assignments a JOIN users u ON u.id=CASE WHEN a.coach_id=? THEN a.athlete_id ELSE a.coach_id END JOIN rooms r ON r.id=a.room_id WHERE a.coach_id=? OR a.athlete_id=? ORDER BY a.created_at DESC,a.id LIMIT 100").bind(user, user, user).all();
      return json({ assignments: results.map(unpack) });
    }
    if (method === "POST") {
      if (role !== "coach") return fail("role", 403);
      const input = await read();
      const result = await db.prepare("INSERT INTO plan_assignments SELECT ?,m.user_id,p.owner_id,r.id,p.title,p.items,? FROM training_plans p JOIN rooms r ON r.owner_id=p.owner_id JOIN room_members m ON m.room_id=r.id JOIN users u ON u.id=m.user_id WHERE p.id=? AND p.owner_id=? AND r.id=? AND m.user_id=? AND u.role='athlete'").bind(crypto.randomUUID(), Date.now(), text(input.plan), user, text(input.room), text(input.athlete)).run();
      return result.meta.changes ? json({ ok: true }, 201) : fail("missing", 404);
    }
  }
  if (path === "/api/v1/training/complete" && method === "POST") {
    if (role !== "athlete") return fail("role", 403);
    const input = await read();
    if (!day(input.date) || !whole(input.minutes, 1, 600)) return fail("invalid", 400);
    const id = text(input.id);
    const result = await db.prepare("INSERT INTO workouts (id,user_id,title,minutes,completed_on,created_at,source_id) SELECT ?,?,title,?,?,?,id FROM (SELECT id,title FROM training_plans WHERE id=? AND owner_id=? UNION ALL SELECT id,title FROM plan_assignments WHERE id=? AND athlete_id=?) WHERE true ON CONFLICT DO NOTHING").bind(crypto.randomUUID(), user, input.minutes, input.date, Date.now(), id, user, id, user).run();
    if (result.meta.changes) return json({ ok: true }, 201);
    const existing = await db.prepare("SELECT 1 FROM workouts WHERE user_id=? AND source_id=? AND completed_on=?").bind(user, id, input.date).first();
    return existing ? json({ ok: true }) : fail("missing", 404);
  }
  if (path === "/api/v1/training/analytics" && method === "GET") {
    const [daysData, volumeData, recordsData, exerciseLoad, weightData] = await db.batch([
      db.prepare("SELECT completed_on day,SUM(minutes) minutes,COUNT(*) sessions FROM workouts WHERE user_id=? AND completed_on BETWEEN ? AND ? GROUP BY completed_on ORDER BY completed_on").bind(user, dateOffset(-89), dateOffset(0)),
      db.prepare(`SELECT w.completed_on day,COUNT(s.id) sets,COALESCE(SUM(s.reps),0) reps,COALESCE(SUM(s.reps*s.weight_grams),0)/1000 volume_kg
        FROM workouts w JOIN workout_sets s ON s.workout_id=w.id WHERE w.user_id=? AND w.completed_on BETWEEN ? AND ? GROUP BY w.completed_on ORDER BY w.completed_on`).bind(user, dateOffset(-89), dateOffset(0)),
      db.prepare(`SELECT s.exercise_id,MAX(s.weight_grams) max_weight_grams,MAX(s.reps) max_reps,COUNT(*) recorded_sets
        FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? GROUP BY s.exercise_id ORDER BY s.exercise_id`).bind(user),
      db.prepare(`SELECT s.exercise_id,COUNT(*) sets,COALESCE(SUM(s.reps*s.weight_grams),0)/1000 volume_kg
        FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? GROUP BY s.exercise_id`).bind(user),
      db.prepare("SELECT day,weight_g FROM athlete_measurements WHERE user_id=? AND weight_g IS NOT NULL ORDER BY day,created_at").bind(user)
    ]);
    const groupOf = new Map(exercises.map((item) => [item.id, item.group ?? item.muscles?.[0] ?? "cardio"]));
    const muscleMap = new Map();
    for (const row of exerciseLoad.results) {
      const group = groupOf.get(row.exercise_id) ?? "cardio";
      const entry = muscleMap.get(group) ?? { group, sets: 0, volume_kg: 0 };
      entry.sets += row.sets; entry.volume_kg += row.volume_kg;
      muscleMap.set(group, entry);
    }
    const totalSessions = daysData.results.reduce((sum, row) => sum + row.sessions, 0);
    const totalMinutes = daysData.results.reduce((sum, row) => sum + row.minutes, 0);
    return json({ days: daysData.results, volume: volumeData.results, records: recordsData.results, muscleLoad: [...muscleMap.values()], weightHistory: weightData.results, totals: { sessions: totalSessions, minutes: totalMinutes } });
  }
  if (path === "/api/v1/training/guidance" && method === "POST") {
    const input = await read();
    const requestedAssignment = text(input.assignment);
    const coachReport = role === "coach" && !!requestedAssignment;
    if (role !== "athlete" && !coachReport) return fail("role", 403);
    let assignment = requestedAssignment;
    if (role === "athlete" && !assignment) {
      const active = await db.prepare(`SELECT a.id FROM plan_assignments a
        JOIN rooms r ON r.id=a.room_id AND r.owner_id=a.coach_id
        JOIN room_members m ON m.room_id=a.room_id AND m.user_id=a.athlete_id
        WHERE a.athlete_id=?
          AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=a.coach_id)
        ORDER BY a.created_at DESC,a.id LIMIT 1`).bind(user).first();
      assignment = active?.id ?? "";
    }
    const locale = locales.includes(input.locale) ? input.locale : "uk";
    const dailyLimit = /^(?:[1-9]|[1-9][0-9]|100)$/.test(cloudAIDailyLimit ?? "") ? Number(cloudAIDailyLimit) : 0;
    const cloud = cloudAI && dailyLimit > 0 ? cloudAI : void 0;
    const geminiLimit = /^(?:[1-9]|[1-9][0-9]|100)$/.test(geminiDailyLimit ?? "") ? Number(geminiDailyLimit) : 0;
    const gemini = geminiLimit && adminUserId && user === adminUserId.trim() ? geminiTrial : null;
    const options = { locale, localKey: localModelKey, gateway: modelGateway };
    let useModel = input.model === true && (!!localModelKey || !!modelGateway || !!cloud || !!gemini);
    if (useModel) {
      const now = Date.now(), bucket = "model:" + user;
      const quota = await db.prepare("INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,9) END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts").bind(bucket, now + 6e5, now, now).first();
      useModel = (quota?.attempts ?? 9) <= 8;
    }
    async function reserveProvider(bucket, limit, expiry) {
      const now = Date.now();
      const permit = await db.prepare(`INSERT INTO auth_budget VALUES (?,1,?)
        ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE attempts+1 END,
        expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
        WHERE expires_at<=? OR attempts<? RETURNING attempts`).bind(bucket, expiry, now, now, now, limit).first();
      return !!permit;
    }

    async function generate(modelInput) {
      if (!useModel) return null;
      if (gemini && await reserveProvider("model:gemini", geminiLimit, Date.now() + 864e5)) {
        try {
          const payload = modelInput.mode === "coach" ? { mode: "coach", locale } :
            { mode: "independent", locale, choices: modelInput.allowed };
          const response = await gemini.fetch(new Request("https://iron-gemini.internal/suggest", {
            method: "POST", headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(4500), body: JSON.stringify(payload)
          }));
          if (response.ok) {
            const value = await response.json();
            if (modelInput.mode === "coach" && modelInput.allowedFocus.includes(value?.focus)) return value.focus;
            if (modelInput.mode === "independent" && modelInput.allowed.includes(value?.first) &&
                ["lighter", "standard"].includes(value?.volume)) return { first: value.first, volume: value.volume };
          }
        } catch {
          // The following provider remains available on transport or JSON failure.
        }
      }
  const utcReset = (Math.floor(Date.now() / 864e5) + 1) * 864e5;
      if (cloud && await reserveProvider("model:cloud", dailyLimit, utcReset)) {
        const publicSelection = modelInput.mode === "coach" ? { mode: "coach", allowedFocus: modelInput.allowedFocus } :
          { mode: "independent", allowed: modelInput.allowed };
        const output = await modelResult(publicSelection, { ...options, cloud });
        if (output !== null) return output;
      }
      return await modelResult(modelInput, options);
    }
    if (assignment) {
      const result = await db.prepare(`SELECT a.id,a.title,COUNT(w.id) sessions,COALESCE(SUM(w.minutes),0) minutes,
        COALESCE(SUM(CASE WHEN w.completed_on BETWEEN ? AND ? THEN 1 ELSE 0 END),0) recentSessions,
        COALESCE(SUM(CASE WHEN w.completed_on BETWEEN ? AND ? THEN 1 ELSE 0 END),0) previousSessions
        FROM plan_assignments a
        LEFT JOIN room_coach_consents c ON c.room_id=a.room_id AND c.user_id=a.athlete_id
        LEFT JOIN workouts w ON w.source_id=a.id AND w.user_id=a.athlete_id
          AND (?=0 OR w.created_at>=c.granted_at)
        WHERE a.id=? AND ${coachReport ? `a.coach_id=? AND c.granted_at IS NOT NULL
          AND EXISTS(SELECT 1 FROM rooms r WHERE r.id=a.room_id AND r.owner_id=a.coach_id)
          AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=a.athlete_id)` : "a.athlete_id=?"}
        GROUP BY a.id`).bind(dateOffset(-13), dateOffset(0), dateOffset(-27), dateOffset(-14), Number(coachReport), assignment, user).first();
      if (!result) return fail("missing", 404);
      const allowedFocus = ["sessions", "minutes", ...result.recentSessions || result.previousSessions ? ["consistency"] : []];
      const focus = await generate({
        mode: "coach",
        sessions: result.sessions,
        minutes: result.minutes,
        recentSessions: result.recentSessions,
        previousSessions: result.previousSessions,
        allowedFocus
      });
      return json({ engine: focus ? "model" : "rules", mode: "coach", report: result, ...focus ? { focus } : {} });
    }
    const prefs = await profile().first();
    if (!prefs) return fail("invalid", 400);
    const library = prefs.goal === "mobility" ? ["bird-dog", "bridge", "dead-bug", "calf-raise"] : prefs.goal === "conditioning" ? ["march", "squat", "wall-pushup", "bird-dog"] : prefs.equipment === "dumbbells" ? ["squat", "row", "rdl", "wall-pushup"] : ["squat", "wall-pushup", "bandless-row", "bridge"];
    const activity = await db.prepare("SELECT COUNT(*) sessions FROM workouts WHERE user_id=? AND completed_on BETWEEN ? AND ?").bind(user, dateOffset(-6), dateOffset(0)).first();
    const recentSessions = activity?.sessions ?? 0;
    const selection = await generate({ mode: "independent", goal: prefs.goal, level: prefs.level, equipment: prefs.equipment, allowed: library, recentSessions });
    const first = selection?.first;
    const ordered = first ? [first, ...library.filter((exercise) => exercise !== first)] : library;
    const lighter = prefs.level === "beginner" || recentSessions >= 4 || selection?.volume === "lighter";
    const items = ordered.map((exercise) => ({ exercise, sets: lighter ? 1 : 2, reps: prefs.goal === "mobility" ? 6 : 8, rest: prefs.goal === "conditioning" ? 45 : 60 }));
    return json({ engine: selection ? "model" : "rules", mode: "independent", items, recentSessions, volume: lighter ? "lighter" : "standard" });
  }
  if (path === "/api/v1/sync/snapshot" && method === "GET") {
    const [workouts, plans, assignments] = await db.batch([
      db.prepare("SELECT id,title,minutes,completed_on,created_at,source_id FROM workouts WHERE user_id=? ORDER BY created_at DESC,id LIMIT 100").bind(user),
      db.prepare("SELECT id,title,items,created_at FROM training_plans WHERE owner_id=? ORDER BY created_at DESC,id LIMIT 100").bind(user),
      db.prepare("SELECT id,title,items,created_at FROM plan_assignments WHERE athlete_id=? OR coach_id=? ORDER BY created_at DESC,id LIMIT 100").bind(user, user)
    ]);
    return json({ version: 1, generatedAt: Date.now(), workouts: workouts.results, plans: plans.results.map(unpack), assignments: assignments.results.map(unpack) });
  }
  return fail("missing", 404);
}
__name(training, "training");

// ../../iron-force/server/sync.ts
var uuid = /* @__PURE__ */ __name((input) => typeof input === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(input), "uuid");
var object = /* @__PURE__ */ __name((value) => !!value && typeof value === "object" && !Array.isArray(value), "object");
var slot = /* @__PURE__ */ __name((values) => values.map(() => "?").join(","), "slot");
var toChange = /* @__PURE__ */ __name((row) => ({
  entity: row.entity,
  id: row.record_id,
  version: row.seq,
  deleted: row.data === null,
  data: row.data === null ? null : JSON.parse(row.data)
}), "toChange");
function resource(operation, input, account) {
  const { id, entity, action } = operation;
  const upsert = action === "upsert";
  if (upsert && !object(input)) return null;
  const fields = object(input) ? input : {};
  const generic = { entity, idColumns: ["id"], keys: [id] };
  const singleton = { entity, idColumns: ["user_id"], keys: [account.id], revive: true };
  if (entity === "habitDay") {
    const [habit, date, extra] = id.split(":");
    if (!uuid(habit) || !day(date) || extra !== void 0) return null;
    if (upsert && (fields.habitId !== habit || fields.date !== date)) return null;
    return { entity, table: "habit_days", idColumns: ["habit_id", "day"], keys: [habit, date], parentHabit: habit, revive: true, values: {}, canonical: { habitId: habit, date } };
  }
  if (entity === "workoutSet") {
    const [workout, setId, extra] = id.split(":");
    if (!uuid(workout) || !uuid(setId) || extra !== void 0) return null;
    const exercise = text(fields.exerciseId);
    const durationSec = fields.durationSec === undefined || fields.durationSec === null ? 0 : fields.durationSec;
    if (upsert && (fields.workoutId !== workout || !exercises.some((item) => item.id === exercise) || !whole(fields.weightGrams, 0, 1e6) || !whole(durationSec, 0, 3600) || (durationSec > 0 ? fields.reps !== 0 && fields.reps !== undefined && fields.reps !== null : !whole(fields.reps, 1, 200)))) return null;
    return {
      entity,
      table: "workout_sets",
      idColumns: ["id", "workout_id"],
      keys: [setId, workout],
      parentWorkout: workout,
      values: upsert ? { exercise_id: exercise, reps: durationSec > 0 ? 0 : fields.reps, weight_grams: fields.weightGrams, duration_sec: durationSec } : void 0,
      createOnly: { created_at: Date.now() },
      ...upsert ? { capacity: { key: setId } } : {}
    };
  }
  if (entity === "nutritionEntry") {
    if (!uuid(id)) return null;
    const title = text(fields.title);
    const { date, kcal, proteinGrams, carbGrams, fatGrams } = fields;
    if (upsert && (!title || title.length > 120 || !day(date) || !whole(kcal, 0, 2e4) || !whole(proteinGrams, 0, 2e3) || !whole(carbGrams, 0, 2e3) || !whole(fatGrams, 0, 2e3))) return null;
    return {
      ...generic,
      table: "nutrition_entries",
      ownerColumn: "user_id",
      values: upsert ? { title, day: date, kcal, protein_g: proteinGrams, carbs_g: carbGrams, fat_g: fatGrams } : void 0,
      createOnly: { created_at: Date.now() },
      ...upsert ? { capacity: { key: id, day: date } } : {}
    };
  }
  if (!uuid(id)) return null;
  if (entity === "workout") {
    const title = text(fields.title);
    if (upsert && (!title || title.length > 120 || !day(fields.date) || !whole(fields.minutes, 1, 600))) return null;
    return {
      ...generic,
      table: "workouts",
      ownerColumn: "user_id",
      guardLinked: upsert,
      values: upsert ? { title, completed_on: fields.date, minutes: fields.minutes } : void 0,
      canonical: { title, date: fields.date, minutes: fields.minutes },
      createOnly: { created_at: Date.now() }
    };
  }
  if (entity === "plan") {
    const title = text(fields.title), items = upsert ? pack(fields.items) : null;
    if (upsert && (!title || title.length > 120 || !items)) return null;
    return { ...generic, table: "training_plans", ownerColumn: "owner_id", values: upsert ? { title, items } : void 0, createOnly: { created_at: Date.now() } };
  }
  if (entity === "habit") {
    const title = text(fields.title);
    if (upsert && (!title || title.length > 70)) return null;
    return { ...generic, table: "habits", ownerColumn: "user_id", values: upsert ? { title } : void 0, createOnly: { created_at: Date.now() } };
  }
  if (entity === "ecoActivity") {
    const activity = text(fields.activity);
    if (upsert && (!["walk", "cycle", "plogging", "volunteer"].includes(activity) || !day(fields.date) || !whole(fields.minutes, 1, 600))) return null;
    return { ...generic, table: "eco_activities", ownerColumn: "user_id", values: upsert ? { activity, activity_day: fields.date, minutes: fields.minutes } : void 0 };
  }
  if (id !== account.id) return null;
  if (entity === "athleteProfile") {
    const goal = text(fields.goal), level2 = text(fields.level), equipment2 = text(fields.equipment);
    if (upsert && (!["strength", "mobility", "conditioning"].includes(goal) || !["beginner", "intermediate"].includes(level2) || !["bodyweight", "dumbbells"].includes(equipment2))) return null;
    return { ...singleton, table: "athlete_profiles", values: upsert ? { goal, level: level2, equipment: equipment2 } : void 0 };
  }
  if (entity === "coachProfile") {
    if (upsert && (typeof fields.specialty !== "string" || typeof fields.bio !== "string" || fields.specialty.trim().length > 100 || fields.bio.trim().length > 500)) return null;
    return { ...singleton, table: "coach_profiles", values: upsert ? { specialty: text(fields.specialty), bio: text(fields.bio) } : void 0 };
  }
  return null;
}
__name(resource, "resource");
async function push(db, account, input) {
  if (input.expectedAccountId !== void 0 && input.expectedAccountId !== account.id) return fail("role", 403);
  const { entity, id, baseVersion, action, operationId } = input;
  if (typeof entity !== "string" || typeof id !== "string" || !uuid(operationId) || !whole(baseVersion, 0, Number.MAX_SAFE_INTEGER) || action !== "upsert" && action !== "delete" || action === "delete" && input.data !== void 0) return fail("invalid", 400);
  if (["habit", "habitDay", "athleteProfile", "workoutSet", "nutritionEntry"].includes(entity) && account.role !== "athlete" || entity === "coachProfile" && account.role !== "coach" || ["room", "assignment", "eventResult"].includes(entity)) return fail("role", 403);
  const operation = { entity, id, baseVersion, action, operationId };
  const target = resource(operation, input.data, account);
  if (!target) return fail("invalid", 400);
  const { table, ownerColumn, parentHabit, parentWorkout, capacity, keys, idColumns } = target;
  const owner = account.id;
  const keyWhere = idColumns.map((column) => column + "=?").join(" AND ");
  const filter = keyWhere + (ownerColumn ? " AND " + ownerColumn + "=?" : "");
  const ownerKeys = ownerColumn ? [...keys, owner] : keys;
  const fingerprint = await digest(JSON.stringify({ entity, id, baseVersion, action, data: action === "upsert" ? target.canonical ?? target.values : null }));
  const pending = "EXISTS (SELECT 1 FROM sync_receipts WHERE user_id=? AND op_id=? AND fingerprint=? AND state='pending')";
  const parent = parentHabit ? " AND EXISTS (SELECT 1 FROM habits WHERE id=? AND user_id=?)" : parentWorkout ? " AND EXISTS (SELECT 1 FROM workouts WHERE id=? AND user_id=?) AND NOT EXISTS (SELECT 1 FROM workout_sets WHERE id=? AND workout_id<>?)" : "";
  const capacitySql = capacity ? parentWorkout ? " AND (SELECT COUNT(*) FROM workout_sets WHERE workout_id=? AND id<>?)<150" : " AND (SELECT COUNT(*) FROM nutrition_entries WHERE user_id=? AND day=? AND id<>?)<150" : "";
  const capacityValues = capacity ? parentWorkout ? [parentWorkout, capacity.key] : [owner, capacity.day, capacity.key] : [];
  const collision = ownerColumn ? ` AND NOT EXISTS (SELECT 1 FROM ${table} WHERE ${keyWhere} AND ${ownerColumn}<>?)` : "";
  const linked = target.guardLinked ? ` AND NOT EXISTS (SELECT 1 FROM workouts WHERE id=? AND user_id=? AND source_id IS NOT NULL)` : "";
  const permit = action === "delete" ? "EXISTS (SELECT 1 FROM sync_records WHERE user_id=? AND entity=? AND record_id=? AND seq=? AND data IS NOT NULL)" : `COALESCE((SELECT seq FROM sync_records WHERE user_id=? AND entity=? AND record_id=?${target.revive ? "" : " AND data IS NOT NULL"}),-1)=?
       OR (?=0 AND NOT EXISTS (SELECT 1 FROM sync_records WHERE user_id=? AND entity=? AND record_id=?))`;
  const permitBindings = action === "delete" ? [owner, entity, id, baseVersion] : [owner, entity, id, baseVersion, baseVersion, owner, entity, id];
  const start = db.prepare(`INSERT INTO sync_receipts (user_id,op_id,fingerprint,state)
    SELECT ?,?,?,CASE WHEN (${permit})${parent}${collision}${linked}${capacitySql}
    AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=?) THEN 'pending' ELSE 'conflict' END
    WHERE true ON CONFLICT(user_id,op_id) DO NOTHING`).bind(
    owner,
    operationId,
    fingerprint,
    ...permitBindings,
    ...parentHabit ? [parentHabit, owner] : parentWorkout ? [parentWorkout, owner, keys[0], parentWorkout] : [],
    ...capacityValues,
    ...ownerColumn ? ownerKeys : [],
    ...target.guardLinked ? [id, owner] : [],
    owner
  );
  const auth = [owner, operationId, fingerprint];
  let mutation;
  if (action === "delete") {
    mutation = db.prepare(`DELETE FROM ${table} WHERE ${filter} AND ${pending}`).bind(...ownerKeys, ...auth);
  } else {
    const update = target.values ?? {};
    const columns = [...idColumns, ...ownerColumn ? [ownerColumn] : [], ...Object.keys(update), ...Object.keys(target.createOnly ?? {})];
    const values = [...ownerKeys, ...Object.values(update), ...Object.values(target.createOnly ?? {})];
    const updates = Object.keys(update).map((column) => column + "=excluded." + column);
    const conflict = updates.length ? "DO UPDATE SET " + updates.join(",") + (ownerColumn ? ` WHERE ${table}.${ownerColumn}=excluded.${ownerColumn}` : "") : "DO NOTHING";
    mutation = db.prepare(`INSERT INTO ${table} (${columns.join(",")}) SELECT ${slot(values)} WHERE ${pending}
      ON CONFLICT(${idColumns.join(",")}) ${conflict}`).bind(...values, ...auth);
  }
  const [, , , receipt, current] = await db.batch([
    start,
    mutation,
    db.prepare(`UPDATE sync_receipts SET state=CASE WHEN changes()>0 THEN 'applied' ELSE 'conflict' END,
      revision=(SELECT seq FROM sync_records WHERE user_id=? AND entity=? AND record_id=?)
      WHERE user_id=? AND op_id=? AND fingerprint=? AND state='pending'`).bind(owner, entity, id, ...auth),
    db.prepare("SELECT state,fingerprint,revision FROM sync_receipts WHERE user_id=? AND op_id=?").bind(owner, operationId),
    db.prepare("SELECT seq,entity,record_id,data FROM sync_records WHERE user_id=? AND entity=? AND record_id=?").bind(owner, entity, id)
  ]);
  const saved = receipt.results[0];
  if (saved.fingerprint !== fingerprint) return fail("operation_reused", 409);
  if (saved.state !== "applied") return json({ error: "conflict", operationId, current: current.results[0] ? toChange(current.results[0]) : null }, 409);
  return json({ operationId, version: saved.revision });
}
__name(push, "push");
async function sync(context, url) {
  const { db, account, method, path, read } = context;
  if (path !== "/api/v1/sync/pull" && path !== "/api/v1/sync/push") return;
  if (!account) return fail("unauthorized", 401);
  if (path.endsWith("/push") && method === "POST") return push(db, account, await read());
  if (path.endsWith("/pull") && method === "GET") {
    const include = url.searchParams.get("include");
    if (include !== null && include !== "extended" && include !== "community") return fail("invalid", 400);
    const cursor = url.searchParams.get("cursor") ?? "0";
    const limit = url.searchParams.get("limit") ?? "100";
    if (!/^\d+$/.test(cursor) || !whole(Number(cursor), 0, Number.MAX_SAFE_INTEGER) || !/^\d+$/.test(limit) || !whole(Number(limit), 1, 200)) return fail("invalid", 400);
    const { results } = await db.prepare("SELECT seq,entity,record_id,data FROM sync_records WHERE user_id=? AND seq>? AND (?=1 OR entity NOT IN ('workoutSet','nutritionEntry')) AND (?=1 OR entity<>'eventResult') ORDER BY seq LIMIT ?").bind(account.id, Number(cursor), include !== null ? 1 : 0, include === "community" ? 1 : 0, Number(limit) + 1).all();
    const changes = results.slice(0, Number(limit)).map(toChange);
    return json({ version: 2, cursor: changes.at(-1)?.version ?? Number(cursor), hasMore: results.length > Number(limit), changes });
  }
  return fail("missing", 404);
}
__name(sync, "sync");

// ../../iron-force/server/community.ts
async function community({ db, account, path, method, read }, url) {
  if (!path.startsWith("/api/v1/community/")) return;
  if (!account) return fail("unauthorized", 401);
  const user = account.id;
  if (path === "/api/v1/community/people" && method === "GET") {
    const query = text(url.searchParams.get("q"));
    if (query.length < 2 || query.length > 80) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT u.id,u.name,u.role FROM users u JOIN account_settings s ON s.user_id=u.id
      WHERE s.searchable=1 AND instr(lower(u.name),lower(?))>0 AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=u.id)
      ORDER BY u.name,u.id LIMIT 30`).bind(query).all();
    return json({ people: results });
  }
  const room = path.match(/^\/api\/v1\/community\/rooms\/([a-f0-9-]{36})\/posts$/)?.[1] ?? null;
  const allowedRoom = "EXISTS (SELECT 1 FROM rooms r WHERE r.id=? AND (r.owner_id=? OR EXISTS (SELECT 1 FROM room_members WHERE room_id=r.id AND user_id=?)))";
  if (room || path === "/api/v1/community/posts") {
    if (method === "GET") {
      const posts = db.prepare(`SELECT p.id,p.body,p.created_at,u.name author,(p.author_id=?) owned,
        (SELECT COUNT(*) FROM post_reactions WHERE post_id=p.id) reactions,
        EXISTS (SELECT 1 FROM post_reactions WHERE post_id=p.id AND user_id=?) reacted
        FROM community_posts p JOIN users u ON u.id=p.author_id
        WHERE p.room_id IS ? AND p.hidden_at IS NULL AND (? IS NULL OR ${allowedRoom}) ORDER BY p.created_at DESC,p.id LIMIT 50`).bind(user, user, room, room, room, user, user);
      if (!room) return json({ posts: (await posts.all()).results });
      const [access, feed] = await db.batch([db.prepare(`SELECT 1 WHERE ${allowedRoom}`).bind(room, user, user), posts]);
      return access.results.length ? json({ posts: feed.results }) : fail("missing", 404);
    }
    if (method === "POST") {
      const input = await read();
      const body = text(input.body);
      if (!body || body.length > 600) return fail("invalid", 400);
      const result = await db.prepare(`INSERT INTO community_posts (id,author_id,room_id,body,created_at)
        SELECT ?,?,?,?,? WHERE ? IS NULL OR ${allowedRoom}`).bind(crypto.randomUUID(), user, room, body, Date.now(), room, room, user, user).run();
      return result.meta.changes ? json({ ok: true }, 201) : fail("missing", 404);
    }
  }
  const post = path.match(/^\/api\/v1\/community\/posts\/([a-f0-9-]{36})(?:\/(reaction|report))?$/);
  if (post) {
    const [, id, action] = post;
    if (!action && method === "DELETE") {
      const removed = await db.prepare("DELETE FROM community_posts WHERE id=? AND author_id=?").bind(id, user).run();
      return removed.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
    if (action === "reaction" && ["PUT", "DELETE"].includes(method) || action === "report" && method === "POST") {
      const access = "SELECT 1 FROM community_posts p LEFT JOIN rooms r ON r.id=p.room_id WHERE p.id=? AND p.hidden_at IS NULL AND (p.room_id IS NULL OR r.owner_id=? OR EXISTS (SELECT 1 FROM room_members WHERE room_id=p.room_id AND user_id=?))";
      let statement;
      if (action === "report") {
        const reason = text((await read()).reason);
        if (!reason || reason.length > 240) return fail("invalid", 400);
        statement = db.prepare(`INSERT INTO post_reports (post_id,reporter_id,reason,created_at)
          SELECT ?,?,?,? WHERE EXISTS (${access}) ON CONFLICT DO NOTHING`).bind(id, user, reason, Date.now(), id, user, user);
      } else if (method === "PUT") {
        statement = db.prepare(`INSERT INTO post_reactions SELECT ?,? WHERE EXISTS (${access}) ON CONFLICT DO NOTHING`).bind(id, user, id, user, user);
      } else {
        statement = db.prepare(`DELETE FROM post_reactions WHERE post_id=? AND user_id=? AND EXISTS (${access})`).bind(id, user, id, user, user);
      }
      const [allowed] = await db.batch([db.prepare(access).bind(id, user, user), statement]);
      return allowed.results.length ? json({ ok: true }) : fail("missing", 404);
    }
  }
  const events = path.match(/^\/api\/v1\/community\/events\/(arena|eco)$/);
  if (events) {
    if (method === "GET") {
      const { results } = await db.prepare("SELECT e.id,e.title,e.description,e.event_day,EXISTS (SELECT 1 FROM event_entries WHERE event_id=e.id AND user_id=?) joined,(SELECT COUNT(*) FROM event_entries WHERE event_id=e.id) participants,(e.owner_id=?) owned FROM community_events e WHERE e.kind=? AND e.archived_at IS NULL ORDER BY e.event_day,e.id LIMIT 100").bind(user, user, events[1]).all();
      return json({ events: results });
    }
    if (method === "POST") {
      if (account.role !== "coach") return fail("role", 403);
      const input = await read();
      const title = text(input.title), description = text(input.description);
      if (!title || title.length > 120 || !description || description.length > 500 || !day(input.date)) return fail("invalid", 400);
      const eventId = crypto.randomUUID();
      await db.prepare("INSERT INTO community_events (id,owner_id,kind,title,description,event_day) VALUES (?,?,?,?,?,?)").bind(eventId, user, events[1], title, description, input.date).run();
      const followers = (await db.prepare("SELECT follower_id FROM social_follows WHERE followee_id=?").bind(user).all()).results;
      if (followers.length) await db.batch(followers.map((follower) => db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
        .bind(crypto.randomUUID(), follower.follower_id, user, "event", "event", eventId, Date.now())));
      return json({ ok: true }, 201);
    }
  }
  const entry = path.match(/^\/api\/v1\/community\/events\/([a-f0-9-]{36})\/entry$/);
  if (entry && ["PUT", "DELETE"].includes(method)) {
    if (method === "PUT") {
      const now = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const result = await db.prepare("INSERT INTO event_entries SELECT id,? FROM community_events WHERE id=? AND archived_at IS NULL AND event_day>=? ON CONFLICT DO NOTHING").bind(user, entry[1], now).run();
      if (!result.meta.changes) {
        const exists = await db.prepare("SELECT 1 FROM event_entries WHERE event_id=? AND user_id=?").bind(entry[1], user).first();
        if (!exists) return fail("missing", 404);
      }
    } else {
      const [verified] = await db.batch([
        db.prepare("SELECT 1 FROM event_results WHERE event_id=? AND user_id=? AND state='verified'").bind(entry[1], user),
        db.prepare(`DELETE FROM event_entries WHERE event_id=? AND user_id=? AND NOT EXISTS
          (SELECT 1 FROM event_results WHERE event_id=? AND user_id=? AND state='verified')`).bind(entry[1], user, entry[1], user)
      ]);
      if (verified.results.length) return fail("conflict", 409);
    }
    return json({ ok: true });
  }
  if (path === "/api/v1/community/eco-activities") {
    if (method === "GET") {
      const { results } = await db.prepare("SELECT id,activity,activity_day,minutes FROM eco_activities WHERE user_id=? ORDER BY activity_day DESC,id LIMIT 100").bind(user).all();
      return json({ activities: results });
    }
    if (method === "POST") {
      const input = await read();
      const activity = text(input.activity);
      if (!["walk", "cycle", "plogging", "volunteer"].includes(activity) || !day(input.date) || !whole(input.minutes, 1, 600)) return fail("invalid", 400);
      await db.prepare("INSERT INTO eco_activities VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), user, activity, input.date, input.minutes).run();
      return json({ ok: true }, 201);
    }
  }
  return fail("missing", 404);
}
__name(community, "community");

// ../../iron-force/server/admin.ts
async function totpStep(secret, code, now) {
  const base = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const chars = secret.replace(/=+$/, "").toUpperCase();
  if (!/^[A-Z2-7]{32,128}$/.test(chars) || !/^\d{6}$/.test(code)) return null;
  let bits = 0, buffer = 0;
  const bytes = [];
  for (const char of chars) {
    buffer = buffer << 5 | base.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push(buffer >> bits & 255);
    }
  }
  const key = await crypto.subtle.importKey("raw", Uint8Array.from(bytes), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const current = Math.floor(now / 3e4);
  for (const step of [current, current - 1, current + 1]) {
    const counter = new DataView(new ArrayBuffer(8));
    counter.setBigUint64(0, BigInt(step));
    const raw = new Uint8Array(await crypto.subtle.sign("HMAC", key, counter.buffer));
    const number = new DataView(raw.buffer).getUint32(raw[19] & 15) & 2147483647;
    const digits = String(number % 1e6).padStart(6, "0");
    let mismatch = 0;
    for (let i = 0; i < 6; i++) mismatch |= digits.charCodeAt(i) ^ code.charCodeAt(i);
    if (!mismatch) return step;
  }
  return null;
}
__name(totpStep, "totpStep");
async function admin({ db, account, path, method, read, tokenHash, adminUserId, totpSecret }) {
  if (!path.startsWith("/api/v1/admin/")) return;
  if (!account || !tokenHash || !adminUserId || !totpSecret || account.id !== adminUserId.trim()) return fail("missing", 404);
  const now = Date.now();
  const active2 = await db.prepare("SELECT 1 FROM admin_sessions WHERE session_hash=? AND expires_at>?").bind(tokenHash, now).first();
  if (path === "/api/v1/admin/status" && method === "GET") return json({ unlocked: !!active2 });
  if (path === "/api/v1/admin/unlock" && method === "POST") {
    const bucket = "totp:" + account.id;
    const budget = await db.prepare("INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,6) END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts").bind(bucket, now + 6e5, now, now).first();
    if ((budget?.attempts ?? 6) > 5) return fail("rate", 429);
    const step = await totpStep(totpSecret, text((await read()).code), now);
    if (step === null) return fail("credentials", 401);
    const consumed = await db.prepare("INSERT INTO admin_totp_steps VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET last_step=excluded.last_step WHERE last_step<excluded.last_step").bind(account.id, step).run();
    if (!consumed.meta.changes) return fail("credentials", 401);
    await db.prepare("INSERT INTO admin_sessions VALUES (?,?) ON CONFLICT(session_hash) DO UPDATE SET expires_at=excluded.expires_at").bind(tokenHash, now + 9e5).run();
    return json({ unlocked: true });
  }
  if (!active2) return fail("unauthorized", 401);
  if (path === "/api/v1/admin/overview" && method === "GET") {
    const [counts, reports, events, audit, accounts2] = await db.batch([
      db.prepare("SELECT (SELECT COUNT(*) FROM users) accounts,(SELECT COUNT(*) FROM rooms) rooms,(SELECT COUNT(*) FROM community_events WHERE archived_at IS NULL) events,(SELECT COUNT(*) FROM post_reports WHERE reviewed_at IS NULL) reports"),
      db.prepare("SELECT r.post_id,r.reason,r.created_at,p.body FROM post_reports r JOIN community_posts p ON p.id=r.post_id WHERE r.reviewed_at IS NULL AND p.hidden_at IS NULL ORDER BY r.created_at LIMIT 100"),
      db.prepare("SELECT id,title,kind,event_day FROM community_events WHERE archived_at IS NULL ORDER BY event_day LIMIT 100"),
      db.prepare("SELECT action,target_id,created_at FROM admin_audit ORDER BY created_at DESC LIMIT 30"),
      db.prepare("SELECT u.id,u.name,u.role,EXISTS(SELECT 1 FROM account_suspensions AS s WHERE s.user_id=u.id) suspended FROM users AS u WHERE u.id<>? ORDER BY u.name,u.id LIMIT 100").bind(account.id)
    ]);
    return json({ counts: counts.results[0], reports: reports.results, events: events.results, audit: audit.results, accounts: accounts2.results });
  }
  if (path === "/api/v1/admin/operations" && method === "GET") {
    const [reports, rooms, usage, socialReports] = await db.batch([
      db.prepare(`SELECT c.id,r.reason,c.body,r.created_at FROM comment_reports r
        JOIN community_comments c ON c.id=r.comment_id JOIN community_posts p ON p.id=c.post_id
        WHERE r.reviewed_at IS NULL AND c.hidden_at IS NULL AND p.hidden_at IS NULL ORDER BY r.created_at LIMIT 100`),
      db.prepare(`SELECT r.id,r.title,r.admission_paused,u.name owner,(SELECT COUNT(*) FROM room_members m WHERE m.room_id=r.id) members
        FROM rooms r JOIN users u ON u.id=r.owner_id ORDER BY r.title,r.id LIMIT 100`),
      db.prepare("SELECT attempts FROM auth_budget WHERE bucket='model:cloud' AND expires_at>?").bind(now),
      db.prepare(`SELECT r.id,r.target_type,r.target_id,r.category,r.reason,r.created_at,u.name reporter
        FROM social_reports r JOIN users u ON u.id=r.reporter_id WHERE r.reviewed_at IS NULL ORDER BY r.created_at LIMIT 100`)
    ]);
    return json({
      database: "ok",
      commentReports: reports.results,
      socialReports: socialReports.results,
      rooms: rooms.results,
      cloudCalls: Number(usage.results[0]?.attempts ?? 0)
    });
  }
  const admission = path.match(/^\/api\/v1\/admin\/rooms\/([a-f0-9-]{36})\/admission$/)?.[1];
  if (admission && method === "PUT") {
    const paused = (await read()).paused;
    if (typeof paused !== "boolean") return fail("invalid", 400);
    const value = paused ? 1 : 0;
    const [, , room] = await db.batch([
      db.prepare(`INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) SELECT ?,?,?,id,? FROM rooms WHERE id=? AND admission_paused<>?`).bind(crypto.randomUUID(), account.id, paused ? "pause_room_admission" : "open_room_admission", now, admission, value),
      db.prepare("UPDATE rooms SET admission_paused=? WHERE id=? AND admission_paused<>?").bind(value, admission, value),
      db.prepare("SELECT 1 FROM rooms WHERE id=?").bind(admission)
    ]);
    return room.results.length ? json({ ok: true }) : fail("missing", 404);
  }
  const comment = path.match(/^\/api\/v1\/admin\/comments\/([a-f0-9-]{36})$/)?.[1];
  if (comment && method === "PUT") {
    const decision = text((await read()).decision);
    if (decision !== "hide" && decision !== "dismiss") return fail("invalid", 400);
    const results = await db.batch([
      db.prepare(`INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) SELECT ?,?,?,?,? WHERE EXISTS
        (SELECT 1 FROM comment_reports WHERE comment_id=? AND reviewed_at IS NULL)`).bind(crypto.randomUUID(), account.id, decision === "hide" ? "hide_comment" : "dismiss_comment", comment, now, comment),
      ...decision === "hide" ? [db.prepare(`UPDATE community_comments SET hidden_at=? WHERE id=? AND hidden_at IS NULL
        AND EXISTS(SELECT 1 FROM comment_reports WHERE comment_id=? AND reviewed_at IS NULL)`).bind(now, comment, comment)] : [],
      db.prepare("UPDATE comment_reports SET reviewed_at=? WHERE comment_id=? AND reviewed_at IS NULL").bind(now, comment)
    ]);
    if (decision === "hide" && results.at(-1)?.meta.changes) {
      const authorRow = await db.prepare("SELECT author_id FROM community_comments WHERE id=?").bind(comment).first();
      if (authorRow) await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
        .bind(crypto.randomUUID(), authorRow.author_id, account.id, "moderation", "comment", comment, now).run();
    }
    return results.at(-1)?.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  const socialReport = path.match(/^\/api\/v1\/admin\/social-reports\/([a-f0-9-]{36})$/)?.[1];
  if (socialReport && method === "PUT") {
    const decision = text((await read()).decision);
    if (decision !== "hide" && decision !== "dismiss") return fail("invalid", 400);
    const report = await db.prepare("SELECT reporter_id,target_type,target_id FROM social_reports WHERE id=? AND reviewed_at IS NULL").bind(socialReport).first();
    if (!report) return fail("missing", 404);
    await db.batch([
      db.prepare("INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), account.id, decision === "hide" ? "hide_social_report" : "dismiss_social_report", socialReport, now),
      db.prepare("UPDATE social_reports SET reviewed_at=? WHERE id=?").bind(now, socialReport),
    ]);
    if (decision === "hide" && report.target_type === "profile") {
      await db.batch([
        db.prepare("INSERT INTO account_suspensions SELECT id,? FROM users WHERE id=? ON CONFLICT DO NOTHING").bind(now, report.target_id),
        db.prepare("DELETE FROM sessions WHERE user_id=?").bind(report.target_id),
        db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, report.target_id),
      ]);
      await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
        .bind(crypto.randomUUID(), report.target_id, account.id, "moderation", "profile", report.target_id, now).run();
    }
    if (decision === "hide" && report.target_type === "message") {
      await db.prepare("DELETE FROM social_messages WHERE id=?").bind(report.target_id).run();
    }
    await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
      .bind(crypto.randomUUID(), report.reporter_id, account.id, "moderation", "report", socialReport, now).run();
    return json({ ok: true });
  }
  if (path === "/api/v1/admin/support" && method === "GET") {
    const { results } = await db.prepare("SELECT id,subject,body,created_at FROM support_requests WHERE closed_at IS NULL ORDER BY created_at,id LIMIT 50").all();
    return json({ requests: results });
  }
  const ticket = path.match(/^\/api\/v1\/admin\/support\/([a-f0-9-]{36})$/)?.[1];
  if (ticket && method === "DELETE") {
    const [, closed] = await db.batch([
      db.prepare("INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) SELECT ?,?,'close_support',id,? FROM support_requests WHERE id=? AND closed_at IS NULL").bind(crypto.randomUUID(), account.id, now, ticket),
      db.prepare("UPDATE support_requests SET closed_at=? WHERE id=? AND closed_at IS NULL").bind(now, ticket)
    ]);
    return closed.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  const user = path.match(/^\/api\/v1\/admin\/accounts\/([a-f0-9-]{36})\/suspension$/)?.[1];
  if (user && ["PUT", "DELETE"].includes(method)) {
    if (user === account.id) return fail("role", 403);
    const suspend = method === "PUT";
    const statements = [
      db.prepare(
        suspend ? "INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) SELECT ?,?,?,id,? FROM users WHERE id=? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=users.id)" : "INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) SELECT ?,?,?,user_id,? FROM account_suspensions WHERE user_id=?"
      ).bind(crypto.randomUUID(), account.id, suspend ? "suspend_account" : "restore_account", now, user),
      suspend ? db.prepare("INSERT INTO account_suspensions SELECT id,? FROM users WHERE id=? ON CONFLICT DO NOTHING").bind(now, user) : db.prepare("DELETE FROM account_suspensions WHERE user_id=?").bind(user),
      ...suspend ? [
        db.prepare("DELETE FROM sessions WHERE user_id=?").bind(user),
        db.prepare("UPDATE mobile_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL").bind(now, user)
      ] : []
    ];
    const results = await db.batch(statements);
    return results[1].meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  const action = path.match(/^\/api\/v1\/admin\/(posts|events)\/([a-f0-9-]{36})$/);
  if (action && method === "DELETE") {
    const [, kind, id] = action;
    const visible = kind === "posts" ? "hidden_at" : "archived_at";
    const table = kind === "posts" ? "community_posts" : "community_events";
    const guard = kind === "posts" ? " AND EXISTS (SELECT 1 FROM post_reports WHERE post_id=? AND reviewed_at IS NULL)" : "";
    const parameters = kind === "posts" ? [id, id] : [id];
    const changes = await db.batch([
      db.prepare(`INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) SELECT ?,?,?,?,? FROM ${table} WHERE id=? AND ${visible} IS NULL${guard}`).bind(crypto.randomUUID(), account.id, kind === "posts" ? "hide_post" : "archive_event", id, now, ...parameters),
      db.prepare(`UPDATE ${table} SET ${visible}=? WHERE id=? AND ${visible} IS NULL${guard}`).bind(now, ...parameters),
      ...kind === "posts" ? [db.prepare("UPDATE post_reports SET reviewed_at=? WHERE post_id=? AND reviewed_at IS NULL").bind(now, id)] : []
    ]);
    if (kind === "posts" && changes[1].meta.changes) {
      const authorRow = await db.prepare("SELECT author_id FROM community_posts WHERE id=?").bind(id).first();
      if (authorRow) await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
        .bind(crypto.randomUUID(), authorRow.author_id, account.id, "moderation", "post", id, now).run();
    }
    return changes[1].meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  return fail("missing", 404);
}
__name(admin, "admin");

// ../../iron-force/worker.ts
var json2 = /* @__PURE__ */ __name((body, status = 200, headers = {}) => Response.json(body, {
  status,
  headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow", ...headers }
}), "json");
var fail2 = /* @__PURE__ */ __name((error, status) => json2({ error }, status), "fail");
var sessionCookie = /* @__PURE__ */ __name((token, duration, url) => `iron_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${duration}${["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol === "http:" ? "" : "; Secure"}`, "sessionCookie");
var field = /* @__PURE__ */ __name((body, key) => typeof body[key] === "string" ? body[key] : "", "field");
var maxAge = 7 * 86400;
async function webLogin(db, account, authorizedHash, tokenHash, url, status, adminUserId) {
  const newToken = hex(crypto.getRandomValues(new Uint8Array(32)));
  const [, createdSession] = await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?").bind(Date.now(), tokenHash),
    db.prepare("INSERT INTO sessions SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=?) AND EXISTS (SELECT 1 FROM users WHERE id=? AND password_hash=?)").bind(await digest(newToken), account.id, Date.now() + 1e3 * maxAge, account.id, account.id, authorizedHash)
  ]);
  if (!createdSession.meta.changes) return fail2("credentials", 401);
  return json2({ account: await accountFlags(db, account, adminUserId) }, status, { "Set-Cookie": sessionCookie(newToken, maxAge, url) });
}
var worker_default = {
  async fetch(request, { ASSETS, DB, IRON_ADMIN_USER_ID, IRON_ADMIN_TOTP_SECRET, IRON_TOTP_ENCRYPTION_KEY, IRON_AI_LOCAL_KEY, IRON_MODEL, AI, IRON_AI_DAILY_LIMIT, IRON_AI_MODELS, IRON_REQUIRE_VERIFIED_EMAIL, IRON_MAIL_API_KEY, IRON_MAIL_FROM, IRON_PUBLIC_ORIGIN, IRON_MAIL, IRON_GOOGLE, GOOGLE_WEB_CLIENT_ID, IRON_GEMINI, IRON_AI_GEMINI_TRIAL, IRON_AI_GEMINI_DAILY_LIMIT, IRON_AGE_POLICY, IRON_TEEN_AGE_RULES, IRON_JUNIOR }, execution) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
      if (/anatomy/i.test(path)) return new Response(null, { status: 410, headers: { "Cache-Control": "no-store" } });
      if (!path.startsWith("/api/")) return ASSETS ? ASSETS.fetch(request) : new Response(null, { status: 404 });
      const method = request.method;
      if (path === "/api/v1/health" && method === "GET") {
        try {
          await DB.prepare("SELECT 1 FROM users LIMIT 1").all();
          return json2({ status: "ok" });
        } catch {
          return json2({ status: "database_unavailable" }, 503);
        }
      }
      const googleWebConfigured = IRON_GOOGLE && typeof GOOGLE_WEB_CLIENT_ID === "string" &&
        /^[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(GOOGLE_WEB_CLIENT_ID) &&
        url.origin === linkOrigin({ origin: IRON_PUBLIC_ORIGIN });
      if (method === "GET" && path === "/api/v1/auth/google/web/config") {
        return json2({ clientId: googleWebConfigured ? GOOGLE_WEB_CLIENT_ID : null });
      }
      const googleRoute = method === "POST" && path.match(/^\/api\/v1\/auth\/google\/(web|mobile)\/(challenge|link|login)$/);
      const nativeGoogle = googleRoute && googleRoute[1] === "mobile";
      const nativeCredentials = /^\/api\/v1\/auth\/mobile\/(login|refresh|logout)$/.test(path);
      const emailCredentials = path.startsWith("/api/v1/auth/email/");
      const authorization = request.headers.get("Authorization");
      const origin = request.headers.get("Origin");
      const cookie = request.headers.get("Cookie");
      const secure = url.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      const nativeEmail = emailCredentials && origin === null && !cookie;
      if ((nativeCredentials || nativeEmail || nativeGoogle || authorization) && !secure) return fail2("transport", 403);
      if (nativeCredentials || nativeEmail || nativeGoogle || authorization) {
        if (origin !== null || cookie?.match(/(?:^|;\s*)iron_session=/)) return fail2("origin", 403);
      } else if (!["GET", "HEAD"].includes(method) && origin !== url.origin) return fail2("origin", 403);
      const token = cookie?.match(/(?:^|;\s*)iron_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      const tokenHash = token ? await digest(token) : null;
      async function body() {
        if (!request.headers.get("Content-Type")?.startsWith("application/json")) throw new TypeError("invalid body");
        const reader = request.body?.getReader();
        if (!reader) throw new TypeError("missing body");
        const decoder = new TextDecoder();
        let result = "";
        let length = 0;
        for (; ; ) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.byteLength;
          if (length > 8192) {
            await reader.cancel();
            throw new TypeError("body too large");
          }
          result += decoder.decode(chunk.value, { stream: true });
        }
        const parsed = JSON.parse(result + decoder.decode());
        if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") throw new TypeError("invalid body");
        return parsed;
      }
      __name(body, "body");
      const mail = { key: IRON_MAIL_API_KEY, sender: IRON_MAIL_FROM, origin: IRON_PUBLIC_ORIGIN, transport: IRON_MAIL };
      const requireVerified = IRON_REQUIRE_VERIFIED_EMAIL === "1";
      const requireAge = IRON_AGE_POLICY === "1";
      const juniorEnabled = IRON_JUNIOR === "1" && requireAge && requireVerified;
      if (method === "GET" && path === "/api/v1/ready") {
        try {
          await DB.batch([
            DB.prepare("SELECT 1 FROM support_requests LIMIT 1"),
            DB.prepare("SELECT 1 FROM sync_records LIMIT 1"),
            DB.prepare("SELECT 1 FROM mobile_sessions LIMIT 1"),
            DB.prepare("SELECT admission_paused FROM rooms LIMIT 1"),
            DB.prepare("SELECT 1 FROM comment_reports LIMIT 1"),
            DB.prepare("SELECT 1 FROM event_results LIMIT 1"),
            ...googleWebConfigured ? [
              DB.prepare("SELECT 1 FROM google_identities LIMIT 1"),
              DB.prepare("SELECT 1 FROM google_challenges LIMIT 1")
            ] : [],
            ...juniorEnabled ? [DB.prepare("SELECT 1 FROM junior_invitations LIMIT 1"), DB.prepare("SELECT 1 FROM junior_profiles LIMIT 1"), DB.prepare("SELECT 1 FROM junior_activity LIMIT 1"), DB.prepare("SELECT 1 FROM junior_groups LIMIT 1"), DB.prepare("SELECT 1 FROM junior_programs LIMIT 1")] : [],
            ...requireAge ? [DB.prepare("SELECT 1 FROM account_birth_dates LIMIT 1")] : []
          ]);
        } catch {
          return json2({ status: "database_unavailable" }, 503);
        }
        const ready = !requireVerified || await mailAvailable(mail);
        return json2({ status: ready ? "ready" : "configuration_required" }, ready ? 200 : 503);
      }
      if (method === "POST" && path.startsWith("/api/v1/auth/email/")) {
        const result = await accountPublic(DB, path, body, mail, (job) => execution.waitUntil(job), accountMailLocale(request.headers.get("Accept-Language")));
        if (result) return result;
      }
      if (nativeCredentials && method === "POST" && path.endsWith("/refresh")) return await mobileRefresh(DB, await body());
      if (nativeCredentials && method === "POST" && path.endsWith("/logout")) return await mobileLogout(DB, await body());
      if (method === "POST" && (path === "/api/v1/register" || path === "/api/v1/login" || nativeCredentials)) {
        if (authorization) return fail2("origin", 403);
        const input = await body();
        const now = Date.now();
        const register = path.endsWith("/register");
        if (register) {
          const ageError = registrationAgeError(input, requireAge, requireVerified ? IRON_TEEN_AGE_RULES : undefined, now);
          if (ageError) return fail2(ageError, ageError === "age_required" ? 400 : 403);
          const regSetting = await DB.prepare("SELECT value FROM admin_settings WHERE key='registration_open'").bind().first().catch(() => null);
          if (regSetting?.value === "0") return fail2("registration_closed", 403);
        }
        const email = field(input, "email").trim().toLowerCase();
        const password = field(input, "password");
        if (!validEmail(email) || !validPassword(password)) return fail2("invalid", 400);
        const windowMs = 15 * 60 * 1e3;
        const bucket = await digest((path.endsWith("/register") ? "/api/v1/register" : "/api/v1/login") + ":" + email);
        const [budget] = await DB.batch([
          DB.prepare(
            "INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,11) END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts"
          ).bind(bucket, now + windowMs, now, now),
          DB.prepare("DELETE FROM auth_budget WHERE expires_at<=?").bind(now)
        ]);
        if ((budget.results[0]?.attempts ?? 11) > 10) {
          return json2({ error: "rate" }, 429, { "Retry-After": "900" });
        }
        let account2;
        let authorizedHash;
        if (register) {
          const name = field(input, "name").trim();
          const role = field(input, "role");
          if (!name || name.length > 80 || role !== "athlete" && role !== "coach") return fail2("invalid", 400);
          if (requireVerified && !await mailAvailable(mail)) return fail2("unavailable", 503);
          const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
          account2 = { id: crypto.randomUUID(), email, name, role };
          const hash = await passwordHash(password, salt);
          authorizedHash = hash;
          const inserted = await DB.prepare("INSERT INTO users VALUES (?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING").bind(account2.id, email, name, hash, salt, role).run();
          if (!inserted.meta.changes) return fail2("account", 409);
          if (requireAge && ageOnDate(input.birthDate, now) !== null) {
            await DB.batch([
              DB.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?)").bind(account2.id, input.birthDate, "registration", now),
              DB.prepare("INSERT INTO account_age_changes(id,user_id,actor_id,kind,old_year,new_year,at) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), account2.id, account2.id, "set", null, Number(input.birthDate.slice(0, 4)), now)
            ]);
          }
          if (mailReady(mail)) execution.waitUntil(requestAccountLink(DB, email, "verify", mail, accountMailLocale(request.headers.get("Accept-Language"))).catch(() => console.error("Unable to issue registration verification")));
          if (requireVerified) return json2({ account: account2, verificationRequired: true }, 201);
        } else {
          const row = await DB.prepare("SELECT * FROM users WHERE email=? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=users.id) AND NOT EXISTS (SELECT 1 FROM admin_restrictions WHERE user_id=users.id AND expires_at>?)").bind(email, now).first();
          const hash = await passwordHash(password, row?.salt ?? "13d1bf502d1442b13d1bf502d1442b10");
          if (!row || !equal(hash, row.password_hash)) return fail2("credentials", 401);
          if (await tombstoned(DB, row.id)) { await hardDeleteAccount(DB, row.id).catch(() => null); return fail2("credentials", 401); }
          authorizedHash = row.password_hash;
          const { id, name, role } = row;
          account2 = { id, name, role, email };
        }
        if (requireVerified && !await verification(DB, account2.id)) return fail2("verification_required", 403);
        if (nativeCredentials) return await mobileLogin(DB, await accountFlags(DB, account2, IRON_ADMIN_USER_ID), field(input, "device").trim(), authorizedHash);
        return await webLogin(DB, account2, authorizedHash, tokenHash, url, register ? 201 : 200, IRON_ADMIN_USER_ID);
      }
      if (path === "/api/v1/logout" && method === "POST") {
        if (authorization) return fail2("origin", 403);
        if (tokenHash) await DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(tokenHash).run();
        return json2({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0, url) });
      }
      const account = authorization ? await mobileAccount(DB, authorization) : tokenHash && await DB.prepare(
        "SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=u.id) AND NOT EXISTS (SELECT 1 FROM admin_restrictions WHERE user_id=u.id AND expires_at>?)"
      ).bind(tokenHash, Date.now(), Date.now()).first();
      if (authorization && !account) return fail2("unauthorized", 401);
      if (requireVerified && account && !await verification(DB, account.id)) return fail2("verification_required", 403);
      if (account && await tombstoned(DB, account.id)) {
        await hardDeleteAccount(DB, account.id).catch(() => null);
        return json2({ error: "unauthorized" }, 401, { "Set-Cookie": "iron_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" });
      }
      if (googleRoute) {
        const [, platform, action] = googleRoute;
        if (!IRON_GOOGLE || (platform === "web" && !googleWebConfigured)) return fail2("unavailable", 503);
        if (platform === "web" && authorization) return fail2("origin", 403);
        if (action === "login" && authorization) return fail2("origin", 403);
        const input = await body();
        const purpose = action === "challenge" ? input.purpose : action;
        if (purpose !== "login" && purpose !== "link") return fail2("invalid", 400);
        if (purpose === "link" && (!account || !await verification(DB, account.id))) return fail2("unauthorized", 401);
        const linkedUser = purpose === "link" ? account.id : null;
        const now = Date.now();
        if (action === "challenge") {
          const bucket = "google:" + await digest(request.headers.get("CF-Connecting-IP") || "local");
          const budget = await DB.prepare(
            "INSERT INTO auth_budget VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN expires_at<=? THEN 1 ELSE MIN(attempts+1,13) END, expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END RETURNING attempts"
          ).bind(bucket, now + 600000, now, now).first();
          if (!budget || budget.attempts > 12) return json2({ error: "rate" }, 429, { "Retry-After": "600" });
          const nonce = hex(crypto.getRandomValues(new Uint8Array(32)));
          await DB.batch([
            DB.prepare("DELETE FROM google_challenges WHERE expires_at<=?").bind(now),
            DB.prepare("INSERT INTO google_challenges VALUES (?,?,?,?,?)").bind(await digest(nonce), platform, purpose, linkedUser, now + 300000)
          ]);
          return json2({ nonce, expiresIn: 300 });
        }
        const { nonce, credential } = input;
        if (typeof nonce !== "string" || !/^[a-f0-9]{64}$/.test(nonce) || typeof credential !== "string" || !credential) return fail2("invalid", 400);
        if (purpose === "link" && !validPassword(input.password)) return fail2("invalid", 400);
        const device = field(input, "device").trim();
        if (purpose === "login" && platform === "mobile" && (!device || device.length > 80)) return fail2("invalid", 400);
        const challenge = await DB.prepare(
          "DELETE FROM google_challenges WHERE nonce_hash=? AND platform=? AND purpose=? AND user_id IS ? AND expires_at>? RETURNING nonce_hash"
        ).bind(await digest(nonce), platform, purpose, linkedUser, now).first();
        if (!challenge) return fail2("invalid_challenge", 400);
        let assertion;
        try {
          assertion = await IRON_GOOGLE.fetch(new Request("https://iron-google.internal/verify", {
            method: "POST",
            body: JSON.stringify({ nonce, token: credential, platform }),
            headers: { "Content-Type": "application/json" },
            signal: AbortSignal.timeout(5000)
          }));
        } catch {
          return fail2("unavailable", 503);
        }
        if (assertion.status >= 500) return fail2("unavailable", 503);
        if (!assertion.ok) return fail2("credentials", 401);
        const identity = await assertion.json();
        if (typeof identity.subject !== "string" || !identity.subject || identity.subject.length > 255) return fail2("credentials", 401);
        if (purpose === "link") {
          if (!identity.authoritativeEmail || identity.email !== account.email) return fail2("credentials", 401);
          const current = await DB.prepare("SELECT salt,password_hash FROM users WHERE id=?").bind(linkedUser).first();
          if (!current || !equal(await passwordHash(input.password, current.salt), current.password_hash)) return fail2("credentials", 401);
          const linked = await DB.prepare(`INSERT INTO google_identities(subject,user_id,linked_at)
            SELECT ?,u.id,? FROM users u WHERE u.id=? AND u.password_hash=? AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=u.id)
            ON CONFLICT DO NOTHING`).bind(identity.subject, now, linkedUser, current.password_hash).run();
          if (!linked.meta.changes) {
            const same = await DB.prepare("SELECT 1 FROM google_identities WHERE user_id=? AND subject=?").bind(linkedUser, identity.subject).first();
            if (!same) return fail2("identity_conflict", 409);
          }
          return json2({ ok: true });
        }
        const row = await DB.prepare(`SELECT u.id,u.name,u.email,u.role,u.password_hash FROM google_identities g
          JOIN users u ON u.id=g.user_id JOIN account_settings a ON a.user_id=u.id
          WHERE g.subject=? AND a.email_verified_at IS NOT NULL
          AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=u.id)`).bind(identity.subject).first();
        if (!row) return fail2("credentials", 401);
        if (await tombstoned(DB, row.id)) { await hardDeleteAccount(DB, row.id).catch(() => null); return fail2("credentials", 401); }
        const { password_hash: authorizedHash, ...linkedAccount } = row;
        if (platform === "mobile") return await mobileLogin(DB, await accountFlags(DB, linkedAccount, IRON_ADMIN_USER_ID), device, authorizedHash);
        return await webLogin(DB, linkedAccount, authorizedHash, tokenHash, url, 200, IRON_ADMIN_USER_ID);
      }
      if (path === "/api/v1/auth/devices" || path.startsWith("/api/v1/auth/devices/")) {
        return account ? await mobileDevices(DB, account, path, method) : fail2("unauthorized", 401);
      }
      if (account && (path === "/api/v1/account/age" && method === "GET")) {
        const a = await accountAge(DB, account.id);
        return json2({ category: a.category, isMinor: a.isMinor, ageUnknown: a.ageUnknown, birthDateSet: !!a.birthDate, age: a.age });
      }
      if (account && path === "/api/v1/account/birth-date" && method === "POST") {
        const input = await body();
        const now = Date.now();
        const ageError = registrationAgeError({ birthDate: input?.birthDate, jurisdiction: input?.jurisdiction, role: account.role }, true, requireVerified ? IRON_TEEN_AGE_RULES : undefined, now);
        if (ageError) return fail2(ageError, ageError === "age_required" ? 400 : 403);
        const existing = await DB.prepare("SELECT birth_date FROM account_birth_dates WHERE user_id=?").bind(account.id).first();
        if (existing?.birth_date === input.birthDate) return json2({ ok: true, correction: false });
        if (existing?.birth_date && input?.confirmCorrection !== true) return fail2("correction_confirmation_required", 409);
        const kind = existing?.birth_date ? "correction" : "set";
        await DB.batch([
          DB.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET birth_date=excluded.birth_date,source=excluded.source,updated_at=excluded.updated_at").bind(account.id, input.birthDate, kind === "correction" ? "correction" : "backfill", now),
          DB.prepare("INSERT INTO account_age_changes(id,user_id,actor_id,kind,old_year,new_year,at) VALUES (?,?,?,?,?,?,?)").bind(crypto.randomUUID(), account.id, account.id, kind, existing?.birth_date ? Number(existing.birth_date.slice(0, 4)) : null, Number(input.birthDate.slice(0, 4)), now)
        ]);
        const a = await accountAge(DB, account.id, now);
        return json2({ ok: true, correction: kind === "correction", category: a.category, birthDateSet: true });
      }
      let effectiveCloudAI = AI, effectiveAiLimit = IRON_AI_DAILY_LIMIT;
      try {
        const [aiCfg, settingsRows, flagRows] = await DB.batch([
          DB.prepare("SELECT key,value FROM admin_ai_config"),
          DB.prepare("SELECT key,value FROM admin_settings"),
          DB.prepare("SELECT module,maintenance FROM admin_module_flags WHERE maintenance=1"),
        ]);
        const aiMap = Object.fromEntries((aiCfg.results ?? []).map((x) => [x.key, x.value]));
        if (aiMap.cloud_enabled === "0") effectiveCloudAI = null;
        if (aiMap.daily_limit !== undefined && /^\d+$/.test(aiMap.daily_limit)) effectiveAiLimit = aiMap.daily_limit;
        const setMap = Object.fromEntries((settingsRows.results ?? []).map((x) => [x.key, x.value]));
        const isAdminish = !!account && ((IRON_ADMIN_USER_ID && account.id === IRON_ADMIN_USER_ID.trim()) || !!(await DB.prepare("SELECT 1 FROM admin_grants WHERE user_id=? AND revoked_at IS NULL AND suspended_at IS NULL").bind(account.id).first().catch(() => DB.prepare("SELECT 1 FROM admin_grants WHERE user_id=? AND revoked_at IS NULL").bind(account.id).first().catch(() => null))));
        if (!isAdminish && path.startsWith("/api/v1/") && !path.startsWith("/api/v1/admin/") && !["/api/v1/health", "/api/v1/ready"].includes(path)) {
          if (setMap.maintenance_global === "1") return fail2("maintenance", 503);
          const modulePrefixes = { social: "/api/v1/social/", arena: "/api/v1/arena/", eco: "/api/v1/eco/", coach: "/api/v1/coach/", room: "/api/v1/room-center/", junior: "/api/v1/junior/", ai: "/api/v1/ai/" };
          for (const row of flagRows.results ?? []) {
            const prefix = modulePrefixes[row.module];
            if (prefix && path.startsWith(prefix)) return fail2("module_maintenance", 503);
          }
        }
      } catch {}
      const context = { db: DB, account: account || null, path, method, read: body, tokenHash, authorization, adminUserId: IRON_ADMIN_USER_ID, totpSecret: IRON_ADMIN_TOTP_SECRET, totpEncryptionKey: IRON_TOTP_ENCRYPTION_KEY, localModelKey: IRON_AI_LOCAL_KEY, modelGateway: IRON_MODEL, cloudAI: effectiveCloudAI, cloudAIDailyLimit: effectiveAiLimit, aiModels: IRON_AI_MODELS, geminiTrial: !requireAge && IRON_AI_GEMINI_TRIAL === "1" ? IRON_GEMINI : null, geminiDailyLimit: IRON_AI_GEMINI_DAILY_LIMIT, mail };
      const juniorResponse = await juniorRoute(context, { enabled: juniorEnabled, required: requireAge });
      if (juniorResponse) return juniorResponse;
      const moduleResponse = await accounts(context) ?? catalog(url, method) ?? await sync(context, url) ?? await diary(context, url) ?? await willCabinet(context, url) ?? await level(context) ?? await training(context) ?? await ironAi(context) ?? await roomOperations(context) ?? await communityInteraction(context) ?? await socialRoute(context, url) ?? await arenaRoute(context, url) ?? await ecoRoute(context, url) ?? await roomCenterRoute(context, url) ?? await coachRoute(context, url) ?? await community(context, url) ?? await adminCenterRoute(context, url) ?? await admin(context);
      if (moduleResponse) return moduleResponse;
      if (path === "/api/v1/me" && method === "GET") return json2({ account: account ? await accountFlags(DB, account, IRON_ADMIN_USER_ID) : null });
      if (path === "/api/v1/workouts" && ["GET", "POST"].includes(method)) {
        if (!account) return fail2("unauthorized", 401);
        if (method === "GET") {
          const [history, totals] = await DB.batch([
            DB.prepare(`SELECT w.id,w.title,w.minutes,w.completed_on,w.rpe,w.notes,r.seq syncVersion
              FROM workouts w JOIN sync_records r ON r.user_id=w.user_id AND r.entity='workout' AND r.record_id=w.id
              WHERE w.user_id=? ORDER BY w.completed_on DESC,w.created_at DESC LIMIT 100`).bind(account.id),
            DB.prepare("SELECT COUNT(*) sessions,COALESCE(SUM(minutes),0) minutes FROM workouts WHERE user_id=?").bind(account.id)
          ]);
          return json2({ workouts: history.results, summary: totals.results[0] });
        }
        const input = await body();
        const title = field(input, "title").trim();
        const day2 = field(input, "date");
        const minutes = input.minutes;
        if (!title || title.length > 120 || typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < 1 || minutes > 600 || !/^\d{4}-\d{2}-\d{2}$/.test(day2) || !Number.isFinite(Date.parse(day2)) || new Date(day2).toISOString().slice(0, 10) !== day2) return fail2("invalid", 400);
        const rpe = input.rpe === null || input.rpe === undefined ? null : input.rpe;
        const notes = typeof input.notes === "string" && input.notes.length <= 500 ? input.notes || null : null;
        if (rpe !== null && (!Number.isInteger(rpe) || rpe < 1 || rpe > 10)) return fail2("invalid", 400);
        if (input.notes !== undefined && input.notes !== null && typeof input.notes !== "string") return fail2("invalid", 400);
        const wantedId = typeof input.id === "string" && /^[a-f0-9-]{36}$/.test(input.id) ? input.id : crypto.randomUUID();
        let sourceId = null;
        if (typeof input.sourceId === "string" && /^[a-f0-9-]{36}$/.test(input.sourceId)) {
          const linked = await DB.prepare("SELECT 1 FROM training_plans WHERE id=? AND owner_id=? UNION ALL SELECT 1 FROM plan_assignments WHERE id=? AND athlete_id=? UNION ALL SELECT 1 FROM ai_programs WHERE id=? AND user_id=? LIMIT 1").bind(input.sourceId, account.id, input.sourceId, account.id, input.sourceId, account.id).first();
          if (!linked) return fail2("missing", 404);
          sourceId = input.sourceId;
        }
        let created = null;
        try {
          created = await DB.prepare("INSERT INTO workouts (id,user_id,title,minutes,completed_on,created_at,rpe,notes,source_id) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING RETURNING id,title,minutes,completed_on,rpe,notes").bind(wantedId, account.id, title, minutes, day2, Date.now(), rpe, notes, sourceId).first();
        } catch {
          created = null;
        }
        if (created) {
          if (sourceId && rpe !== null) {
            const prog = await DB.prepare("SELECT plan_json FROM ai_programs WHERE id=? AND user_id=? AND status='active'").bind(sourceId, account.id).first().catch(() => null);
            if (prog) {
              try {
                const plan = JSON.parse(prog.plan_json);
                const action = rpe >= 8 ? "deload_next" : rpe <= 4 ? "progress_next" : "hold";
                plan.adjustments = [...(plan.adjustments ?? []), { date: day2, exertion: rpe, fatigue: 0, action }];
                await DB.prepare("UPDATE ai_programs SET plan_json=? WHERE id=? AND user_id=?").bind(JSON.stringify(plan), sourceId, account.id).run();
              } catch {}
            }
          }
          return json2({ workout: created }, 201);
        }
        const existing = await DB.prepare("SELECT id,title,minutes,completed_on,rpe,notes FROM workouts WHERE id=? AND user_id=?").bind(wantedId, account.id).first();
        if (existing) return json2({ workout: existing });
        if (sourceId) {
          const sameDay = await DB.prepare("SELECT id,title,minutes,completed_on,rpe,notes FROM workouts WHERE user_id=? AND source_id=? AND completed_on=?").bind(account.id, sourceId, day2).first();
          if (sameDay) return json2({ workout: sameDay });
        }
        return fail2("conflict", 409);
      }
      if (path === "/api/v1/coach/profile" && ["GET", "PUT"].includes(method)) {
        if (!account) return fail2("unauthorized", 401);
        if (account.role !== "coach") return fail2("role", 403);
        if (method === "GET") {
          const [data, record] = await DB.batch([
            DB.prepare("SELECT specialty,bio FROM coach_profiles WHERE user_id=?").bind(account.id),
            DB.prepare("SELECT seq FROM sync_records WHERE user_id=? AND entity='coachProfile' AND record_id=?").bind(account.id, account.id)
          ]);
          const version = record.results[0];
          return json2({ profile: data.results[0] ?? { specialty: "", bio: "" }, syncVersion: version?.seq ?? 0 });
        }
        const input = await body();
        if (typeof input.specialty !== "string" || typeof input.bio !== "string") return fail2("invalid", 400);
        const specialty = input.specialty.trim();
        const bio = input.bio.trim();
        if (specialty.length > 100 || bio.length > 500) return fail2("invalid", 400);
        await DB.prepare("INSERT INTO coach_profiles VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET specialty=excluded.specialty,bio=excluded.bio").bind(account.id, specialty, bio).run();
        return json2({ profile: { specialty, bio } });
      }
      if (path === "/api/v1/rooms" && ["GET", "POST"].includes(method)) {
        if (!account) return fail2("unauthorized", 401);
        if (method === "GET") {
          const { results } = await DB.prepare(
            "SELECT r.id,r.title,r.description,r.accent,(r.owner_id=?) AS owned,CASE WHEN r.owner_id=? THEN r.invite END AS invite FROM rooms r WHERE r.owner_id=? OR EXISTS (SELECT 1 FROM room_members m WHERE m.room_id=r.id AND m.user_id=?) ORDER BY r.title"
          ).bind(account.id, account.id, account.id, account.id).all();
          return json2({ rooms: results });
        }
        if (account.role !== "coach") return fail2("role", 403);
        const input = await body();
        const title = field(input, "title").trim();
        const description = field(input, "description").trim();
        const accent = input.accent === void 0 ? "orange" : input.accent;
        if (!title || title.length > 80 || description.length > 500 || accent !== "orange" && accent !== "green" && accent !== "blue") return fail2("invalid", 400);
        const id = crypto.randomUUID();
        const invite = hex(crypto.getRandomValues(new Uint8Array(16)));
        await DB.prepare("INSERT INTO rooms (id,owner_id,title,description,invite,accent) VALUES (?,?,?,?,?,?)").bind(id, account.id, title, description, invite, accent).run();
        return json2({ room: { id, title, description, accent, owned: 1, invite } }, 201);
      }
      if (path === "/api/v1/rooms/join" && method === "POST") {
        if (!account) return fail2("unauthorized", 401);
        const input = await body();
        const invite = field(input, "invite").trim().toLowerCase();
        if (!/^[a-f0-9]{32}$/.test(invite)) return fail2("invalid", 400);
        const [room] = await DB.batch([
          DB.prepare("SELECT id FROM rooms WHERE invite=? AND admission_paused=0 AND NOT EXISTS (SELECT 1 FROM room_blocks b WHERE b.room_id=rooms.id AND b.user_id=?) AND NOT EXISTS (SELECT 1 FROM room_center_profiles p WHERE p.room_id=rooms.id AND p.access_mode<>'private') AND NOT EXISTS (SELECT 1 FROM coach_room_meta m WHERE m.room_id=rooms.id AND m.archived=1)").bind(invite, account.id),
          DB.prepare("INSERT INTO room_members SELECT id,? FROM rooms WHERE invite=? AND admission_paused=0 AND owner_id<>? AND NOT EXISTS (SELECT 1 FROM room_blocks b WHERE b.room_id=rooms.id AND b.user_id=?) AND NOT EXISTS (SELECT 1 FROM room_center_profiles p WHERE p.room_id=rooms.id AND p.access_mode<>'private') AND NOT EXISTS (SELECT 1 FROM coach_room_meta m WHERE m.room_id=rooms.id AND m.archived=1) ON CONFLICT DO NOTHING").bind(account.id, invite, account.id, account.id)
        ]);
        return room.results.length ? json2(room.results[0]) : fail2("missing", 404);
      }
      const roomMember = path.match(/^\/api\/v1\/rooms\/([a-f0-9-]{36})\/members\/(self|[a-f0-9-]{36})$/);
      if (roomMember && method === "DELETE") {
        if (!account) return fail2("unauthorized", 401);
        const [, room, member] = roomMember;
        const self = member === "self" || member === account.id;
        const result = await DB.prepare(
          "DELETE FROM room_members WHERE room_id=? AND user_id=? AND (?=1 OR EXISTS (SELECT 1 FROM rooms WHERE id=? AND owner_id=?))"
        ).bind(room, self ? account.id : member, self ? 1 : 0, room, account.id).run();
        return result.meta.changes ? json2({ ok: true }) : fail2("missing", 404);
      }
      if (path === "/api/v1/habits" && ["GET", "POST"].includes(method)) {
        if (!account) return fail2("unauthorized", 401);
        if (account.role !== "athlete") return fail2("role", 403);
        if (method === "GET") {
          const day2 = url.searchParams.get("day") ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(day2) || !Number.isFinite(Date.parse(day2)) || new Date(day2).toISOString().slice(0, 10) !== day2) return fail2("invalid", 400);
          const { results } = await DB.prepare(
            "SELECT h.id,h.title,COALESCE((SELECT json_group_array(d.day) FROM habit_days d WHERE d.habit_id=h.id),'[]') AS days, v.seq syncVersion, COALESCE(dv.seq,0) daySyncVersion FROM habits h JOIN sync_records v ON v.user_id=h.user_id AND v.entity='habit' AND v.record_id=h.id LEFT JOIN sync_records dv ON dv.user_id=h.user_id AND dv.entity='habitDay' AND dv.record_id=h.id||':'||? WHERE h.user_id=? ORDER BY h.created_at,h.id"
          ).bind(day2, account.id).all();
          return json2({ habits: results.map((habit2) => ({ ...habit2, days: JSON.parse(habit2.days) })) });
        }
        const input = await body();
        const title = field(input, "title").trim();
        if (!title || title.length > 70) return fail2("invalid", 400);
        const id = crypto.randomUUID();
        await DB.prepare("INSERT INTO habits (id,user_id,title,created_at) VALUES (?,?,?,?)").bind(id, account.id, title, Date.now()).run();
        return json2({ habit: { id, title, days: [] } }, 201);
      }
      const habit = path.match(/^\/api\/v1\/habits\/([a-f0-9-]{36})(?:\/days\/(\d{4}-\d{2}-\d{2}))?$/);
      if (habit && (method === "DELETE" || method === "PUT" && habit[2])) {
        if (!account) return fail2("unauthorized", 401);
        if (account.role !== "athlete") return fail2("role", 403);
        const [, id, day2] = habit;
        if (!day2) {
          const removed = await DB.prepare("DELETE FROM habits WHERE id=? AND user_id=?").bind(id, account.id).run();
          return removed.meta.changes ? json2({ ok: true }) : fail2("missing", 404);
        }
        if (!Number.isFinite(Date.parse(day2)) || new Date(day2).toISOString().slice(0, 10) !== day2) return fail2("invalid", 400);
        const [owner] = await DB.batch([
          DB.prepare("SELECT 1 FROM habits WHERE id=? AND user_id=?").bind(id, account.id),
          method === "PUT" ? DB.prepare("INSERT INTO habit_days SELECT id,? FROM habits WHERE id=? AND user_id=? ON CONFLICT DO NOTHING").bind(day2, id, account.id) : DB.prepare("DELETE FROM habit_days WHERE day=? AND habit_id IN (SELECT id FROM habits WHERE id=? AND user_id=?)").bind(day2, id, account.id)
        ]);
        return owner.results.length ? json2({ ok: true }) : fail2("missing", 404);
      }
      const workout = path.match(/^\/api\/v1\/workouts\/([a-f0-9-]{36})$/);
      if (workout && method === "DELETE") {
        if (!account) return fail2("unauthorized", 401);
        const result = await DB.prepare("DELETE FROM workouts WHERE id=? AND user_id=?").bind(workout[1], account.id).run();
        return result.meta.changes ? json2({ ok: true }) : fail2("missing", 404);
      }
      return fail2("missing", 404);
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof TypeError && /body/.test(error.message)) return fail2("invalid", 400);
      console.error("IRON FORCE API request failed");
      return fail2("server", 500);
    }
  }
};
export {
  worker_default as default
};
//# sourceMappingURL=worker.js.map

