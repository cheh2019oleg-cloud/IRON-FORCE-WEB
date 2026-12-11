// IRON SOCIAL 1.0.0 sidecar. Mounted at /api/v1/social/* before the room
// community() handler; room posts and their legacy endpoints stay untouched.
// Server-side rules enforced here: blocked pairs, suspensions, profile
// visibility (public/followers/private), reported-post hiding for the
// reporter, minor protection (IRON JUNIOR kids have no user accounts at all;
// teen accounts are excluded from discovery and direct messages), DB rate
// limits, and voluntary ecosystem snapshots (own workout / eco activity /
// verified arena result) validated against the caller's own rows. No IRON
// WILL, nutrition, measurement or medical data is read or copied here.
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const kinds = ["post", "result", "workout", "record", "tip", "motivation", "question", "achievement"];
const sources = ["", "athlete", "zero", "arena", "eco"];
const categories = ["harassment", "spam", "fraud", "dangerous", "privacy", "inappropriate", "other"];
const visibilities = ["public", "followers", "private"];
const notifTypes = ["follow", "reaction", "comment", "message", "event"];

function json(body, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow" } });
}
function fail(error, status) { return json({ error }, status); }
function text(value) { return typeof value === "string" ? value.trim() : ""; }
function isUuid(v) { return typeof v === "string" && uuidPattern.test(v); }

function encodeCursor(ts, id) {
  return btoa(`${ts}~${id}`).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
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
  if (!Number.isFinite(raw) || raw <= 0) return 12;
  return Math.min(20, Math.max(1, Math.floor(raw)));
}

async function limited(db, user, action, max) {
  const now = Date.now();
  const row = await db.prepare(`INSERT INTO social_limits VALUES (?,1,?) ON CONFLICT(bucket)
    DO UPDATE SET n=CASE WHEN reset_at<=? THEN 1 ELSE n+1 END,
    reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING n`)
    .bind(`${user}:${action}`, now + 60000, now, now, now + 60000).first();
  return !!row && row.n <= max;
}

async function notify(db, recipient, actor, type, targetType, targetId) {
  if (!recipient || recipient === actor) return;
  const prefRow = await db.prepare("SELECT prefs FROM social_prefs WHERE user_id=?").bind(recipient).first();
  let prefs = {};
  try { prefs = JSON.parse(prefRow?.prefs ?? "{}"); } catch { prefs = {}; }
  if (prefs[type] === false) return;
  await db.prepare("INSERT INTO social_notifications (id,user_id,actor_id,type,target_type,target_id,created_at,read_at) VALUES (?,?,?,?,?,?,?,NULL)")
    .bind(crypto.randomUUID(), recipient, actor, type, targetType, targetId, Date.now()).run();
}

// Visibility fragment for posts by author alias p.author_id with social
// profile sp joined. Bind order: me x5 (blocked a/b, self, follower, reporter).
const postVisible = `p.hidden_at IS NULL AND p.room_id IS NULL
  AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=p.author_id)
  AND NOT EXISTS(SELECT 1 FROM social_blocks b WHERE (b.blocker_id=? AND b.blocked_id=p.author_id) OR (b.blocker_id=p.author_id AND b.blocked_id=?))
  AND (p.author_id=? OR COALESCE(sp.visibility,'public')='public' OR (COALESCE(sp.visibility,'public')='followers' AND EXISTS(SELECT 1 FROM social_follows f WHERE f.follower_id=? AND f.followee_id=p.author_id)))
  AND NOT EXISTS(SELECT 1 FROM post_reports r WHERE r.post_id=p.id AND r.reporter_id=?)`;
const postSelect = `SELECT p.id,p.body,p.kind,p.source,p.source_ref sourceRef,p.created_at createdAt,p.author_id authorId,
  u.name authorName,u.role authorRole,
  (SELECT COUNT(*) FROM post_reactions WHERE post_id=p.id) reactions,
  EXISTS(SELECT 1 FROM post_reactions WHERE post_id=p.id AND user_id=?) reacted,
  EXISTS(SELECT 1 FROM social_saved WHERE post_id=p.id AND user_id=?) saved,
  (SELECT COUNT(*) FROM community_comments c WHERE c.post_id=p.id AND c.hidden_at IS NULL) comments,
  (p.author_id=?) owned, i.data imageData
  FROM community_posts p JOIN users u ON u.id=p.author_id
  LEFT JOIN social_profiles sp ON sp.user_id=p.author_id
  LEFT JOIN post_images i ON i.post_id=p.id`;
const pairBlocked = `EXISTS(SELECT 1 FROM social_blocks b WHERE (b.blocker_id=? AND b.blocked_id=?) OR (b.blocker_id=? AND b.blocked_id=?))`;

