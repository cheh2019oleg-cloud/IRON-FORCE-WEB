import { accountMailLocale, accountMailMessage } from "./mail/account-message.mjs";
import { juniorRoute, registrationAgeError } from "./junior.mjs";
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
    AND NOT EXISTS(SELECT 1 FROM account_suspensions WHERE user_id=u.id)`).bind(await digest(token), Date.now(), Date.now()).first();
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
      WHERE refresh_hash=? AND ${active} RETURNING id,expires_at`).bind(await digest(access), await digest(refresh), now + accessSeconds * 1e3, now, hash, now)
  ]);
  const row = next.results[0];
  if (!row) return fail("credentials", 401);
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
  anatomy: ["\u0410\u043D\u0430\u0442\u043E\u043C\u0456\u044F \u0440\u0443\u0445\u0443 \u0442\u0430 \u0440\u043E\u0431\u043E\u0442\u0430 \u043C\u2019\u044F\u0437\u0456\u0432 \u0443 \u0432\u043F\u0440\u0430\u0432\u0430\u0445.", "The anatomy of movement and muscle engagement.", "\u0410\u043D\u0430\u0442\u043E\u043C\u0438\u044F \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F \u0438 \u0440\u0430\u0431\u043E\u0442\u0430 \u043C\u044B\u0448\u0446 \u0432 \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u044F\u0445.", "\u63A2\u7D22\u52D5\u4F5C\u89E3\u5256\u8207\u8A13\u7DF4\u4E2D\u7684\u808C\u8089\u904B\u4F5C\u3002"],
  log: ["\u0417\u0430\u043F\u0438\u0441\u0443\u0439 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u0442\u0430 \u0432\u0456\u0434\u0441\u0442\u0435\u0436\u0443\u0439 \u0457\u0445 \u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C.", "Log your workouts and track training time.", "\u0417\u0430\u043F\u0438\u0441\u044B\u0432\u0430\u0439 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0438 \u043E\u0442\u0441\u043B\u0435\u0436\u0438\u0432\u0430\u0439 \u0438\u0445 \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C.", "\u8A18\u9304\u8A13\u7DF4\u4E26\u8FFD\u8E64\u904B\u52D5\u6642\u9593\u3002"],
  coachText: ["\u0420\u043E\u0431\u043E\u0447\u0438\u0439 \u043F\u0440\u043E\u0441\u0442\u0456\u0440 \u0434\u043B\u044F \u0432\u0435\u0434\u0435\u043D\u043D\u044F \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0456\u0432 \u0456 \u043F\u0440\u043E\u0433\u0440\u0430\u043C.", "A workspace for managing athletes and programs.", "\u0420\u0430\u0431\u043E\u0447\u0435\u0435 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u043E \u0434\u043B\u044F \u0432\u0435\u0434\u0435\u043D\u0438\u044F \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u043E\u0432 \u0438 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u043C.", "\u7BA1\u7406\u904B\u52D5\u54E1\u8207\u8A13\u7DF4\u8A08\u756B\u7684\u5DE5\u4F5C\u5340\u3002"],
  room: ["\u041F\u0440\u0438\u0432\u0430\u0442\u043D\u0456 \u0442\u0440\u0435\u043D\u0435\u0440\u0441\u044C\u043A\u0456 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442\u0438.", "Private coaching communities.", "\u0417\u0430\u043A\u0440\u044B\u0442\u044B\u0435 \u0441\u043E\u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0430 \u0442\u0440\u0435\u043D\u0435\u0440\u043E\u0432.", "\u79C1\u4EBA\u6559\u7DF4\u793E\u7FA4\u3002"],
  social: ["\u0417\u0432\u2019\u044F\u0437\u043A\u0438 \u0442\u0430 \u043E\u0431\u043C\u0456\u043D \u0434\u043E\u0441\u0432\u0456\u0434\u043E\u043C \u043C\u0456\u0436 \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0430\u043C\u0438.", "Connections and knowledge sharing between athletes.", "\u0421\u0432\u044F\u0437\u0438 \u0438 \u043E\u0431\u043C\u0435\u043D \u043E\u043F\u044B\u0442\u043E\u043C \u043C\u0435\u0436\u0434\u0443 \u0441\u043F\u043E\u0440\u0442\u0441\u043C\u0435\u043D\u0430\u043C\u0438.", "\u904B\u52D5\u54E1\u4E4B\u9593\u7684\u4EA4\u6D41\u8207\u7D93\u9A57\u5206\u4EAB\u3002"],
  arenaText: ["\u041F\u043E\u0434\u0456\u0457 \u0442\u0430 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0432\u0438\u043A\u043B\u0438\u043A\u0438.", "Sporting events and challenges.", "\u0421\u043E\u0431\u044B\u0442\u0438\u044F \u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u0432\u044B\u0437\u043E\u0432\u044B.", "\u9AD4\u80B2\u6D3B\u52D5\u8207\u6311\u6230\u3002"],
  ecoText: ["\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0456\u043D\u0456\u0446\u0456\u0430\u0442\u0438\u0432\u0438 \u0434\u043B\u044F \u0434\u043E\u0432\u043A\u0456\u043B\u043B\u044F.", "Sports initiatives for the environment.", "\u0421\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u044B \u0434\u043B\u044F \u043E\u043A\u0440\u0443\u0436\u0430\u044E\u0449\u0435\u0439 \u0441\u0440\u0435\u0434\u044B.", "\u7D50\u5408\u904B\u52D5\u8207\u74B0\u5883\u4FDD\u8B77\u7684\u5021\u8B70\u3002"],
  zero: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u0431\u0435\u0437 \u043E\u0431\u043B\u0430\u0434\u043D\u0430\u043D\u043D\u044F.", "Training without equipment.", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u0431\u0435\u0437 \u043E\u0431\u043E\u0440\u0443\u0434\u043E\u0432\u0430\u043D\u0438\u044F.", "\u7121\u5668\u6750\u8A13\u7DF4\u3002"],
  will: ["\u0414\u0438\u0441\u0446\u0438\u043F\u043B\u0456\u043D\u0430 \u0442\u0430 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0456 \u0437\u0432\u0438\u0447\u043A\u0438.", "Discipline and sporting habits.", "\u0414\u0438\u0441\u0446\u0438\u043F\u043B\u0438\u043D\u0430 \u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u0435 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438.", "\u57F9\u990A\u81EA\u5F8B\u8207\u904B\u52D5\u7FD2\u6163\u3002"],
  android: ["Android-\u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043E\u043A \u0440\u043E\u0437\u0440\u043E\u0431\u043B\u044F\u0454\u0442\u044C\u0441\u044F \u043E\u043A\u0440\u0435\u043C\u043E.", "The Android app is being developed separately.", "Android-\u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0440\u0430\u0437\u0440\u0430\u0431\u0430\u0442\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E.", "Android \u61C9\u7528\u7A0B\u5F0F\u6B63\u5728\u7368\u7ACB\u958B\u767C\u3002"],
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
  anatomyAlt: ["\u041F\u043E\u0432\u043D\u043E\u0444\u0456\u0433\u0443\u0440\u043D\u0430 \u0430\u043D\u0430\u0442\u043E\u043C\u0456\u0447\u043D\u0430 \u0441\u043A\u0443\u043B\u044C\u043F\u0442\u0443\u0440\u0430 \u0437 \u0432\u0438\u0434\u0456\u043B\u0435\u043D\u0438\u043C\u0438 \u0433\u0440\u0443\u043F\u0430\u043C\u0438 \u043C\u2019\u044F\u0437\u0456\u0432.", "Full-body anatomy sculpture with highlighted muscle groups.", "\u041F\u043E\u043B\u043D\u043E\u0444\u0438\u0433\u0443\u0440\u043D\u0430\u044F \u0430\u043D\u0430\u0442\u043E\u043C\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u0441\u043A\u0443\u043B\u044C\u043F\u0442\u0443\u0440\u0430 \u0441 \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u043C\u0438 \u0433\u0440\u0443\u043F\u043F\u0430\u043C\u0438 \u043C\u044B\u0448\u0446.", "\u6A19\u793A\u808C\u7FA4\u7684\u5168\u8EAB\u89E3\u5256\u96D5\u5851\u3002"],
  anatomyConcept: ["\u041A\u043E\u043D\u0446\u0435\u043F\u0442 \u0432\u0456\u0437\u0443\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u0457", "Visualization concept", "\u041A\u043E\u043D\u0446\u0435\u043F\u0442 \u0432\u0438\u0437\u0443\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438", "\u8996\u89BA\u6982\u5FF5"],
  athleteDetail: ["\u0412\u0435\u0434\u0456\u0442\u044C \u0436\u0443\u0440\u043D\u0430\u043B \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C \u0456 \u043F\u0435\u0440\u0435\u0433\u043B\u044F\u0434\u0430\u0439\u0442\u0435 \u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0442\u0430 \u0434\u0438\u043D\u0430\u043C\u0456\u043A\u0443 \u0437\u0430\u043D\u044F\u0442\u044C \u0432 \u043E\u0441\u043E\u0431\u0438\u0441\u0442\u043E\u043C\u0443 \u043A\u0430\u0431\u0456\u043D\u0435\u0442\u0456.", "Log workouts and follow training time and trends in your dashboard.", "\u0412\u0435\u0434\u0438\u0442\u0435 \u0436\u0443\u0440\u043D\u0430\u043B \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A \u0438 \u043E\u0442\u0441\u043B\u0435\u0436\u0438\u0432\u0430\u0439\u0442\u0435 \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0438 \u0434\u0438\u043D\u0430\u043C\u0438\u043A\u0443 \u0437\u0430\u043D\u044F\u0442\u0438\u0439 \u0432 \u043B\u0438\u0447\u043D\u043E\u043C \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0435.", "\u5728\u500B\u4EBA\u63A7\u5236\u53F0\u8A18\u9304\u8A13\u7DF4\u3001\u67E5\u770B\u904B\u52D5\u6642\u9593\u8207\u8DA8\u52E2\u3002"],
  sample: ["\u041F\u0440\u0438\u043A\u043B\u0430\u0434", "Example", "\u041F\u0440\u0438\u043C\u0435\u0440", "\u7BC4\u4F8B"],
  coachDetail: ["\u0417\u0430\u043F\u043E\u0432\u043D\u0456\u0442\u044C \u043F\u0440\u043E\u0444\u0456\u043B\u044C \u0442\u0440\u0435\u043D\u0435\u0440\u0430 \u0442\u0430 \u0437\u0430\u043F\u0440\u043E\u0441\u0456\u0442\u044C \u0441\u0432\u043E\u044E \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \u0434\u043E \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u043E\u0457 \u043A\u0456\u043C\u043D\u0430\u0442\u0438.", "Set up your coach profile and invite your team to a private room.", "\u0417\u0430\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u043F\u0440\u043E\u0444\u0438\u043B\u044C \u0442\u0440\u0435\u043D\u0435\u0440\u0430 \u0438 \u043F\u0440\u0438\u0433\u043B\u0430\u0441\u0438\u0442\u0435 \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \u0432 \u0437\u0430\u043A\u0440\u044B\u0442\u0443\u044E \u043A\u043E\u043C\u043D\u0430\u0442\u0443.", "\u5EFA\u7ACB\u6559\u7DF4\u500B\u4EBA\u8CC7\u6599\uFF0C\u4E26\u9080\u8ACB\u5718\u968A\u52A0\u5165\u79C1\u4EBA\u623F\u9593\u3002"],
  roomDetail: ["\u0421\u0442\u0432\u043E\u0440\u0456\u0442\u044C \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u0443 \u043A\u0456\u043C\u043D\u0430\u0442\u0443 \u0437\u0456 \u0441\u0432\u043E\u0454\u044E \u043D\u0430\u0437\u0432\u043E\u044E \u0442\u0430 \u043E\u043F\u0438\u0441\u043E\u043C. \u0423\u0447\u0430\u0441\u043D\u0438\u043A\u0438 \u0434\u043E\u043B\u0443\u0447\u0430\u044E\u0442\u044C\u0441\u044F \u0437\u0430 \u043A\u043E\u0434\u043E\u043C.", "Create a private room with your own name and description. Members join with a code.", "\u0421\u043E\u0437\u0434\u0430\u0439\u0442\u0435 \u0437\u0430\u043A\u0440\u044B\u0442\u0443\u044E \u043A\u043E\u043C\u043D\u0430\u0442\u0443 \u0441\u043E \u0441\u0432\u043E\u0438\u043C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435\u043C \u0438 \u043E\u043F\u0438\u0441\u0430\u043D\u0438\u0435\u043C. \u0423\u0447\u0430\u0441\u0442\u043D\u0438\u043A\u0438 \u043F\u0440\u0438\u0441\u043E\u0435\u0434\u0438\u043D\u044F\u044E\u0442\u0441\u044F \u043F\u043E \u043A\u043E\u0434\u0443.", "\u4EE5\u81EA\u8A02\u540D\u7A31\u8207\u4ECB\u7D39\u5EFA\u7ACB\u79C1\u4EBA\u623F\u9593\uFF0C\u6210\u54E1\u53EF\u7528\u4EE3\u78BC\u52A0\u5165\u3002"],
  roomAccess: ["\u0414\u043E \u043A\u0456\u043C\u043D\u0430\u0442", "Open rooms", "\u041A \u043A\u043E\u043C\u043D\u0430\u0442\u0430\u043C", "\u958B\u555F\u623F\u9593"],
  ecoDetail: ["\u0422\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u043D\u0430 \u043F\u0440\u0438\u0440\u043E\u0434\u0456 \u0442\u0430 \u0441\u043F\u0456\u043B\u044C\u043D\u0456 \u0456\u043D\u0456\u0446\u0456\u0430\u0442\u0438\u0432\u0438 \u0437 \u0434\u043E\u0433\u043B\u044F\u0434\u0443 \u0437\u0430 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u0438\u043C\u0438 \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0430\u043C\u0438.", "Train outdoors and join community initiatives to care for the trails we use.", "\u0422\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043A\u0438 \u043D\u0430 \u043F\u0440\u0438\u0440\u043E\u0434\u0435 \u0438 \u0441\u043E\u0432\u043C\u0435\u0441\u0442\u043D\u044B\u0435 \u0438\u043D\u0438\u0446\u0438\u0430\u0442\u0438\u0432\u044B \u043F\u043E \u0443\u0445\u043E\u0434\u0443 \u0437\u0430 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u044B\u043C\u0438 \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0430\u043C\u0438.", "\u5728\u6236\u5916\u8A13\u7DF4\uFF0C\u4E26\u53C3\u8207\u7DAD\u8B77\u904B\u52D5\u8DEF\u7DDA\u7684\u793E\u7FA4\u5021\u8B70\u3002"],
  zeroSlogan: ["\u0414\u043B\u044F \u0441\u043F\u043E\u0440\u0442\u0443 \u043D\u0435 \u043F\u043E\u0442\u0440\u0456\u0431\u0435\u043D \u0441\u043F\u043E\u0440\u0442\u0437\u0430\u043B. \u041F\u043E\u0442\u0440\u0456\u0431\u043D\u0430 \u0432\u043E\u043B\u044F.", "Sport doesn\u2019t need a gym. It takes willpower.", "\u0414\u043B\u044F \u0441\u043F\u043E\u0440\u0442\u0430 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D \u0441\u043F\u043E\u0440\u0442\u0437\u0430\u043B. \u041D\u0443\u0436\u043D\u0430 \u0432\u043E\u043B\u044F.", "\u904B\u52D5\u4E0D\u5FC5\u4E0A\u5065\u8EAB\u623F\uFF0C\u53EA\u9700\u8981\u610F\u5FD7\u529B\u3002"],
  willSlogan: ["\u041F\u0435\u0440\u0435\u043C\u043E\u0436\u0438 \u0441\u0432\u043E\u0457 \u0437\u0432\u0438\u0447\u043A\u0438. \u0421\u0442\u0430\u043D\u044C \u0441\u0438\u043B\u044C\u043D\u0456\u0448\u0438\u043C \u0437\u0430 \u0441\u0435\u0431\u0435 \u0432\u0447\u043E\u0440\u0430\u0448\u043D\u044C\u043E\u0433\u043E.", "Master your habits. Be stronger than you were yesterday.", "\u041F\u043E\u0431\u0435\u0434\u0438 \u0441\u0432\u043E\u0438 \u043F\u0440\u0438\u0432\u044B\u0447\u043A\u0438. \u0421\u0442\u0430\u043D\u044C \u0441\u0438\u043B\u044C\u043D\u0435\u0435 \u0441\u0435\u0431\u044F \u0432\u0447\u0435\u0440\u0430\u0448\u043D\u0435\u0433\u043E.", "\u638C\u63E1\u4F60\u7684\u7FD2\u6163\uFF0C\u8D85\u8D8A\u6628\u5929\u7684\u81EA\u5DF1\u3002"],
  androidDetail: ["\u041C\u043E\u0431\u0456\u043B\u044C\u043D\u0438\u0439 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043E\u043A IRON FORCE \u0440\u043E\u0437\u0440\u043E\u0431\u043B\u044F\u0454\u0442\u044C\u0441\u044F \u043E\u043A\u0440\u0435\u043C\u043E.", "The IRON FORCE mobile app is being developed separately.", "\u041C\u043E\u0431\u0438\u043B\u044C\u043D\u043E\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 IRON FORCE \u0440\u0430\u0437\u0440\u0430\u0431\u0430\u0442\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E.", "IRON FORCE \u884C\u52D5\u61C9\u7528\u7A0B\u5F0F\u6B63\u5728\u7368\u7ACB\u958B\u767C\u3002"],
  androidConcept: ["\u041C\u0430\u043A\u0435\u0442\u0438 \u0456\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0443 \u0434\u043B\u044F Android", "Android interface mockups", "\u041C\u0430\u043A\u0435\u0442\u044B \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0430 \u0434\u043B\u044F Android", "Android \u4ECB\u9762\u6A21\u578B"],
  androidAlt: ["\u0414\u0432\u0430 \u0441\u043C\u0430\u0440\u0442\u0444\u043E\u043D\u0438 \u0437 \u043A\u043E\u043D\u0446\u0435\u043F\u0442\u0430\u043C\u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u043A\u0430\u0431\u0456\u043D\u0435\u0442\u0443 \u0439 \u0436\u0443\u0440\u043D\u0430\u043B\u0443 \u0442\u0440\u0435\u043D\u0443\u0432\u0430\u043D\u044C.", "Two phones showing concepts for the athlete dashboard and training log.", "\u0414\u0432\u0430 \u0441\u043C\u0430\u0440\u0442\u0444\u043E\u043D\u0430 \u0441 \u043A\u043E\u043D\u0446\u0435\u043F\u0442\u0430\u043C\u0438 \u0441\u043F\u043E\u0440\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u043A\u0430\u0431\u0438\u043D\u0435\u0442\u0430 \u0438 \u0436\u0443\u0440\u043D\u0430\u043B\u0430 \u0442\u0440\u0435\u043D\u0438\u0440\u043E\u0432\u043E\u043A.", "\u5169\u90E8\u624B\u6A5F\u5C55\u793A\u904B\u52D5\u54E1\u63A7\u5236\u53F0\u8207\u8A13\u7DF4\u65E5\u8A8C\u6982\u5FF5\u3002"],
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
  anatomyGuide: ["\u0421\u0445\u0435\u043C\u0430\u0442\u0438\u0447\u043D\u0430 3D-\u043C\u043E\u0434\u0435\u043B\u044C. \u041E\u0431\u0435\u0440\u0456\u0442\u044C \u043C\u2019\u044F\u0437\u043E\u0432\u0443 \u0433\u0440\u0443\u043F\u0443 \u0430\u0431\u043E \u043F\u043E\u0432\u0435\u0440\u043D\u0456\u0442\u044C \u0444\u0456\u0433\u0443\u0440\u0443.", "Schematic 3D model. Select a muscle group or rotate the figure.", "\u0421\u0445\u0435\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F 3D-\u043C\u043E\u0434\u0435\u043B\u044C. \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u043C\u044B\u0448\u0435\u0447\u043D\u0443\u044E \u0433\u0440\u0443\u043F\u043F\u0443 \u0438\u043B\u0438 \u043F\u043E\u0432\u0435\u0440\u043D\u0438\u0442\u0435 \u0444\u0438\u0433\u0443\u0440\u0443.", "3D \u793A\u610F\u6A21\u578B\u3002\u9078\u64C7\u808C\u7FA4\u6216\u65CB\u8F49\u6A21\u578B\u3002"],
  anatomyUnavailable: ["3D \u043F\u043E\u0442\u0440\u0435\u0431\u0443\u0454 WebGL. \u041F\u0435\u0440\u0435\u043B\u0456\u043A \u0432\u043F\u0440\u0430\u0432 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u043D\u0438\u0436\u0447\u0435.", "3D requires WebGL. The exercise list is available below.", "\u0414\u043B\u044F 3D \u043D\u0443\u0436\u0435\u043D WebGL. \u0421\u043F\u0438\u0441\u043E\u043A \u0443\u043F\u0440\u0430\u0436\u043D\u0435\u043D\u0438\u0439 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0438\u0436\u0435.", "3D \u9700\u8981 WebGL\u3002\u4E0B\u65B9\u63D0\u4F9B\u52D5\u4F5C\u5217\u8868\u3002"],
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
var exercises = [
  { id: "hip-abduction", group: "glutes", equipment: "bodyweight", name: ["\u0412\u0456\u0434\u0432\u0435\u0434\u0435\u043D\u043D\u044F \u0441\u0442\u0435\u0433\u043D\u0430 \u0441\u0442\u043E\u044F\u0447\u0438", "Standing hip abduction", "\u041E\u0442\u0432\u0435\u0434\u0435\u043D\u0438\u0435 \u0431\u0435\u0434\u0440\u0430 \u0441\u0442\u043E\u044F", "\u7AD9\u59FF\u9AD6\u5916\u5C55"], cue: ["\u0422\u0440\u0438\u043C\u0430\u0439\u0442\u0435 \u0442\u0430\u0437 \u0440\u0456\u0432\u043D\u043E, \u043F\u043B\u0430\u0432\u043D\u043E \u0432\u0456\u0434\u0432\u043E\u0434\u044C\u0442\u0435 \u043D\u043E\u0433\u0443 \u0432\u0431\u0456\u043A. \u0417\u0430 \u043F\u043E\u0442\u0440\u0435\u0431\u0438 \u0442\u0440\u0438\u043C\u0430\u0439\u0442\u0435\u0441\u044F \u0437\u0430 \u043E\u043F\u043E\u0440\u0443.", "Keep your pelvis level and slowly move the leg sideways. Use a stable support if needed.", "\u0414\u0435\u0440\u0436\u0438\u0442\u0435 \u0442\u0430\u0437 \u0440\u043E\u0432\u043D\u043E \u0438 \u043F\u043B\u0430\u0432\u043D\u043E \u043E\u0442\u0432\u043E\u0434\u0438\u0442\u0435 \u043D\u043E\u0433\u0443 \u0432 \u0441\u0442\u043E\u0440\u043E\u043D\u0443. \u041F\u0440\u0438 \u043D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E\u0441\u0442\u0438 \u0434\u0435\u0440\u0436\u0438\u0442\u0435\u0441\u044C \u0437\u0430 \u043E\u043F\u043E\u0440\u0443.", "\u4FDD\u6301\u9AA8\u76C6\u6C34\u5E73\uFF0C\u6162\u6162\u5C07\u817F\u62AC\u5411\u5074\u9762\u3002\u5FC5\u8981\u6642\u6276\u8457\u7A69\u56FA\u652F\u6490\u7269\u3002"] },
  { id: "hip-hinge", group: "hamstrings", equipment: "bodyweight", name: ["\u041D\u0430\u0445\u0438\u043B \u0456\u0437 \u0432\u0456\u0434\u0432\u0435\u0434\u0435\u043D\u043D\u044F\u043C \u0442\u0430\u0437\u0430", "Bodyweight hip hinge", "\u041D\u0430\u043A\u043B\u043E\u043D \u0441 \u043E\u0442\u0432\u0435\u0434\u0435\u043D\u0438\u0435\u043C \u0442\u0430\u0437\u0430", "\u5F92\u624B\u9AD6\u9278\u93C8"], cue: ["\u0417\u043B\u0435\u0433\u043A\u0430 \u0437\u0456\u0433\u043D\u0456\u0442\u044C \u043A\u043E\u043B\u0456\u043D\u0430, \u0432\u0456\u0434\u0432\u0435\u0434\u0456\u0442\u044C \u0442\u0430\u0437 \u043D\u0430\u0437\u0430\u0434 \u0456 \u043F\u043E\u0432\u0435\u0440\u043D\u0456\u0442\u044C\u0441\u044F \u0443 \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u0435 \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u043D\u044F.", "Soften your knees, push your hips back and return to standing.", "\u0421\u043B\u0435\u0433\u043A\u0430 \u0441\u043E\u0433\u043D\u0438\u0442\u0435 \u043A\u043E\u043B\u0435\u043D\u0438, \u043E\u0442\u0432\u0435\u0434\u0438\u0442\u0435 \u0442\u0430\u0437 \u043D\u0430\u0437\u0430\u0434 \u0438 \u0432\u0435\u0440\u043D\u0438\u0442\u0435\u0441\u044C \u0432 \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u043E\u0435 \u043F\u043E\u043B\u043E\u0436\u0435\u043D\u0438\u0435.", "\u5FAE\u5C48\u96D9\u819D\uFF0C\u81C0\u90E8\u5411\u5F8C\u63A8\uFF0C\u518D\u56DE\u5230\u7AD9\u59FF\u3002"] },
  { id: "squat", group: "quads", equipment: "bodyweight", name: ["\u041F\u0440\u0438\u0441\u0456\u0434\u0430\u043D\u043D\u044F", "Squat", "\u041F\u0440\u0438\u0441\u0435\u0434\u0430\u043D\u0438\u0435", "\u6DF1\u8E72"], cue: ["\u0417\u0433\u0438\u043D\u0430\u0439\u0442\u0435 \u0441\u0442\u0435\u0433\u043D\u0430 \u0439 \u043A\u043E\u043B\u0456\u043D\u0430, \u0442\u0440\u0438\u043C\u0430\u0439\u0442\u0435 \u043F\u2019\u044F\u0442\u0438 \u043D\u0430 \u043F\u0456\u0434\u043B\u043E\u0437\u0456.", "Bend at the hips and knees and keep your heels down.", "\u0421\u0433\u0438\u0431\u0430\u0439\u0442\u0435 \u0442\u0430\u0437 \u0438 \u043A\u043E\u043B\u0435\u043D\u0438, \u0434\u0435\u0440\u0436\u0438\u0442\u0435 \u043F\u044F\u0442\u043A\u0438 \u043D\u0430 \u043F\u043E\u043B\u0443.", "\u5F4E\u66F2\u9AD6\u8207\u819D\uFF0C\u8173\u8DDF\u4FDD\u6301\u8457\u5730\u3002"] },
  { id: "wall-pushup", group: "chest", equipment: "bodyweight", name: ["\u0412\u0456\u0434\u0436\u0438\u043C\u0430\u043D\u043D\u044F \u0432\u0456\u0434 \u0441\u0442\u0456\u043D\u0438", "Wall push-up", "\u041E\u0442\u0436\u0438\u043C\u0430\u043D\u0438\u0435 \u043E\u0442 \u0441\u0442\u0435\u043D\u044B", "\u7246\u58C1\u4F0F\u5730\u633A\u8EAB"], cue: ["\u0414\u043E\u043B\u043E\u043D\u0456 \u043D\u0430 \u0441\u0442\u0456\u043D\u0456, \u0442\u0456\u043B\u043E \u043F\u0440\u044F\u043C\u0435. \u041D\u0430\u0431\u043B\u0438\u0437\u044C\u0442\u0435 \u0433\u0440\u0443\u0434\u0438 \u0434\u043E \u0441\u0442\u0456\u043D\u0438 \u0442\u0430 \u0432\u0456\u0434\u0448\u0442\u043E\u0432\u0445\u043D\u0456\u0442\u044C\u0441\u044F.", "Place hands on the wall, keep your body straight, lower your chest and press away.", "\u041B\u0430\u0434\u043E\u043D\u0438 \u043D\u0430 \u0441\u0442\u0435\u043D\u0435, \u043A\u043E\u0440\u043F\u0443\u0441 \u043F\u0440\u044F\u043C\u043E\u0439. \u041F\u0440\u0438\u0431\u043B\u0438\u0437\u044C\u0442\u0435 \u0433\u0440\u0443\u0434\u044C \u043A \u0441\u0442\u0435\u043D\u0435 \u0438 \u043E\u0442\u0442\u043E\u043B\u043A\u043D\u0438\u0442\u0435\u0441\u044C.", "\u96D9\u624B\u6276\u7246\uFF0C\u8EAB\u9AD4\u633A\u76F4\uFF0C\u8B93\u80F8\u9760\u8FD1\u7246\u5F8C\u63A8\u958B\u3002"] },
  { id: "bridge", group: "glutes", equipment: "bodyweight", name: ["\u0421\u0456\u0434\u043D\u0438\u0447\u043D\u0438\u0439 \u043C\u0456\u0441\u0442", "Glute bridge", "\u042F\u0433\u043E\u0434\u0438\u0447\u043D\u044B\u0439 \u043C\u043E\u0441\u0442", "\u81C0\u6A4B"], cue: ["\u041B\u0435\u0436\u0430\u0447\u0438 \u043D\u0430 \u0441\u043F\u0438\u043D\u0456 \u0456\u0437 \u0437\u0456\u0433\u043D\u0443\u0442\u0438\u043C\u0438 \u043A\u043E\u043B\u0456\u043D\u0430\u043C\u0438, \u043F\u0456\u0434\u043D\u0456\u043C\u0430\u0439\u0442\u0435 \u0442\u0430\u0437, \u043D\u0435 \u043F\u0440\u043E\u0433\u0438\u043D\u0430\u044E\u0447\u0438 \u043F\u043E\u043F\u0435\u0440\u0435\u043A.", "Lie on your back with bent knees and lift your hips without arching your lower back.", "\u041B\u044F\u0433\u0442\u0435 \u043D\u0430 \u0441\u043F\u0438\u043D\u0443, \u0441\u043E\u0433\u043D\u0438\u0442\u0435 \u043A\u043E\u043B\u0435\u043D\u0438 \u0438 \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0439\u0442\u0435 \u0442\u0430\u0437 \u0431\u0435\u0437 \u043F\u0440\u043E\u0433\u0438\u0431\u0430 \u043F\u043E\u044F\u0441\u043D\u0438\u0446\u044B.", "\u4EF0\u8EBA\u5C48\u819D\uFF0C\u62AC\u8D77\u9AD6\u90E8\uFF0C\u907F\u514D\u4E0B\u80CC\u62F1\u8D77\u3002"] },
  { id: "bird-dog", group: "core", equipment: "bodyweight", name: ["\u041F\u0456\u0434\u0439\u043E\u043C \u043F\u0440\u043E\u0442\u0438\u043B\u0435\u0436\u043D\u0438\u0445 \u0440\u0443\u043A\u0438 \u0439 \u043D\u043E\u0433\u0438", "Bird dog", "\u041F\u043E\u0434\u044A\u0451\u043C \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u043B\u043E\u0436\u043D\u044B\u0445 \u0440\u0443\u043A\u0438 \u0438 \u043D\u043E\u0433\u0438", "\u9CE5\u72D7\u5F0F"], cue: ["\u0421\u0442\u0456\u0439\u0442\u0435 \u043D\u0430 \u0434\u043E\u043B\u043E\u043D\u044F\u0445 \u0456 \u043A\u043E\u043B\u0456\u043D\u0430\u0445. \u041F\u043E\u0447\u0435\u0440\u0433\u043E\u0432\u043E \u0432\u0438\u0442\u044F\u0433\u0443\u0439\u0442\u0435 \u043F\u0440\u043E\u0442\u0438\u043B\u0435\u0436\u043D\u0456 \u043A\u0456\u043D\u0446\u0456\u0432\u043A\u0438, \u043D\u0435 \u043F\u043E\u0432\u0435\u0440\u0442\u0430\u044E\u0447\u0438 \u0442\u0430\u0437.", "On hands and knees, extend opposite limbs without rotating the pelvis.", "\u0412\u0441\u0442\u0430\u043D\u044C\u0442\u0435 \u043D\u0430 \u0447\u0435\u0442\u0432\u0435\u0440\u0435\u043D\u044C\u043A\u0438 \u0438 \u0432\u044B\u0442\u044F\u0433\u0438\u0432\u0430\u0439\u0442\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u043B\u043E\u0436\u043D\u044B\u0435 \u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0441\u0442\u0438 \u0431\u0435\u0437 \u043F\u043E\u0432\u043E\u0440\u043E\u0442\u0430 \u0442\u0430\u0437\u0430.", "\u56DB\u8DB3\u8DEA\u59FF\uFF0C\u4F38\u76F4\u5C0D\u5074\u624B\u8173\uFF0C\u9AA8\u76C6\u4FDD\u6301\u7A69\u5B9A\u3002"] },
  { id: "march", group: "cardio", equipment: "bodyweight", name: ["\u0425\u043E\u0434\u044C\u0431\u0430 \u043D\u0430 \u043C\u0456\u0441\u0446\u0456", "March in place", "\u0425\u043E\u0434\u044C\u0431\u0430 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435", "\u539F\u5730\u8E0F\u6B65"], cue: ["\u041F\u0456\u0434\u043D\u0456\u043C\u0430\u0439\u0442\u0435 \u0441\u0442\u043E\u043F\u0438 \u043F\u043E\u0447\u0435\u0440\u0433\u043E\u0432\u043E \u0432 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E\u043C\u0443 \u0442\u0435\u043C\u043F\u0456.", "Lift each foot in turn at a comfortable pace.", "\u041F\u043E\u043E\u0447\u0435\u0440\u0451\u0434\u043D\u043E \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0439\u0442\u0435 \u0441\u0442\u043E\u043F\u044B \u0432 \u043A\u043E\u043C\u0444\u043E\u0440\u0442\u043D\u043E\u043C \u0442\u0435\u043C\u043F\u0435.", "\u4EE5\u8212\u9069\u901F\u5EA6\u4EA4\u66FF\u62AC\u8173\u3002"] },
  { id: "calf-raise", group: "calves", equipment: "bodyweight", name: ["\u041F\u0456\u0434\u0439\u043E\u043C \u043D\u0430 \u043D\u043E\u0441\u043A\u0438", "Calf raise", "\u041F\u043E\u0434\u044A\u0451\u043C \u043D\u0430 \u043D\u043E\u0441\u043A\u0438", "\u63D0\u8E35"], cue: ["\u041F\u0456\u0434\u043D\u0456\u043C\u0430\u0439\u0442\u0435 \u043F\u2019\u044F\u0442\u0438 \u043F\u043B\u0430\u0432\u043D\u043E \u0439 \u0442\u0430\u043A \u0441\u0430\u043C\u043E \u043E\u043F\u0443\u0441\u043A\u0430\u0439\u0442\u0435. \u0417\u0430 \u043F\u043E\u0442\u0440\u0435\u0431\u0438 \u0442\u0440\u0438\u043C\u0430\u0439\u0442\u0435\u0441\u044F \u0437\u0430 \u043E\u043F\u043E\u0440\u0443.", "Rise onto your toes and lower slowly. Use a stable support if needed.", "\u041F\u043E\u0434\u043D\u0438\u043C\u0430\u0439\u0442\u0435 \u0438 \u043E\u043F\u0443\u0441\u043A\u0430\u0439\u0442\u0435 \u043F\u044F\u0442\u043A\u0438 \u043F\u043B\u0430\u0432\u043D\u043E. \u041F\u0440\u0438 \u043D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E\u0441\u0442\u0438 \u0434\u0435\u0440\u0436\u0438\u0442\u0435\u0441\u044C \u0437\u0430 \u043E\u043F\u043E\u0440\u0443.", "\u7DE9\u6162\u62AC\u8D77\u4E26\u653E\u4E0B\u8173\u8DDF\uFF0C\u53EF\u6276\u7A69\u56FA\u652F\u6490\u7269\u3002"] },
  { id: "dead-bug", group: "core", equipment: "bodyweight", name: ["\u041F\u0440\u043E\u0442\u0438\u043B\u0435\u0436\u043D\u0435 \u043E\u043F\u0443\u0441\u043A\u0430\u043D\u043D\u044F \u0440\u0443\u043A\u0438 \u0439 \u043D\u043E\u0433\u0438", "Dead bug", "\u041F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u043B\u043E\u0436\u043D\u043E\u0435 \u043E\u043F\u0443\u0441\u043A\u0430\u043D\u0438\u0435 \u0440\u0443\u043A\u0438 \u0438 \u043D\u043E\u0433\u0438", "\u6B7B\u87F2\u5F0F"], cue: ["\u041B\u0435\u0436\u0430\u0447\u0438 \u043D\u0430 \u0441\u043F\u0438\u043D\u0456, \u043F\u043E\u0432\u0456\u043B\u044C\u043D\u043E \u043E\u043F\u0443\u0441\u043A\u0430\u0439\u0442\u0435 \u043F\u0440\u043E\u0442\u0438\u043B\u0435\u0436\u043D\u0456 \u0440\u0443\u043A\u0443 \u0439 \u043D\u043E\u0433\u0443 \u0437\u0456 \u0441\u0442\u0456\u0439\u043A\u0438\u043C \u043A\u043E\u0440\u043F\u0443\u0441\u043E\u043C.", "Lie on your back and slowly lower opposite limbs with a stable torso.", "\u041B\u044F\u0433\u0442\u0435 \u043D\u0430 \u0441\u043F\u0438\u043D\u0443 \u0438 \u043C\u0435\u0434\u043B\u0435\u043D\u043D\u043E \u043E\u043F\u0443\u0441\u043A\u0430\u0439\u0442\u0435 \u043F\u0440\u043E\u0442\u0438\u0432\u043E\u043F\u043E\u043B\u043E\u0436\u043D\u044B\u0435 \u043A\u043E\u043D\u0435\u0447\u043D\u043E\u0441\u0442\u0438 \u0441\u043E \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u044B\u043C \u043A\u043E\u0440\u043F\u0443\u0441\u043E\u043C.", "\u4EF0\u8EBA\uFF0C\u6838\u5FC3\u7A69\u5B9A\uFF0C\u7DE9\u6162\u653E\u4E0B\u5C0D\u5074\u624B\u8173\u3002"] },
  { id: "bandless-row", group: "back", equipment: "bodyweight", name: ["\u0417\u0432\u0435\u0434\u0435\u043D\u043D\u044F \u043B\u043E\u043F\u0430\u0442\u043E\u043A \u043B\u0435\u0436\u0430\u0447\u0438", "Prone scapular squeeze", "\u0421\u0432\u0435\u0434\u0435\u043D\u0438\u0435 \u043B\u043E\u043F\u0430\u0442\u043E\u043A \u043B\u0451\u0436\u0430", "\u4FEF\u81E5\u593E\u80CC"], cue: ["\u041B\u0435\u0436\u0430\u0447\u0438 \u043D\u0430 \u0436\u0438\u0432\u043E\u0442\u0456, \u043F\u043B\u0430\u0432\u043D\u043E \u0437\u0432\u043E\u0434\u044C\u0442\u0435 \u043B\u043E\u043F\u0430\u0442\u043A\u0438 \u0437 \u0440\u0443\u043A\u0430\u043C\u0438 \u0443 \u0444\u043E\u0440\u043C\u0456 W.", "Lie face down and gently draw shoulder blades together with arms in a W.", "\u041B\u0451\u0436\u0430 \u043D\u0430 \u0436\u0438\u0432\u043E\u0442\u0435, \u043C\u044F\u0433\u043A\u043E \u0441\u0432\u0435\u0434\u0438\u0442\u0435 \u043B\u043E\u043F\u0430\u0442\u043A\u0438 \u0441 \u0440\u0443\u043A\u0430\u043C\u0438 \u0432 \u0444\u043E\u0440\u043C\u0435 W.", "\u4FEF\u81E5\uFF0C\u624B\u81C2\u5448 W \u5B57\u5F62\uFF0C\u8F15\u8F15\u6536\u650F\u80A9\u80DB\u9AA8\u3002"] },
  { id: "row", group: "back", equipment: "dumbbells", name: ["\u0422\u044F\u0433\u0430 \u0433\u0430\u043D\u0442\u0435\u043B\u0456", "Dumbbell row", "\u0422\u044F\u0433\u0430 \u0433\u0430\u043D\u0442\u0435\u043B\u0438", "\u555E\u9234\u5212\u8239"], cue: ["\u0421\u0442\u0430\u0431\u0456\u043B\u0456\u0437\u0443\u0439\u0442\u0435 \u043A\u043E\u0440\u043F\u0443\u0441 \u0456 \u0432\u0435\u0434\u0456\u0442\u044C \u043B\u0456\u043A\u043E\u0442\u044C \u043D\u0430\u0437\u0430\u0434 \u0431\u0456\u043B\u044F \u0442\u0443\u043B\u0443\u0431\u0430.", "Brace your torso and guide your elbow back near your side.", "\u0421\u0442\u0430\u0431\u0438\u043B\u0438\u0437\u0438\u0440\u0443\u0439\u0442\u0435 \u043A\u043E\u0440\u043F\u0443\u0441 \u0438 \u0432\u0435\u0434\u0438\u0442\u0435 \u043B\u043E\u043A\u043E\u0442\u044C \u043D\u0430\u0437\u0430\u0434 \u0432\u0434\u043E\u043B\u044C \u0442\u0443\u043B\u043E\u0432\u0438\u0449\u0430.", "\u7A69\u5B9A\u6838\u5FC3\uFF0C\u8B93\u624B\u8098\u8CBC\u8FD1\u8EAB\u5074\u5F80\u5F8C\u62C9\u3002"] },
  { id: "rdl", group: "hamstrings", equipment: "dumbbells", name: ["\u0420\u0443\u043C\u0443\u043D\u0441\u044C\u043A\u0430 \u0442\u044F\u0433\u0430 \u0437 \u0433\u0430\u043D\u0442\u0435\u043B\u044F\u043C\u0438", "Dumbbell Romanian deadlift", "\u0420\u0443\u043C\u044B\u043D\u0441\u043A\u0430\u044F \u0442\u044F\u0433\u0430 \u0441 \u0433\u0430\u043D\u0442\u0435\u043B\u044F\u043C\u0438", "\u555E\u9234\u7F85\u99AC\u5C3C\u4E9E\u786C\u8209"], cue: ["\u0412\u0456\u0434\u0432\u043E\u0434\u044C\u0442\u0435 \u0442\u0430\u0437 \u043D\u0430\u0437\u0430\u0434, \u0442\u0440\u0438\u043C\u0430\u0439\u0442\u0435 \u0433\u0430\u043D\u0442\u0435\u043B\u0456 \u0431\u0456\u043B\u044F \u043D\u0456\u0433 \u0456 \u043A\u043E\u043B\u0456\u043D\u0430 \u043C\u2019\u044F\u043A\u0438\u043C\u0438.", "Push the hips back, keep weights close to your legs and knees soft.", "\u041E\u0442\u0432\u043E\u0434\u0438\u0442\u0435 \u0442\u0430\u0437 \u043D\u0430\u0437\u0430\u0434, \u0434\u0435\u0440\u0436\u0438\u0442\u0435 \u0433\u0430\u043D\u0442\u0435\u043B\u0438 \u0440\u044F\u0434\u043E\u043C \u0441 \u043D\u043E\u0433\u0430\u043C\u0438, \u043A\u043E\u043B\u0435\u043D\u0438 \u0441\u043B\u0435\u0433\u043A\u0430 \u0441\u043E\u0433\u043D\u0443\u0442\u044B.", "\u81C0\u90E8\u5F8C\u79FB\uFF0C\u555E\u9234\u9760\u8FD1\u817F\u90E8\uFF0C\u819D\u84CB\u5FAE\u5F4E\u3002"] },
  { id: "shoulder-press", group: "shoulders", equipment: "dumbbells", name: ["\u0416\u0438\u043C \u0433\u0430\u043D\u0442\u0435\u043B\u0435\u0439 \u043D\u0430\u0434 \u0433\u043E\u043B\u043E\u0432\u043E\u044E", "Dumbbell overhead press", "\u0416\u0438\u043C \u0433\u0430\u043D\u0442\u0435\u043B\u0435\u0439 \u043D\u0430\u0434 \u0433\u043E\u043B\u043E\u0432\u043E\u0439", "\u555E\u9234\u80A9\u63A8"], cue: ["\u041F\u0456\u0434\u043D\u0456\u043C\u0430\u0439\u0442\u0435 \u0433\u0430\u043D\u0442\u0435\u043B\u0456 \u0437 \u0440\u0456\u0432\u043D\u0438\u043C \u043A\u043E\u0440\u043F\u0443\u0441\u043E\u043C, \u0431\u0435\u0437 \u0440\u0438\u0432\u043A\u0430.", "Press the weights overhead with a stable torso and no jerking.", "\u0416\u043C\u0438\u0442\u0435 \u0433\u0430\u043D\u0442\u0435\u043B\u0438 \u0432\u0432\u0435\u0440\u0445 \u0441\u043E \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u044B\u043C \u043A\u043E\u0440\u043F\u0443\u0441\u043E\u043C, \u0431\u0435\u0437 \u0440\u044B\u0432\u043A\u0430.", "\u6838\u5FC3\u7A69\u5B9A\uFF0C\u5E73\u9806\u5C07\u555E\u9234\u63A8\u904E\u982D\u9802\u3002"] },
  { id: "curl", group: "arms", equipment: "dumbbells", name: ["\u0417\u0433\u0438\u043D\u0430\u043D\u043D\u044F \u0440\u0443\u043A \u0456\u0437 \u0433\u0430\u043D\u0442\u0435\u043B\u044F\u043C\u0438", "Dumbbell curl", "\u0421\u0433\u0438\u0431\u0430\u043D\u0438\u0435 \u0440\u0443\u043A \u0441 \u0433\u0430\u043D\u0442\u0435\u043B\u044F\u043C\u0438", "\u555E\u9234\u5F4E\u8209"], cue: ["\u0417\u0433\u0438\u043D\u0430\u0439\u0442\u0435 \u043B\u0456\u043A\u0442\u0456, \u0442\u0440\u0438\u043C\u0430\u044E\u0447\u0438 \u043F\u043B\u0435\u0447\u0456 \u043D\u0435\u0440\u0443\u0445\u043E\u043C\u0438\u043C\u0438.", "Bend your elbows while keeping the upper arms still.", "\u0421\u0433\u0438\u0431\u0430\u0439\u0442\u0435 \u043B\u043E\u043A\u0442\u0438, \u0443\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u044F \u043F\u043B\u0435\u0447\u0438 \u043D\u0435\u043F\u043E\u0434\u0432\u0438\u0436\u043D\u044B\u043C\u0438.", "\u5F4E\u66F2\u624B\u8098\uFF0C\u4E0A\u81C2\u4FDD\u6301\u4E0D\u52D5\u3002"] }
];