async function userRow(db, me, id) {
  return db.prepare(`SELECT u.id,u.name,u.role,s.searchable,COALESCE(sp.bio,'') bio,COALESCE(sp.interests,'') interests,
    COALESCE(sp.visibility,'public') visibility,sp.avatar_data avatarData,cp.specialty,cp.bio coachBio,
    (SELECT COUNT(*) FROM social_follows f WHERE f.followee_id=u.id) followers,
    (SELECT COUNT(*) FROM social_follows f WHERE f.follower_id=u.id) following,
    (SELECT COUNT(*) FROM community_posts p WHERE p.author_id=u.id AND p.hidden_at IS NULL AND p.room_id IS NULL) posts,
    EXISTS(SELECT 1 FROM social_follows f WHERE f.follower_id=? AND f.followee_id=u.id) followingMe,
    EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=u.id) suspended,
    EXISTS(SELECT 1 FROM ai_profiles ap WHERE ap.user_id=u.id AND ap.birth_year IS NOT NULL AND (?-ap.birth_year)<18) minor
    FROM users u JOIN account_settings s ON s.user_id=u.id
    LEFT JOIN social_profiles sp ON sp.user_id=u.id
    LEFT JOIN coach_profiles cp ON cp.user_id=u.id WHERE u.id=?`)
    .bind(me, new Date().getUTCFullYear(), id).first();
}
function publicProfile(row, me) {
  const { avatarData, suspended, minor, searchable, ...rest } = row;
  return { ...rest, isSelf: row.id === me, hasAvatar: !!avatarData, ...(row.id === me ? { avatarData: avatarData ?? null } : {}) };
}
async function visiblePost(db, me, id) {
  const { results } = await db.prepare(`${postSelect} WHERE ${postVisible} AND p.id=?`)
    .bind(me, me, me, me, me, me, me, me, id).all();
  return results[0] ?? null;
}
function feedResponse(rows, limit) {
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return json({ posts: page, nextCursor: rows.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
}

export async function socialRoute(context, url) {
  const { db, account, path, method, read } = context;
  if (!path.startsWith("/api/v1/social/")) return null;
  if (!account) return fail("unauthorized", 401);
  const me = account.id;
  const year = new Date().getUTCFullYear();

  if (path === "/api/v1/social/overview" && method === "GET") {
    const [profile, counts, notif, msg, prefs] = await db.batch([
      db.prepare(`SELECT COALESCE(sp.bio,'') bio,COALESCE(sp.interests,'') interests,COALESCE(sp.visibility,'public') visibility,
        sp.avatar_data avatarData,s.searchable,u.name,u.role FROM users u JOIN account_settings s ON s.user_id=u.id
        LEFT JOIN social_profiles sp ON sp.user_id=u.id WHERE u.id=?`).bind(me),
      db.prepare(`SELECT (SELECT COUNT(*) FROM social_follows WHERE followee_id=?) followers,
        (SELECT COUNT(*) FROM social_follows WHERE follower_id=?) following,
        (SELECT COUNT(*) FROM community_posts WHERE author_id=? AND hidden_at IS NULL AND room_id IS NULL) posts`).bind(me, me, me),
      db.prepare("SELECT COUNT(*) n FROM social_notifications WHERE user_id=? AND read_at IS NULL").bind(me),
      db.prepare(`SELECT COUNT(*) n FROM social_messages m JOIN social_conversations c ON c.id=m.conversation_id
        WHERE (c.user_a=? OR c.user_b=?) AND m.sender_id<>? AND m.read_at IS NULL`).bind(me, me, me),
      db.prepare("SELECT prefs FROM social_prefs WHERE user_id=?").bind(me),
    ]);
    let parsed = {};
    try { parsed = JSON.parse(prefs.results[0]?.prefs ?? "{}"); } catch { parsed = {}; }
    return json({ profile: profile.results[0], counts: counts.results[0], unreadNotifications: notif.results[0].n, unreadMessages: msg.results[0].n, prefs: parsed });
  }

  if (path === "/api/v1/social/profile/me" && method === "GET") {
    const row = await userRow(db, me, me);
    return json({ profile: row ? publicProfile(row, me) : null });
  }
  if (path === "/api/v1/social/profile/me" && method === "PUT") {
    if (!await limited(db, me, "profile", 30)) return fail("rate", 429);
    const input = await read();
    const bio = text(input.bio), interests = text(input.interests);
    const visibility = text(input.visibility);
    if (bio.length > 500 || interests.length > 300 || !visibilities.includes(visibility)) return fail("invalid", 400);
    let avatar = undefined;
    if (Object.hasOwn(input, "avatarData")) {
      avatar = input.avatarData;
      if (avatar !== null && (typeof avatar !== "string" || avatar.length > 140000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(avatar))) return fail("invalid", 400);
    }
    const now = Date.now();
    if (avatar === undefined) {
      await db.prepare(`INSERT INTO social_profiles (user_id,bio,interests,visibility,updated_at) VALUES (?,?,?,?,?)
        ON CONFLICT(user_id) DO UPDATE SET bio=excluded.bio,interests=excluded.interests,visibility=excluded.visibility,updated_at=excluded.updated_at`)
        .bind(me, bio, interests, visibility, now).run();
    } else {
      await db.prepare(`INSERT INTO social_profiles (user_id,bio,interests,visibility,avatar_data,updated_at) VALUES (?,?,?,?,?,?)
        ON CONFLICT(user_id) DO UPDATE SET bio=excluded.bio,interests=excluded.interests,visibility=excluded.visibility,avatar_data=excluded.avatar_data,updated_at=excluded.updated_at`)
        .bind(me, bio, interests, visibility, avatar, now).run();
    }
    return json({ ok: true });
  }

  if (path === "/api/v1/social/people" && method === "GET") {
    const q = text(url.searchParams.get("q")), interest = text(url.searchParams.get("interest")), role = text(url.searchParams.get("role"));
    if (q.length > 80 || interest.length > 80 || (role && !["athlete", "coach"].includes(role))) return fail("invalid", 400);
    const clauses = [`s.searchable=1 AND COALESCE(sp.visibility,'public')<>'private' AND u.id<>?`,
      `NOT EXISTS(SELECT 1 FROM account_suspensions s2 WHERE s2.user_id=u.id)`,
      `NOT EXISTS(SELECT 1 FROM ai_profiles ap WHERE ap.user_id=u.id AND ap.birth_year IS NOT NULL AND (?-ap.birth_year)<18)`,
      `NOT EXISTS(SELECT 1 FROM social_blocks b WHERE b.blocker_id=? AND (b.blocked_id=u.id))`,
      `NOT EXISTS(SELECT 1 FROM social_blocks b WHERE b.blocker_id=u.id AND b.blocked_id=?)`];
    const binds = [me, year, me, me];
    if (role) { clauses.push("u.role=?"); binds.push(role); }
    if (q) { clauses.push("instr(lower(u.name),lower(?))>0"); binds.push(q); }
    if (interest) { clauses.push("instr(lower(COALESCE(sp.interests,'')),lower(?))>0"); binds.push(interest); }
    const { results } = await db.prepare(`SELECT u.id,u.name,u.role,COALESCE(sp.bio,'') bio,COALESCE(sp.interests,'') interests,
      COALESCE(sp.visibility,'public') visibility,sp.avatar_data IS NOT NULL hasAvatar,cp.specialty,cp.bio coachBio,
      (SELECT COUNT(*) FROM social_follows f WHERE f.followee_id=u.id) followers,
      EXISTS(SELECT 1 FROM social_follows f WHERE f.follower_id=? AND f.followee_id=u.id) followingMe
      FROM users u JOIN account_settings s ON s.user_id=u.id
      LEFT JOIN social_profiles sp ON sp.user_id=u.id LEFT JOIN coach_profiles cp ON cp.user_id=u.id
      WHERE ${clauses.join(" AND ")} ORDER BY u.name,u.id LIMIT 30`).bind(me, ...binds).all();
    return json({ people: results });
  }

  const profileMatch = path.match(/^\/api\/v1\/social\/profiles\/([0-9a-f-]{36})$/);
  if (profileMatch && method === "GET") {
    const id = profileMatch[1];
    const row = await userRow(db, me, id);
    if (!row || row.suspended) return fail("missing", 404);
    const [blocked] = await db.batch([db.prepare(`SELECT 1 WHERE ${pairBlocked}`).bind(me, id, id, me)]);
    if (blocked.results.length && id !== me) return fail("missing", 404);
    if (id !== me && row.visibility === "private") {
      return json({ profile: { id: row.id, name: row.name, role: row.role, limited: true, isSelf: false } });
    }
    const restricted = id !== me && row.visibility === "followers" && !row.followingMe;
    const base = publicProfile(row, me);
    if (restricted) delete base.avatarData;
    return json({ profile: { ...base, restricted } });
  }
  const profilePosts = path.match(/^\/api\/v1\/social\/profiles\/([0-9a-f-]{36})\/posts$/);
  if (profilePosts && method === "GET") {
    const id = profilePosts[1];
    const row = await userRow(db, me, id);
    if (!row || row.suspended) return fail("missing", 404);
    if (id !== me && row.visibility === "private") return fail("missing", 404);
    if (id !== me && row.visibility === "followers" && !row.followingMe) return json({ posts: [], nextCursor: null, restricted: true });
    const limit = pageLimit(url);
    const cursor = decodeCursor(url.searchParams.get("cursor"));
    if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
    const { results } = await db.prepare(`${postSelect} WHERE ${postVisible} AND p.author_id=?
      ${cursor ? "AND (p.created_at<? OR (p.created_at=? AND p.id<?))" : ""}
      ORDER BY p.created_at DESC,p.id DESC LIMIT ?`)
      .bind(me, me, me, me, me, me, me, me, id, ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1).all();
    return feedResponse(results, limit);
  }

  const followMatch = path.match(/^\/api\/v1\/social\/follows\/([0-9a-f-]{36})$/);
  if (followMatch && ["PUT", "DELETE"].includes(method)) {
    const target = followMatch[1];
    if (method === "PUT") {
      if (target === me) return fail("invalid", 400);
      if (!await limited(db, me, "follow", 60)) return fail("rate", 429);
      const row = await userRow(db, me, target);
      if (!row || row.suspended) return fail("missing", 404);
      const [blocked] = await db.batch([db.prepare(`SELECT 1 WHERE ${pairBlocked}`).bind(me, target, target, me)]);
      if (blocked.results.length) return fail("missing", 404);
      if (row.visibility === "private") return fail("private", 403);
      const inserted = await db.prepare("INSERT INTO social_follows VALUES (?,?,?) ON CONFLICT DO NOTHING")
        .bind(me, target, Date.now()).run();
      if (inserted.meta.changes) await notify(db, target, me, "follow", "profile", target);
      return json({ ok: true });
    }
    await db.prepare("DELETE FROM social_follows WHERE follower_id=? AND followee_id=?").bind(me, target).run();
    return json({ ok: true });
  }
  if ((path === "/api/v1/social/following" || path === "/api/v1/social/followers") && method === "GET") {
    const mine = path.endsWith("/following");
    const { results } = await db.prepare(`${mine
      ? "SELECT u.id,u.name,u.role,COALESCE(sp.interests,'') interests,COALESCE(sp.visibility,'public') visibility FROM social_follows f JOIN users u ON u.id=f.followee_id"
      : "SELECT u.id,u.name,u.role,COALESCE(sp.interests,'') interests,COALESCE(sp.visibility,'public') visibility FROM social_follows f JOIN users u ON u.id=f.follower_id"}
      LEFT JOIN social_profiles sp ON sp.user_id=u.id
      WHERE f.${mine ? "follower_id" : "followee_id"}=? AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=u.id)
      ORDER BY u.name,u.id LIMIT 100`).bind(me).all();
    return json({ people: results });
  }

  const blockMatch = path.match(/^\/api\/v1\/social\/blocks\/([0-9a-f-]{36})$/);
  if (blockMatch && ["PUT", "DELETE"].includes(method)) {
    const target = blockMatch[1];
    if (method === "DELETE") {
      await db.prepare("DELETE FROM social_blocks WHERE blocker_id=? AND blocked_id=?").bind(me, target).run();
      return json({ ok: true });
    }
    if (target === me) return fail("invalid", 400);
    const row = await db.prepare("SELECT 1 FROM users WHERE id=?").bind(target).first();
    if (!row) return fail("missing", 404);
    await db.batch([
      db.prepare("INSERT INTO social_blocks VALUES (?,?,?) ON CONFLICT DO NOTHING").bind(me, target, Date.now()),
      db.prepare("DELETE FROM social_follows WHERE (follower_id=? AND followee_id=?) OR (follower_id=? AND followee_id=?)").bind(me, target, target, me),
    ]);
    return json({ ok: true });
  }
  if (path === "/api/v1/social/blocks" && method === "GET") {
    const { results } = await db.prepare(`SELECT u.id,u.name,u.role FROM social_blocks b JOIN users u ON u.id=b.blocked_id
      WHERE b.blocker_id=? ORDER BY u.name,u.id LIMIT 100`).bind(me).all();
    return json({ people: results });
  }

  if (path === "/api/v1/social/posts" && method === "POST") {
    if (!await limited(db, me, "post", 10)) return fail("rate", 429);
    const input = await read();
    const kind = input.kind === undefined ? "post" : text(input.kind);
    const source = input.source === undefined ? "" : text(input.source);
    if (!kinds.includes(kind) || !sources.includes(source)) return fail("invalid", 400);
    let body = text(input.body);
    let sourceRef = "", snapshot = "";
    if (source === "athlete" || source === "zero") {
      if (!isUuid(input.workoutId)) return fail("invalid", 400);
      const workout = await db.prepare("SELECT title,minutes,completed_on FROM workouts WHERE id=? AND user_id=?").bind(input.workoutId, me).first();
      if (!workout) return fail("missing", 404);
      sourceRef = input.workoutId;
      snapshot = `${workout.title} · ${workout.minutes} min · ${workout.completed_on}`;
    } else if (source === "eco") {
      if (!isUuid(input.ecoId)) return fail("invalid", 400);
      const eco = await db.prepare("SELECT activity,minutes,activity_day FROM eco_activities WHERE id=? AND user_id=?").bind(input.ecoId, me).first();
      if (!eco) return fail("missing", 404);
      sourceRef = input.ecoId;
      snapshot = `${eco.activity} · ${eco.minutes} min · ${eco.activity_day}`;
    } else if (source === "arena") {
      if (!isUuid(input.eventId)) return fail("invalid", 400);
      const arena = await db.prepare(`SELECT e.title,r.value,r.unit FROM event_results r JOIN community_events e ON e.id=r.event_id
        WHERE r.event_id=? AND r.user_id=? AND r.state='verified' AND e.archived_at IS NULL`).bind(input.eventId, me).first();
      if (!arena) return fail("missing", 404);
      sourceRef = input.eventId;
      snapshot = `${arena.title} · ${arena.value} ${arena.unit}`;
    }
    if (!body && snapshot) body = snapshot;
    if (!body || body.length > 600) return fail("invalid", 400);
    let image = null;
    if (input.imageData !== undefined && input.imageData !== null) {
      image = input.imageData;
      if (typeof image !== "string" || image.length > 262144 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(image)) return fail("invalid", 400);
    }
    const id = crypto.randomUUID(), now = Date.now();
    const statements = [db.prepare("INSERT INTO community_posts (id,author_id,room_id,body,created_at,kind,source,source_ref) VALUES (?,?,NULL,?,?,?,?,?)")
      .bind(id, me, body, now, kind, source, sourceRef)];
    if (image) statements.push(db.prepare("INSERT INTO post_images VALUES (?,?,?)").bind(id, image, now));
    await db.batch(statements);
    return json({ post: { id, body, kind, source, sourceRef, snapshot, createdAt: now } }, 201);
  }

  if (path === "/api/v1/social/feed" && method === "GET") {
    const mode = text(url.searchParams.get("mode")) || "global";
    if (!["global", "following"].includes(mode)) return fail("invalid", 400);
    const limit = pageLimit(url);
    const cursor = decodeCursor(url.searchParams.get("cursor"));
    if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
    const { results } = await db.prepare(`${postSelect} WHERE ${postVisible}
      ${mode === "following" ? `AND (p.author_id=? OR EXISTS(SELECT 1 FROM social_follows f WHERE f.follower_id=? AND f.followee_id=p.author_id))` : ""}
      ${cursor ? "AND (p.created_at<? OR (p.created_at=? AND p.id<?))" : ""}
      ORDER BY p.created_at DESC,p.id DESC LIMIT ?`)
      .bind(me, me, me, me, me, me, me, me, ...(mode === "following" ? [me, me] : []), ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1).all();
    return feedResponse(results, limit);
  }
  if (path === "/api/v1/social/saved" && method === "GET") {
    const limit = pageLimit(url);
    const cursor = decodeCursor(url.searchParams.get("cursor"));
    if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
    const { results } = await db.prepare(`${postSelect} WHERE ${postVisible}
      AND EXISTS(SELECT 1 FROM social_saved sv WHERE sv.post_id=p.id AND sv.user_id=?)
      ${cursor ? "AND (p.created_at<? OR (p.created_at=? AND p.id<?))" : ""}
      ORDER BY p.created_at DESC,p.id DESC LIMIT ?`)
      .bind(me, me, me, me, me, me, me, me, me, ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1).all();
    return feedResponse(results, limit);
  }
  if (path === "/api/v1/social/arena-results" && method === "GET") {
    const { results } = await db.prepare(`SELECT r.event_id eventId,e.title,r.value,r.unit,r.reviewed_at reviewedAt
      FROM event_results r JOIN community_events e ON e.id=r.event_id
      WHERE r.user_id=? AND r.state='verified' AND e.archived_at IS NULL ORDER BY r.reviewed_at DESC LIMIT 20`).bind(me).all();
    return json({ results });
  }

  const postSingle = path.match(/^\/api\/v1\/social\/posts\/([0-9a-f-]{36})$/);
  if (postSingle && method === "GET") {
    const post = await visiblePost(db, me, postSingle[1]);
    return post ? json({ post }) : fail("missing", 404);
  }
  if (postSingle && method === "PUT") {
    const id = postSingle[1];
    const existing = await db.prepare("SELECT author_id authorId,hidden_at hiddenAt FROM community_posts WHERE id=?").bind(id).first();
    if (!existing || existing.hiddenAt) return fail("missing", 404);
    if (existing.authorId !== me) return fail("role", 403);
    const input = await read();
    const body = text(input.body);
    const kind = input.kind === undefined ? null : text(input.kind);
    if (!body || body.length > 600 || (kind !== null && !kinds.includes(kind))) return fail("invalid", 400);
    await db.prepare(`UPDATE community_posts SET body=?${kind ? ",kind=?" : ""} WHERE id=? AND author_id=?`)
      .bind(...(kind ? [body, kind, id, me] : [body, id, me])).run();
    return json({ ok: true });
  }
  if (postSingle && method === "DELETE") {
    const removed = await db.prepare("DELETE FROM community_posts WHERE id=? AND author_id=?").bind(postSingle[1], me).run();
    return removed.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  const postAction = path.match(/^\/api\/v1\/social\/posts\/([0-9a-f-]{36})\/(reaction|save)$/);
  if (postAction && ["PUT", "DELETE"].includes(method)) {
    const [, id, action] = postAction;
    const post = await visiblePost(db, me, id);
    if (!post) return fail("missing", 404);
    if (action === "reaction") {
      if (method === "PUT") {
        if (!await limited(db, me, "reaction", 60)) return fail("rate", 429);
        const inserted = await db.prepare("INSERT INTO post_reactions VALUES (?,?) ON CONFLICT DO NOTHING").bind(id, me).run();
        if (inserted.meta.changes) await notify(db, post.authorId, me, "reaction", "post", id);
      } else {
        await db.prepare("DELETE FROM post_reactions WHERE post_id=? AND user_id=?").bind(id, me).run();
      }
    } else if (method === "PUT") {
      await db.prepare("INSERT INTO social_saved VALUES (?,?,?) ON CONFLICT DO NOTHING").bind(me, id, Date.now()).run();
    } else {
      await db.prepare("DELETE FROM social_saved WHERE user_id=? AND post_id=?").bind(me, id).run();
    }
    return json({ ok: true });
  }

  const commentsPath = path.match(/^\/api\/v1\/social\/posts\/([0-9a-f-]{36})\/comments(?:\/([0-9a-f-]{36}))?$/);
  if (commentsPath) {
    const [, postId, commentId] = commentsPath;
    if (method === "GET" && !commentId) {
      const post = await visiblePost(db, me, postId);
      if (!post) return fail("missing", 404);
      const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit")) || 20));
      const cursor = decodeCursor(url.searchParams.get("cursor"));
      if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
      const { results: top } = await db.prepare(`SELECT c.id,c.body,c.created_at createdAt,c.author_id authorId,u.name authorName,
        (c.author_id=?) owned,(SELECT COUNT(*) FROM community_comments r WHERE r.parent_id=c.id AND r.hidden_at IS NULL) replies
        FROM community_comments c JOIN users u ON u.id=c.author_id
        WHERE c.post_id=? AND c.parent_id IS NULL AND c.hidden_at IS NULL
        AND NOT EXISTS(SELECT 1 FROM social_blocks b WHERE (b.blocker_id=? AND b.blocked_id=c.author_id) OR (b.blocker_id=c.author_id AND b.blocked_id=?))
        ${cursor ? "AND (c.created_at<? OR (c.created_at=? AND c.id<?))" : ""}
        ORDER BY c.created_at DESC,c.id DESC LIMIT ?`)
        .bind(me, postId, me, me, ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1).all();
      const pageRows = top.slice(0, limit);
      let replies = [];
      if (pageRows.length) {
        const marks = pageRows.map(() => "?").join(",");
        replies = (await db.prepare(`SELECT c.id,c.parent_id parentId,c.body,c.created_at createdAt,c.author_id authorId,u.name authorName,(c.author_id=?) owned
          FROM community_comments c JOIN users u ON u.id=c.author_id
          WHERE c.parent_id IN (${marks}) AND c.hidden_at IS NULL ORDER BY c.created_at,c.id LIMIT 200`).bind(me, ...pageRows.map(r => r.id)).all()).results;
      }
      const comments = pageRows.map(c => ({ ...c, replies: replies.filter(r => r.parentId === c.id) }));
      const last = pageRows.at(-1);
      return json({ comments, nextCursor: top.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
    }
    if (method === "POST" && !commentId) {
      if (!await limited(db, me, "comment", 30)) return fail("rate", 429);
      const post = await visiblePost(db, me, postId);
      if (!post) return fail("missing", 404);
      const input = await read();
      const body = text(input.body);
      if (!body || body.length > 500) return fail("invalid", 400);
      let parent = null;
      if (input.parentId !== undefined && input.parentId !== null && input.parentId !== "") {
        if (!isUuid(input.parentId)) return fail("invalid", 400);
        parent = await db.prepare("SELECT author_id FROM community_comments WHERE id=? AND post_id=? AND hidden_at IS NULL")
          .bind(input.parentId, postId).first();
        if (!parent) return fail("missing", 404);
      }
      const id = crypto.randomUUID();
      await db.prepare("INSERT INTO community_comments (id,post_id,author_id,body,created_at,parent_id) VALUES (?,?,?,?,?,?)")
        .bind(id, postId, me, body, Date.now(), parent ? input.parentId : null).run();
      if (parent) await notify(db, parent.author_id, me, "reply", "post", postId);
      else await notify(db, post.authorId, me, "comment", "post", postId);
      return json({ comment: { id, body } }, 201);
    }
    if (method === "DELETE" && commentId) {
      const removed = await db.prepare("DELETE FROM community_comments WHERE id=? AND post_id=? AND author_id=?")
        .bind(commentId, postId, me).run();
      return removed.meta.changes ? json({ ok: true }) : fail("missing", 404);
    }
  }

  if (path === "/api/v1/social/reports" && method === "POST") {
    if (!await limited(db, me, "report", 10)) return fail("rate", 429);
    const input = await read();
    const targetType = text(input.targetType), targetId = text(input.targetId);
    const category = text(input.category), reason = text(input.reason);
    if (!["post", "comment", "profile", "message"].includes(targetType) || !targetId || !categories.includes(category) || reason.length > 240) return fail("invalid", 400);
    const storedReason = (category + (reason ? ": " + reason : "")).slice(0, 240);
    if (targetType === "post") {
      if (!isUuid(targetId) || !(await visiblePost(db, me, targetId))) return fail("missing", 404);
      await db.prepare("INSERT INTO post_reports (post_id,reporter_id,reason,created_at) VALUES (?,?,?,?) ON CONFLICT DO NOTHING").bind(targetId, me, storedReason, Date.now()).run();
    } else if (targetType === "comment") {
      if (!isUuid(targetId)) return fail("invalid", 400);
      const comment = await db.prepare(`SELECT c.author_id authorId,c.post_id postId FROM community_comments c WHERE c.id=? AND c.hidden_at IS NULL`).bind(targetId).first();
      if (!comment || comment.authorId === me) return fail("missing", 404);
      if (!(await visiblePost(db, me, comment.postId))) return fail("missing", 404);
      await db.prepare("INSERT INTO comment_reports VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING").bind(targetId, me, storedReason, Date.now(), null).run();
    } else if (targetType === "profile") {
      if (!isUuid(targetId) || targetId === me) return fail("invalid", 400);
      const target = await db.prepare("SELECT 1 FROM users WHERE id=?").bind(targetId).first();
      if (!target) return fail("missing", 404);
      await db.prepare("INSERT INTO social_reports (id,reporter_id,target_type,target_id,category,reason,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), me, "profile", targetId, category, reason, Date.now()).run();
    } else {
      if (!isUuid(targetId)) return fail("invalid", 400);
      const message = await db.prepare(`SELECT m.sender_id senderId FROM social_messages m JOIN social_conversations c ON c.id=m.conversation_id
        WHERE m.id=? AND (c.user_a=? OR c.user_b=?)`).bind(targetId, me, me).first();
      if (!message || message.senderId === me) return fail("missing", 404);
      await db.prepare("INSERT INTO social_reports (id,reporter_id,target_type,target_id,category,reason,created_at) VALUES (?,?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), me, "message", targetId, category, reason, Date.now()).run();
    }
    return json({ ok: true }, 201);
  }

  if (path === "/api/v1/social/conversations" && method === "GET") {
    const q = text(url.searchParams.get("q"));
    if (q.length > 80) return fail("invalid", 400);
    const { results } = await db.prepare(`SELECT c.id,c.updated_at updatedAt,
      u.id peerId,u.name peerName,u.role peerRole,COALESCE(sp.visibility,'public') peerVisibility,
      (SELECT m.body FROM social_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC,m.id DESC LIMIT 1) lastBody,
      (SELECT m.created_at FROM social_messages m WHERE m.conversation_id=c.id ORDER BY m.created_at DESC,m.id DESC LIMIT 1) lastAt,
      (SELECT COUNT(*) FROM social_messages m WHERE m.conversation_id=c.id AND m.sender_id<>? AND m.read_at IS NULL) unread
      FROM social_conversations c
      JOIN users u ON u.id=CASE WHEN c.user_a=? THEN c.user_b ELSE c.user_a END
      LEFT JOIN social_profiles sp ON sp.user_id=u.id
      WHERE (c.user_a=? OR c.user_b=?)
      AND NOT EXISTS(SELECT 1 FROM social_blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocker_id=u.id AND b.blocked_id=?))
      ${q ? "AND instr(lower(u.name),lower(?))>0" : ""}
      ORDER BY c.updated_at DESC,c.id LIMIT 50`)
      .bind(me, me, me, me, me, me, ...(q ? [q] : [])).all();
    return json({ conversations: results });
  }
  if (path === "/api/v1/social/conversations" && method === "POST") {
    const input = await read();
    const target = text(input.userId);
    if (!isUuid(target) || target === me) return fail("invalid", 400);
    const row = await userRow(db, me, target);
    if (!row || row.suspended || row.minor) return fail("missing", 404);
    const [blocked] = await db.batch([db.prepare(`SELECT 1 WHERE ${pairBlocked}`).bind(me, target, target, me)]);
    if (blocked.results.length) return fail("missing", 404);
    if (row.visibility === "private" && !row.followingMe) {
      const [reverse] = await db.batch([db.prepare("SELECT 1 FROM social_follows WHERE follower_id=? AND followee_id=?").bind(target, me)]);
      if (!reverse.results.length) return fail("private", 403);
    }
    const [a, b] = [me, target].sort();
    const now = Date.now();
    await db.prepare("INSERT INTO social_conversations VALUES (?,?,?,?,?) ON CONFLICT(user_a,user_b) DO NOTHING")
      .bind(crypto.randomUUID(), a, b, now, now).run();
    const conversation = await db.prepare("SELECT id FROM social_conversations WHERE user_a=? AND user_b=?").bind(a, b).first();
    return json({ conversationId: conversation.id, peer: publicProfile(row, me) }, 201);
  }
  const convMatch = path.match(/^\/api\/v1\/social\/conversations\/([0-9a-f-]{36})(?:\/(messages|read))?$/);
  if (convMatch) {
    const [, convId, action] = convMatch;
    const conv = await db.prepare("SELECT user_a,user_b FROM social_conversations WHERE id=?").bind(convId).first();
    if (!conv || (conv.user_a !== me && conv.user_b !== me)) return fail("missing", 404);
    const peer = conv.user_a === me ? conv.user_b : conv.user_a;
    if (action === "messages" && method === "GET") {
      const limit = pageLimit(url);
      const cursor = decodeCursor(url.searchParams.get("before"));
      if (url.searchParams.has("before") && !cursor) return fail("invalid", 400);
      const { results } = await db.prepare(`SELECT id,body,created_at createdAt,sender_id senderId,read_at readAt,(sender_id=?) owned
        FROM social_messages WHERE conversation_id=?
        ${cursor ? "AND (created_at<? OR (created_at=? AND id<?))" : ""}
        ORDER BY created_at DESC,id DESC LIMIT ?`)
        .bind(me, convId, ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1).all();
      const pageRows = results.slice(0, limit).reverse();
      const last = results[limit - 1];
      return json({ messages: pageRows, nextBefore: results.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
    }
    if (action === "messages" && method === "POST") {
      if (!await limited(db, me, "message", 60)) return fail("rate", 429);
      const [blocked] = await db.batch([db.prepare(`SELECT 1 WHERE ${pairBlocked}`).bind(me, peer, peer, me)]);
      if (blocked.results.length) return fail("missing", 404);
      const peerRow = await db.prepare("SELECT 1 FROM users u WHERE u.id=? AND NOT EXISTS(SELECT 1 FROM account_suspensions s WHERE s.user_id=u.id)").bind(peer).first();
      if (!peerRow) return fail("missing", 404);
      const body = text((await read()).body);
      if (!body || body.length > 2000) return fail("invalid", 400);
      const id = crypto.randomUUID(), now = Date.now();
      await db.batch([
        db.prepare("INSERT INTO social_messages VALUES (?,?,?,?,?,NULL)").bind(id, convId, me, body, now),
        db.prepare("UPDATE social_conversations SET updated_at=? WHERE id=?").bind(now, convId),
      ]);
      await notify(db, peer, me, "message", "conversation", convId);
      return json({ message: { id, body, createdAt: now, senderId: me, owned: true } }, 201);
    }
    if (action === "read" && method === "POST") {
      const now = Date.now();
      await db.batch([
        db.prepare("UPDATE social_messages SET read_at=? WHERE conversation_id=? AND sender_id<>? AND read_at IS NULL").bind(now, convId, me),
        db.prepare("UPDATE social_notifications SET read_at=? WHERE user_id=? AND type='message' AND target_type='conversation' AND target_id=? AND read_at IS NULL").bind(now, me, convId),
      ]);
      return json({ ok: true });
    }
  }

  if (path === "/api/v1/social/notifications" && method === "GET") {
    const limit = pageLimit(url);
    const cursor = decodeCursor(url.searchParams.get("cursor"));
    if (url.searchParams.has("cursor") && !cursor) return fail("invalid", 400);
    const [{ results }, unread] = await db.batch([
      db.prepare(`SELECT n.id,n.type,n.target_type targetType,n.target_id targetId,n.created_at createdAt,n.read_at readAt,u.name actorName,u.role actorRole
        FROM social_notifications n JOIN users u ON u.id=n.actor_id WHERE n.user_id=?
        ${cursor ? "AND (n.created_at<? OR (n.created_at=? AND n.id<?))" : ""}
        ORDER BY n.created_at DESC,n.id DESC LIMIT ?`).bind(me, ...(cursor ? [cursor.ts, cursor.ts, cursor.id] : []), limit + 1),
      db.prepare("SELECT COUNT(*) n FROM social_notifications WHERE user_id=? AND read_at IS NULL").bind(me),
    ]);
    const pageRows = results.slice(0, limit);
    const last = pageRows.at(-1);
    return json({ notifications: pageRows, unread: unread.results[0].n, nextCursor: results.length > limit && last ? encodeCursor(last.createdAt, last.id) : null });
  }
  if (path === "/api/v1/social/notifications/unread" && method === "GET") {
    const row = await db.prepare("SELECT COUNT(*) n FROM social_notifications WHERE user_id=? AND read_at IS NULL").bind(me).first();
    return json({ count: row.n });
  }
  if (path === "/api/v1/social/notifications/read" && method === "POST") {
    const id = text((await read()).id);
    if (!isUuid(id)) return fail("invalid", 400);
    const updated = await db.prepare("UPDATE social_notifications SET read_at=? WHERE id=? AND user_id=? AND read_at IS NULL")
      .bind(Date.now(), id, me).run();
    return updated.meta.changes ? json({ ok: true }) : fail("missing", 404);
  }
  if (path === "/api/v1/social/notifications/read-all" && method === "POST") {
    await db.prepare("UPDATE social_notifications SET read_at=? WHERE user_id=? AND read_at IS NULL").bind(Date.now(), me).run();
    return json({ ok: true });
  }
  if (path === "/api/v1/social/prefs" && method === "GET") {
    const row = await db.prepare("SELECT prefs FROM social_prefs WHERE user_id=?").bind(me).first();
    let prefs = {};
    try { prefs = JSON.parse(row?.prefs ?? "{}"); } catch { prefs = {}; }
    return json({ prefs });
  }
  if (path === "/api/v1/social/prefs" && method === "PUT") {
    const input = await read();
    const prefs = {};
    const source = input.prefs && typeof input.prefs === "object" ? input.prefs : input;
    for (const key of notifTypes) if (typeof source[key] === "boolean") prefs[key] = source[key];
    if (!Object.keys(prefs).length) return fail("invalid", 400);
    const current = await db.prepare("SELECT prefs FROM social_prefs WHERE user_id=?").bind(me).first();
    let merged = {};
    try { merged = JSON.parse(current?.prefs ?? "{}"); } catch { merged = {}; }
    await db.prepare("INSERT INTO social_prefs VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET prefs=excluded.prefs")
      .bind(me, JSON.stringify({ ...merged, ...prefs })).run();
    return json({ prefs: { ...merged, ...prefs } });
  }

  return fail("missing", 404);
}