// ../../iron-force/server/diary.ts
var ids = new Set(exercises.map((item) => item.id));
async function diary({ db, account, path, method, read }, url) {
  const sets = path.match(/^\/api\/v1\/workouts\/([a-f0-9-]{36})\/sets(?:\/([a-f0-9-]{36}))?$/);
  const nutrition = path.match(/^\/api\/v1\/nutrition(?:\/([a-f0-9-]{36}))?$/);
  if (!sets && !nutrition && path !== "/api/v1/training/records") return;
  if (!account) return fail("unauthorized", 401);
  if (account.role !== "athlete") return fail("role", 403);
  const user = account.id;
  if (sets) {
    const [, workout, id] = sets;
    if (method === "GET" && !id) {
      const [allowed, data] = await db.batch([
        db.prepare("SELECT 1 FROM workouts WHERE id=? AND user_id=?").bind(workout, user),
        db.prepare(`SELECT s.id,s.exercise_id,s.reps,s.weight_grams FROM workout_sets s JOIN workouts w ON w.id=s.workout_id
          WHERE w.user_id=? AND w.id=? ORDER BY s.created_at,s.id`).bind(user, workout)
      ]);
      return allowed.results.length ? json({ sets: data.results }) : fail("missing", 404);
    }
    if (method === "POST" && !id) {
      const input = await read(), exercise = text(input.exerciseId);
      if (!ids.has(exercise) || !whole(input.reps, 1, 200) || !whole(input.weightGrams, 0, 1e6)) return fail("invalid", 400);
      const result = await db.prepare(`INSERT INTO workout_sets SELECT ?,w.id,?,?,?,? FROM workouts w WHERE w.id=? AND w.user_id=?
        AND (SELECT COUNT(*) FROM workout_sets WHERE workout_id=w.id)<150`).bind(crypto.randomUUID(), exercise, input.reps, input.weightGrams, Date.now(), workout, user).run();
      if (result.meta.changes) return json({ ok: true }, 201);
      return await db.prepare("SELECT 1 FROM workouts WHERE id=? AND user_id=?").bind(workout, user).first() ? fail("limit", 409) : fail("missing", 404);
    }
    if (method === "DELETE" && id) {
      const result = await db.prepare("DELETE FROM workout_sets WHERE id=? AND workout_id IN (SELECT id FROM workouts WHERE id=? AND user_id=?)").bind(id, workout, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }
  if (path === "/api/v1/training/records" && method === "GET") {
    const { results } = await db.prepare(`SELECT s.exercise_id,MAX(s.weight_grams) max_weight_grams,MAX(s.reps) max_reps,COUNT(*) recorded_sets
      FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=? GROUP BY s.exercise_id ORDER BY s.exercise_id`).bind(user).all();
    return json({ records: results });
  }
  if (nutrition) {
    const id = nutrition[1];
    if (method === "GET" && !id) {
      const date = url.searchParams.get("day") ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      if (!day(date)) return fail("invalid", 400);
      const [entries, totals] = await db.batch([
        db.prepare("SELECT id,title,kcal,protein_g,carbs_g,fat_g FROM nutrition_entries WHERE user_id=? AND day=? ORDER BY created_at,id").bind(user, date),
        db.prepare(`SELECT COALESCE(SUM(kcal),0) kcal,COALESCE(SUM(protein_g),0) protein_g,
          COALESCE(SUM(carbs_g),0) carbs_g,COALESCE(SUM(fat_g),0) fat_g FROM nutrition_entries WHERE user_id=? AND day=?`).bind(user, date)
      ]);
      return json({ day: date, entries: entries.results, totals: totals.results[0] });
    }
    if (method === "POST" && !id) {
      const input = await read(), title = text(input.title);
      const { kcal, proteinGrams, carbGrams, fatGrams } = input;
      if (!day(input.date) || !title || title.length > 120 || !whole(kcal, 0, 2e4) || !whole(proteinGrams, 0, 2e3) || !whole(carbGrams, 0, 2e3) || !whole(fatGrams, 0, 2e3)) return fail("invalid", 400);
      const inserted = await db.prepare("INSERT INTO nutrition_entries SELECT ?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM nutrition_entries WHERE user_id=? AND day=?)<150").bind(crypto.randomUUID(), user, input.date, title, kcal, proteinGrams, carbGrams, fatGrams, Date.now(), user, input.date).run();
      return inserted.meta.changes ? json({ ok: true }, 201) : fail("limit", 409);
    }
    if (method === "DELETE" && id) {
      const result = await db.prepare("DELETE FROM nutrition_entries WHERE id=? AND user_id=?").bind(id, user).run();
      return result.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }
  return fail("missing", 404);
}
__name(diary, "diary");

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
    ["workoutSets", "SELECT s.id,s.workout_id,s.exercise_id,s.reps,s.weight_grams,s.created_at FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=?"],
    ["nutrition", "SELECT id,day,title,kcal,protein_g,carbs_g,fat_g,created_at FROM nutrition_entries WHERE user_id=?"],
    ["plans", "SELECT id,title,items,created_at FROM training_plans WHERE owner_id=?"],
    ["assignments", "SELECT id,room_id,coach_id,athlete_id,title,items,created_at FROM plan_assignments WHERE athlete_id=? OR coach_id=?"],
    ["athleteProfile", "SELECT goal,level,equipment FROM athlete_profiles WHERE user_id=?"],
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
async function accounts({ db, account, path, method, read, tokenHash, adminUserId }) {
  if (!path.startsWith("/api/v1/account/")) return;
  if (!account) return fail("unauthorized", 401);
  if (path === "/api/v1/account/profile" && method === "GET") {
    const settings = await db.prepare("SELECT email_verified_at,searchable FROM account_settings WHERE user_id=?").bind(account.id).first();
    return json({ account, emailVerified: !!settings?.email_verified_at, searchable: settings?.searchable === 1 });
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
    if (input.confirm !== "DELETE" || !validPassword(input.password)) return fail("invalid", 400);
    const user = await db.prepare("SELECT salt,password_hash FROM users WHERE id=?").bind(account.id).first();
    if (!user || !equal(await passwordHash(input.password, user.salt), user.password_hash)) return fail("credentials", 401);
    const removed = await db.prepare("DELETE FROM users WHERE id=? AND password_hash=? AND NOT EXISTS(SELECT 1 FROM admin_audit WHERE actor_id=users.id)").bind(account.id, user.password_hash).run();
    return removed.meta.changes ? json({ ok: true }, 200, { "Set-Cookie": "iron_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0" }) : fail("account_protected", 403);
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
var zeroCircuits = [
  { id: "beginner-bodyweight", name: "zeroTitle", instructions: "zeroInstructions", steps: [
    { exerciseId: "squat", workSeconds: 30, restSeconds: 30 },
    { exerciseId: "wall-pushup", workSeconds: 30, restSeconds: 30 },
    { exerciseId: "march", workSeconds: 30, restSeconds: 30 }
  ] },
  { id: "small-space", name: "zeroSmallSpace", instructions: "zeroSmallSpaceHelp", steps: [
    { exerciseId: "wall-pushup", workSeconds: 20, restSeconds: 40 },
    { exerciseId: "calf-raise", workSeconds: 20, restSeconds: 40 },
    { exerciseId: "march", workSeconds: 20, restSeconds: 40 }
  ] },
  { id: "mat-recovery", name: "zeroMat", instructions: "zeroMatHelp", steps: [
    { exerciseId: "bridge", workSeconds: 25, restSeconds: 35 },
    { exerciseId: "bird-dog", workSeconds: 25, restSeconds: 35 },
    { exerciseId: "dead-bug", workSeconds: 25, restSeconds: 35 }
  ] },
  { id: "posterior-chain", name: "zeroPosterior", instructions: "zeroPosteriorHelp", steps: [
    { exerciseId: "bridge", workSeconds: 25, restSeconds: 30 },
    { exerciseId: "bandless-row", workSeconds: 20, restSeconds: 35 },
    { exerciseId: "hip-hinge", workSeconds: 25, restSeconds: 30 },
    { exerciseId: "bird-dog", workSeconds: 20, restSeconds: 35 }
  ] }
];

// ../../iron-force/src/anatomy-movements.ts
var anatomyMovements = {
  "hip-abduction": { primary: ["glutes"], secondary: ["core"] },
  "hip-hinge": { primary: ["hamstrings", "glutes"], secondary: ["back", "core"] },
  "wall-pushup": { primary: ["chest", "arms"], secondary: ["shoulders", "core"] },
  bridge: { primary: ["glutes", "hamstrings"], secondary: ["core"] },
  "bird-dog": { primary: ["core", "glutes"], secondary: ["shoulders", "back"] },
  "dead-bug": { primary: ["core"], secondary: ["shoulders", "quads"] },
  "bandless-row": { primary: ["back"], secondary: ["shoulders", "arms"] },
  row: { primary: ["back"], secondary: ["arms", "shoulders", "core"] },
  "shoulder-press": { primary: ["shoulders", "arms"], secondary: ["core"] },
  squat: { primary: ["quads", "glutes"], secondary: ["core", "hamstrings"] },
  march: { primary: ["quads", "glutes"], secondary: ["core", "calves"] },
  "calf-raise": { primary: ["calves"], secondary: ["core"] },
  curl: { primary: ["arms"], secondary: ["shoulders", "core"] },
  rdl: { primary: ["hamstrings", "glutes"], secondary: ["back", "core"] }
};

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
    if (group && !groups.includes(group) || equipment2 && !["bodyweight", "dumbbells"].includes(equipment2)) return fail("invalid", 400);
    return json({ locale, exercises: exercises.filter((item) => (!group || item.group === group) && (!equipment2 || item.equipment === equipment2)).map((item) => ({
      id: item.id,
      group: item.group,
      equipment: item.equipment,
      name: local(item.name, locale),
      cue: local(item.cue, locale)
    })) });
  }
  if (url.pathname === "/api/v1/catalog/anatomy") return json({ locale, detail: "schematic", animations: Object.entries(anatomyMovements).map(([exerciseId, value2]) => ({ exerciseId, ...value2 })), groups: groups.filter((group) => group !== "cardio").map((id) => ({
    id,
    name: local(groupNames[id], locale),
    exerciseIds: exercises.filter((item) => item.group === id).map((item) => item.id)
  })) });
  if (url.pathname === "/api/v1/catalog/zero-equipment") return json({ locale, circuits: zeroCircuits.map((circuit) => ({
    ...circuit,
    name: t(circuit.name),
    instructions: t(circuit.instructions)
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

// ../../iron-force/server/training.ts
var ids2 = new Set(exercises.map((item) => item.id));
var goals = ["strength", "mobility", "conditioning"];
var levels = ["beginner", "intermediate"];
var equipment = ["bodyweight", "dumbbells"];
var unpack = /* @__PURE__ */ __name((row) => ({ ...row, items: JSON.parse(row.items) }), "unpack");
var dateOffset = /* @__PURE__ */ __name((days) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10), "dateOffset");
var pack = /* @__PURE__ */ __name((items) => {
  if (!Array.isArray(items) || !items.length || items.length > 12) return null;
  const clean = [];
  for (const row of items) {
    if (!row || typeof row.exercise !== "string" || !ids2.has(row.exercise) || !whole(row.sets, 1, 10) || !whole(row.reps, 1, 100) || !whole(row.rest, 0, 600)) return null;
    clean.push({ exercise: row.exercise, sets: row.sets, reps: row.reps, rest: row.rest });
  }
  return JSON.stringify(clean);
}, "pack");
async function training({ db, account, path, method, read, localModelKey, modelGateway, cloudAI, cloudAIDailyLimit, geminiTrial, geminiDailyLimit, adminUserId }) {
  if (!/^\/api\/v1\/(training\/|sync\/snapshot$)/.test(path)) return;
  if (!account) return fail("unauthorized", 401);
  const user = account.id;
  const role = account.role;
  const profile = /* @__PURE__ */ __name(() => db.prepare("SELECT goal,level,equipment FROM athlete_profiles WHERE user_id=?").bind(user), "profile");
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
      await db.prepare("INSERT INTO athlete_profiles VALUES (?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET goal=excluded.goal,level=excluded.level,equipment=excluded.equipment").bind(user, goal, level2, gear).run();
      return json({ profile: { goal, level: level2, equipment: gear } });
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
    const { results } = await db.prepare("SELECT completed_on day,SUM(minutes) minutes,COUNT(*) sessions FROM workouts WHERE user_id=? AND completed_on BETWEEN ? AND ? GROUP BY completed_on ORDER BY completed_on").bind(user, dateOffset(-89), dateOffset(0)).all();
    return json({ days: results });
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
    if (upsert && (fields.workoutId !== workout || !exercises.some((item) => item.id === exercise) || !whole(fields.reps, 1, 200) || !whole(fields.weightGrams, 0, 1e6))) return null;
    return {
      entity,
      table: "workout_sets",
      idColumns: ["id", "workout_id"],
      keys: [setId, workout],
      parentWorkout: workout,
      values: upsert ? { exercise_id: exercise, reps: fields.reps, weight_grams: fields.weightGrams } : void 0,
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
      await db.prepare("INSERT INTO community_events (id,owner_id,kind,title,description,event_day) VALUES (?,?,?,?,?,?)").bind(crypto.randomUUID(), user, events[1], title, description, input.date).run();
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
    const [reports, rooms, usage] = await db.batch([
      db.prepare(`SELECT c.id,r.reason,c.body,r.created_at FROM comment_reports r
        JOIN community_comments c ON c.id=r.comment_id JOIN community_posts p ON p.id=c.post_id
        WHERE r.reviewed_at IS NULL AND c.hidden_at IS NULL AND p.hidden_at IS NULL ORDER BY r.created_at LIMIT 100`),
      db.prepare(`SELECT r.id,r.title,r.admission_paused,u.name owner,(SELECT COUNT(*) FROM room_members m WHERE m.room_id=r.id) members
        FROM rooms r JOIN users u ON u.id=r.owner_id ORDER BY r.title,r.id LIMIT 100`),
      db.prepare("SELECT attempts FROM auth_budget WHERE bucket='model:cloud' AND expires_at>?").bind(now)
    ]);
    return json({
      database: "ok",
      commentReports: reports.results,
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
      db.prepare(`INSERT INTO admin_audit SELECT ?,?,?,id,? FROM rooms WHERE id=? AND admission_paused<>?`).bind(crypto.randomUUID(), account.id, paused ? "pause_room_admission" : "open_room_admission", now, admission, value),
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
      db.prepare(`INSERT INTO admin_audit SELECT ?,?,?,?,? WHERE EXISTS
        (SELECT 1 FROM comment_reports WHERE comment_id=? AND reviewed_at IS NULL)`).bind(crypto.randomUUID(), account.id, decision === "hide" ? "hide_comment" : "dismiss_comment", comment, now, comment),
      ...decision === "hide" ? [db.prepare(`UPDATE community_comments SET hidden_at=? WHERE id=? AND hidden_at IS NULL
        AND EXISTS(SELECT 1 FROM comment_reports WHERE comment_id=? AND reviewed_at IS NULL)`).bind(now, comment, comment)] : [],
      db.prepare("UPDATE comment_reports SET reviewed_at=? WHERE comment_id=? AND reviewed_at IS NULL").bind(now, comment)
    ]);
    return results.at(-1)?.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  if (path === "/api/v1/admin/support" && method === "GET") {
    const { results } = await db.prepare("SELECT id,subject,body,created_at FROM support_requests WHERE closed_at IS NULL ORDER BY created_at,id LIMIT 50").all();
    return json({ requests: results });
  }
  const ticket = path.match(/^\/api\/v1\/admin\/support\/([a-f0-9-]{36})$/)?.[1];
  if (ticket && method === "DELETE") {
    const [, closed] = await db.batch([
      db.prepare("INSERT INTO admin_audit SELECT ?,?,'close_support',id,? FROM support_requests WHERE id=? AND closed_at IS NULL").bind(crypto.randomUUID(), account.id, now, ticket),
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
        suspend ? "INSERT INTO admin_audit SELECT ?,?,?,id,? FROM users WHERE id=? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=users.id)" : "INSERT INTO admin_audit SELECT ?,?,?,user_id,? FROM account_suspensions WHERE user_id=?"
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
      db.prepare(`INSERT INTO admin_audit SELECT ?,?,?,?,? FROM ${table} WHERE id=? AND ${visible} IS NULL${guard}`).bind(crypto.randomUUID(), account.id, kind === "posts" ? "hide_post" : "archive_event", id, now, ...parameters),
      db.prepare(`UPDATE ${table} SET ${visible}=? WHERE id=? AND ${visible} IS NULL${guard}`).bind(now, ...parameters),
      ...kind === "posts" ? [db.prepare("UPDATE post_reports SET reviewed_at=? WHERE post_id=? AND reviewed_at IS NULL").bind(now, id)] : []
    ]);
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
async function webLogin(db, account, authorizedHash, tokenHash, url, status) {
  const newToken = hex(crypto.getRandomValues(new Uint8Array(32)));
  const [, createdSession] = await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?").bind(Date.now(), tokenHash),
    db.prepare("INSERT INTO sessions SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=?) AND EXISTS (SELECT 1 FROM users WHERE id=? AND password_hash=?)").bind(await digest(newToken), account.id, Date.now() + 1e3 * maxAge, account.id, account.id, authorizedHash)
  ]);
  if (!createdSession.meta.changes) return fail2("credentials", 401);
  return json2({ account: account }, status, { "Set-Cookie": sessionCookie(newToken, maxAge, url) });
}
var worker_default = {
  async fetch(request, { DB, IRON_ADMIN_USER_ID, IRON_ADMIN_TOTP_SECRET, IRON_AI_LOCAL_KEY, IRON_MODEL, AI, IRON_AI_DAILY_LIMIT, IRON_REQUIRE_VERIFIED_EMAIL, IRON_MAIL_API_KEY, IRON_MAIL_FROM, IRON_PUBLIC_ORIGIN, IRON_MAIL, IRON_GOOGLE, GOOGLE_WEB_CLIENT_ID, IRON_GEMINI, IRON_AI_GEMINI_TRIAL, IRON_AI_GEMINI_DAILY_LIMIT, IRON_AGE_POLICY, IRON_TEEN_AGE_RULES, IRON_JUNIOR }, execution) {
    try {
      const url = new URL(request.url);
      const path = url.pathname;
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
            ...juniorEnabled ? [DB.prepare("SELECT 1 FROM junior_invitations LIMIT 1"), DB.prepare("SELECT 1 FROM junior_profiles LIMIT 1"), DB.prepare("SELECT 1 FROM junior_activity LIMIT 1")] : []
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
          if (mailReady(mail)) execution.waitUntil(requestAccountLink(DB, email, "verify", mail, accountMailLocale(request.headers.get("Accept-Language"))).catch(() => console.error("Unable to issue registration verification")));
          if (requireVerified) return json2({ account: account2, verificationRequired: true }, 201);
        } else {
          const row = await DB.prepare("SELECT * FROM users WHERE email=? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=users.id)").bind(email).first();
          const hash = await passwordHash(password, row?.salt ?? "13d1bf502d1442b13d1bf502d1442b10");
          if (!row || !equal(hash, row.password_hash)) return fail2("credentials", 401);
          authorizedHash = row.password_hash;
          const { id, name, role } = row;
          account2 = { id, name, role, email };
        }
        if (requireVerified && !await verification(DB, account2.id)) return fail2("verification_required", 403);
        if (nativeCredentials) return await mobileLogin(DB, account2, field(input, "device").trim(), authorizedHash);
        return await webLogin(DB, account2, authorizedHash, tokenHash, url, register ? 201 : 200);
      }
      if (path === "/api/v1/logout" && method === "POST") {
        if (authorization) return fail2("origin", 403);
        if (tokenHash) await DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(tokenHash).run();
        return json2({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0, url) });
      }
      const account = authorization ? await mobileAccount(DB, authorization) : tokenHash && await DB.prepare(
        "SELECT u.id,u.name,u.email,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND NOT EXISTS (SELECT 1 FROM account_suspensions WHERE user_id=u.id)"
      ).bind(tokenHash, Date.now()).first();
      if (authorization && !account) return fail2("unauthorized", 401);
      if (requireVerified && account && !await verification(DB, account.id)) return fail2("verification_required", 403);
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
        const { password_hash: authorizedHash, ...linkedAccount } = row;
        if (platform === "mobile") return await mobileLogin(DB, linkedAccount, device, authorizedHash);
        return await webLogin(DB, linkedAccount, authorizedHash, tokenHash, url, 200);
      }
      if (path === "/api/v1/auth/devices" || path.startsWith("/api/v1/auth/devices/")) {
        return account ? await mobileDevices(DB, account, path, method) : fail2("unauthorized", 401);
      }
      const context = { db: DB, account: account || null, path, method, read: body, tokenHash, adminUserId: IRON_ADMIN_USER_ID, totpSecret: IRON_ADMIN_TOTP_SECRET, localModelKey: IRON_AI_LOCAL_KEY, modelGateway: IRON_MODEL, cloudAI: AI, cloudAIDailyLimit: IRON_AI_DAILY_LIMIT, geminiTrial: !requireAge && IRON_AI_GEMINI_TRIAL === "1" ? IRON_GEMINI : null, geminiDailyLimit: IRON_AI_GEMINI_DAILY_LIMIT };
      const juniorResponse = await juniorRoute(context, { enabled: juniorEnabled, required: requireAge });
      if (juniorResponse) return juniorResponse;
      const moduleResponse = await accounts(context) ?? catalog(url, method) ?? await sync(context, url) ?? await diary(context, url) ?? await level(context) ?? await training(context) ?? await roomOperations(context) ?? await communityInteraction(context) ?? await community(context, url) ?? await admin(context);
      if (moduleResponse) return moduleResponse;
      if (path === "/api/v1/me" && method === "GET") return json2({ account: account || null });
      if (path === "/api/v1/workouts" && ["GET", "POST"].includes(method)) {
        if (!account) return fail2("unauthorized", 401);
        if (method === "GET") {
          const [history, totals] = await DB.batch([
            DB.prepare(`SELECT w.id,w.title,w.minutes,w.completed_on,r.seq syncVersion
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
        const id = crypto.randomUUID();
        await DB.prepare("INSERT INTO workouts (id,user_id,title,minutes,completed_on,created_at) VALUES (?,?,?,?,?,?)").bind(id, account.id, title, minutes, day2, Date.now()).run();
        return json2({ workout: { id, title, minutes, completed_on: day2 } }, 201);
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
          DB.prepare("SELECT id FROM rooms WHERE invite=? AND admission_paused=0").bind(invite),
          DB.prepare("INSERT INTO room_members SELECT id,? FROM rooms WHERE invite=? AND admission_paused=0 AND owner_id<>? ON CONFLICT DO NOTHING").bind(account.id, invite, account.id)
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
        await DB.prepare("INSERT INTO habits VALUES (?,?,?,?)").bind(id, account.id, title, Date.now()).run();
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
