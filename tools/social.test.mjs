import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, createHmac, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { Miniflare } from "miniflare";

// IRON SOCIAL 1.0.0 functional acceptance (API level, local Miniflare + D1
// built from database/schema.sql exactly like tools/smoke-auth.mjs).
// Accounts: athlete A, athlete B, coach C, athlete D (privacy/block fixtures).
const root = new URL("../", import.meta.url);
const base = "https://iron-force-recovery.invalid";
const mail = [];
const adminFixture = { id: randomUUID(), secret: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", cookie: "iron_session=" + "c".repeat(64) };
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30",
  modules: true,
  scriptPath: fileURLToPath(new URL("server/worker.mjs", root)),
  d1Databases: ["DB"],
  bindings: {
    IRON_REQUIRE_VERIFIED_EMAIL: "1",
    IRON_AGE_POLICY: "1",
    IRON_PUBLIC_ORIGIN: base,
    IRON_ADMIN_USER_ID: adminFixture.id,
    IRON_ADMIN_TOTP_SECRET: adminFixture.secret,
  },
  serviceBindings: {
    IRON_MAIL: async (request) => {
      if (new URL(request.url).pathname === "/ready") return new Response(null, { status: 204 });
      mail.push(await request.json());
      return new Response(null, { status: 204 });
    },
  },
});

async function api(path, expected, { data, cookie, method } = {}) {
  const headers = {};
  const verb = method ?? (data ? "POST" : "GET");
  if (data) headers["Content-Type"] = "application/json";
  if (!["GET", "HEAD"].includes(verb)) headers.Origin = base;
  if (cookie) headers.Cookie = cookie;
  const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
    method: verb, headers, body: data ? JSON.stringify(data) : undefined,
  });
  const value = await result.json();
  assert.equal(result.status, expected, path + ": " + (value.error || value.status || result.status));
  return { value, cookie: result.headers.get("Set-Cookie")?.split(";")[0] };
}
async function mailToken(email) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const message = mail.findLast((m) => m.to[0] === email && m.text.includes("#account-verify="));
    const link = message?.text.match(/https:\/\/[^\s]+#account-verify=[a-f0-9]{64}/)?.[0];
    if (link) return new URL(link).hash.split("=")[1];
    await delay(25);
  }
  assert.fail("Local transport did not receive verify mail for " + email);
}
function adminCode() {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", Buffer.alloc(20)).update(counter).digest();
  const value = (digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff) % 1_000_000;
  return String(value).padStart(6, "0");
}
const JPEG_1PX = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAADP/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AvwH/2Q==";

try {
  const python = process.platform === "win32" ? "python" : "python3";
  const statements = JSON.parse(execFileSync(python, ["-c", `
from pathlib import Path
import sqlite3, json, sys
sql = ''
statements = []
for path in sys.argv[1:]:
    for line in Path(path).read_text().splitlines(keepends=True):
        sql += line
        if sqlite3.complete_statement(sql):
            statements.append(sql.strip())
            sql = ''
print(json.dumps(statements))
`, fileURLToPath(new URL("database/schema.sql", root))], { encoding: "utf8" }));
  const db = await runtime.getD1Database("DB");
  await db.batch(statements.map((sql) => db.prepare(sql)));
  await db.batch([
    db.prepare("INSERT INTO users VALUES (?,?,'Social Admin','fixture','fixture','coach')").bind(adminFixture.id, "social-admin@recovery.invalid"),
    db.prepare("INSERT INTO account_settings (user_id,email_verified_at) VALUES (?,?)").bind(adminFixture.id, Date.now()),
    db.prepare("INSERT INTO sessions VALUES (?,?,?)").bind(createHash("sha256").update(adminFixture.cookie.split("=")[1]).digest("hex"), adminFixture.id, Date.now() + 900_000),
  ]);

  const password = randomUUID();
  async function makeAccount(email, name, role) {
    const input = { email, name, role, password, birthDate: "1994-05-01" };
    await api("register", 201, { data: input });
    await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(email) } });
    const login = await api("login", 200, { data: input });
    await api("account/profile", 200, { cookie: login.cookie, method: "PUT", data: { name, searchable: true } });
    return { ...input, id: login.value.account.id, cookie: login.cookie };
  }
  const A = await makeAccount("social-a@recovery.invalid", "Social Athlete A", "athlete");
  const B = await makeAccount("social-b@recovery.invalid", "Social Athlete B", "athlete");
  const C = await makeAccount("social-c@recovery.invalid", "Social Coach C", "coach");
  const D = await makeAccount("social-d@recovery.invalid", "Social Athlete D", "athlete");
  console.log("accounts: A,B athletes, C coach, D privacy fixture");

  // 1. Social profile creation + public view
  await api("social/profile/me", 200, { cookie: A.cookie, method: "PUT", data: { bio: "Powerlifter from Kyiv", interests: "powerlifting,calisthenics", visibility: "public" } });
  const aView = (await api("social/profiles/" + A.id, 200, { cookie: B.cookie })).value.profile;
  assert.equal(aView.bio, "Powerlifter from Kyiv");
  assert.equal(aView.followers, 0);
  // coach public info (fixture row in the existing coach_profiles table)
  await db.prepare("INSERT INTO coach_profiles (user_id,specialty,bio) VALUES (?,?,?)").bind(C.id, "Strength coaching", "Ten years of practice").run();
  await api("social/profile/me", 200, { cookie: C.cookie, method: "PUT", data: { bio: "", interests: "squat,deadlift", visibility: "public" } });

  // 2./3. Search athletes and coaches (name, role, interest)
  const byName = (await api("social/people?q=Social", 200, { cookie: B.cookie })).value.people;
  assert.ok(byName.some((p) => p.id === A.id) && byName.some((p) => p.id === C.id));
  const athletes = (await api("social/people?role=athlete", 200, { cookie: B.cookie })).value.people;
  assert.ok(athletes.some((p) => p.id === A.id) && !athletes.some((p) => p.id === C.id));
  const coaches = (await api("social/people?role=coach", 200, { cookie: B.cookie })).value.people;
  assert.ok(coaches.some((p) => p.id === C.id && p.specialty === "Strength coaching"));
  const byInterest = (await api("social/people?interest=powerlifting", 200, { cookie: B.cookie })).value.people;
  assert.deepEqual(byInterest.map((p) => p.id), [A.id]);
  console.log("1-3 profile, athlete search, coach search passed");

  // 4. Follow / unfollow + notification
  await api("social/follows/" + A.id, 200, { cookie: B.cookie, method: "PUT" });
  assert.equal((await api("social/overview", 200, { cookie: A.cookie })).value.counts.followers, 1);
  const aNotifs1 = (await api("social/notifications", 200, { cookie: A.cookie })).value;
  assert.ok(aNotifs1.notifications.some((n) => n.type === "follow" && n.actorName.includes("B")));
  await api("social/follows/" + A.id, 200, { cookie: B.cookie, method: "DELETE" });
  assert.equal((await api("social/overview", 200, { cookie: A.cookie })).value.counts.followers, 0);
  await api("social/follows/" + A.id, 200, { cookie: B.cookie, method: "PUT" });
  console.log("4 follow/unfollow + follow notification passed");

  // 5./6. Text post and photo post
  const post1 = (await api("social/posts", 201, { cookie: A.cookie, data: { body: "First social workout done", kind: "workout" } })).value.post;
  const post2 = (await api("social/posts", 201, { cookie: A.cookie, data: { body: "Progress photo day", kind: "post", imageData: JPEG_1PX } })).value.post;
  const feedB = (await api("social/feed?mode=following", 200, { cookie: B.cookie })).value.posts;
  assert.ok(feedB.some((p) => p.id === post1.id));
  const feedC = (await api("social/feed?mode=global", 200, { cookie: C.cookie })).value.posts;
  assert.ok(feedC.some((p) => p.id === post2.id && p.imageData === JPEG_1PX));
  // invalid image rejected
  await api("social/posts", 400, { cookie: A.cookie, data: { body: "bad", imageData: "data:text/html;base64,PHNjcmlwdD4=" } });
  console.log("5-6 text post, photo post, mime validation passed");

  // 7. Voluntary ecosystem snapshots
  const workout = (await api("workouts", 201, { cookie: A.cookie, data: { title: "Evening squats", minutes: 45, date: "2026-12-10" } })).value.workout;
  const shared = (await api("social/posts", 201, { cookie: A.cookie, data: { body: "", kind: "workout", source: "athlete", workoutId: workout.id } })).value.post;
  assert.equal(shared.snapshot, "Evening squats · 45 min · 2026-12-10");
  assert.equal(shared.body, shared.snapshot);
  await api("social/posts", 404, { cookie: B.cookie, data: { body: "", kind: "workout", source: "athlete", workoutId: workout.id } });
  await api("social/posts", 201, { cookie: A.cookie, data: { body: "Eco run", kind: "workout", source: "eco", ecoId: (await api("community/eco-activities", 201, { cookie: A.cookie, data: { activity: "walk", date: "2026-12-10", minutes: 30 } })).value && (await db.prepare("SELECT id FROM eco_activities WHERE user_id=? ORDER BY rowid DESC LIMIT 1").bind(A.id).first()).id } });
  console.log("7 voluntary workout/eco snapshot + foreign record rejection passed");

  // 8. Reactions + notification
  await api(`social/posts/${post1.id}/reaction`, 200, { cookie: B.cookie, method: "PUT" });
  const reacted = (await api("social/posts/" + post1.id, 200, { cookie: B.cookie })).value.post;
  assert.equal(reacted.reactions, 1); assert.equal(reacted.reacted, 1);
  assert.ok((await api("social/notifications", 200, { cookie: A.cookie })).value.notifications.some((n) => n.type === "reaction"));
  await api(`social/posts/${post1.id}/reaction`, 200, { cookie: B.cookie, method: "DELETE" });
  assert.equal((await api("social/posts/" + post1.id, 200, { cookie: A.cookie })).value.post.reactions, 0);
  console.log("8 reactions passed");

  // 9. Comments and replies
  const comment = (await api(`social/posts/${post1.id}/comments`, 201, { cookie: B.cookie, data: { body: "Strong work" } })).value.comment;
  await api(`social/posts/${post1.id}/comments`, 201, { cookie: A.cookie, data: { body: "Thanks!", parentId: comment.id } });
  const thread = (await api(`social/posts/${post1.id}/comments`, 200, { cookie: C.cookie })).value.comments;
  assert.equal(thread.length, 1);
  assert.equal(thread[0].replies.length, 1);
  assert.equal(thread[0].replies[0].body, "Thanks!");
  console.log("9 comments + threaded replies passed");

  // 10./17. Edit own, cannot edit foreign
  await api("social/posts/" + post1.id, 200, { cookie: A.cookie, method: "PUT", data: { body: "First social workout done (edited)" } });
  assert.equal((await api("social/posts/" + post1.id, 200, { cookie: B.cookie })).value.post.body.includes("edited"), true);
  await api("social/posts/" + post1.id, 403, { cookie: B.cookie, method: "PUT", data: { body: "hijack" } });
  await api("social/posts/" + post1.id, 404, { cookie: B.cookie, method: "DELETE" });
  console.log("10/17 edit own + foreign edit/delete rejection passed");

  // 11. Delete own post
  const temp = (await api("social/posts", 201, { cookie: A.cookie, data: { body: "delete me" } })).value.post;
  await api("social/posts/" + temp.id, 200, { cookie: A.cookie, method: "DELETE" });
  await api("social/posts/" + temp.id, 404, { cookie: A.cookie });
  console.log("11 delete post passed");

  // 12. Save / unsave
  await api(`social/posts/${post1.id}/save`, 200, { cookie: B.cookie, method: "PUT" });
  const saved = (await api("social/saved", 200, { cookie: B.cookie })).value.posts;
  assert.ok(saved.some((p) => p.id === post1.id));
  await api(`social/posts/${post1.id}/save`, 200, { cookie: B.cookie, method: "DELETE" });
  assert.ok(!(await api("social/saved", 200, { cookie: B.cookie })).value.posts.some((p) => p.id === post1.id));
  await api(`social/posts/${post1.id}/save`, 200, { cookie: B.cookie, method: "PUT" });
  console.log("12 save/unsave passed");

  // 13./18. Messages between accounts; third party cannot read
  const conv = (await api("social/conversations", 201, { cookie: B.cookie, data: { userId: A.id } })).value;
  const msg = (await api(`social/conversations/${conv.conversationId}/messages`, 201, { cookie: B.cookie, data: { body: "See you at training" } })).value.message;
  assert.ok(msg.id);
  const convListA = (await api("social/conversations", 200, { cookie: A.cookie })).value.conversations;
  assert.equal(convListA.find((c) => c.id === conv.conversationId).unread, 1);
  await api(`social/conversations/${conv.conversationId}/messages`, 404, { cookie: C.cookie });
  await api(`social/conversations/${conv.conversationId}/messages`, 404, { cookie: C.cookie, data: { body: "intrusion" } });
  const history = (await api(`social/conversations/${conv.conversationId}/messages`, 200, { cookie: A.cookie })).value.messages;
  assert.equal(history.at(-1).body, "See you at training");
  await api(`social/conversations/${conv.conversationId}/read`, 200, { cookie: A.cookie, method: "POST" });
  assert.equal((await api("social/overview", 200, { cookie: A.cookie })).value.unreadMessages, 0);
  console.log("13/18 messages, unread/read, foreign conversation rejection passed");

  // 14. Notifications: list, read, read-all, prefs
  const notifs = (await api("social/notifications", 200, { cookie: A.cookie })).value;
  assert.ok(notifs.unread >= 1);
  const firstUnread = notifs.notifications.find((n) => !n.readAt);
  await api("social/notifications/read", 200, { cookie: A.cookie, data: { id: firstUnread.id } });
  await api("social/prefs", 200, { cookie: A.cookie, method: "PUT", data: { prefs: { reaction: false } } });
  await api("social/notifications/read-all", 200, { cookie: A.cookie, method: "POST" });
  assert.equal((await api("social/notifications/unread", 200, { cookie: A.cookie })).value.count, 0);
  await api("social/prefs", 200, { cookie: A.cookie, method: "PUT", data: { prefs: { reaction: true } } });
  console.log("14 notifications + prefs passed");

  // 16. Reports arrive in moderation (admin operations)
  await api("social/reports", 201, { cookie: B.cookie, data: { targetType: "post", targetId: post2.id, category: "spam", reason: "test spam" } });
  await api("social/reports", 201, { cookie: A.cookie, data: { targetType: "comment", targetId: comment.id, category: "harassment", reason: "test" } });
  await api("social/reports", 201, { cookie: B.cookie, data: { targetType: "profile", targetId: D.id, category: "fraud", reason: "test profile" } });
  const msgReportTarget = (await api(`social/conversations/${conv.conversationId}/messages`, 200, { cookie: A.cookie })).value.messages.at(-1);
  await api("social/reports", 201, { cookie: A.cookie, data: { targetType: "message", targetId: msg.id, category: "harassment", reason: "test message" } });
  void msgReportTarget;
  await api("admin/unlock", 200, { cookie: adminFixture.cookie, data: { code: adminCode() } });
  const overviewAdmin = (await api("admin/overview", 200, { cookie: adminFixture.cookie })).value;
  assert.ok(overviewAdmin.reports.some((r) => r.post_id === post2.id));
  const ops = (await api("admin/operations", 200, { cookie: adminFixture.cookie })).value;
  assert.ok(ops.commentReports.some((r) => r.id === comment.id));
  assert.ok(ops.socialReports.some((r) => r.target_type === "profile" && r.target_id === D.id));
  assert.ok(ops.socialReports.some((r) => r.target_type === "message" && r.target_id === msg.id));
  const profileReport = ops.socialReports.find((r) => r.target_type === "profile");
  await api("admin/social-reports/" + profileReport.id, 200, { cookie: adminFixture.cookie, method: "PUT", data: { decision: "dismiss" } });
  const bNotifs = (await api("social/notifications", 200, { cookie: B.cookie })).value.notifications;
  assert.ok(bNotifs.some((n) => n.type === "moderation"));
  console.log("16 reports to moderation + review notification passed");

  // 19. Private profile protection
  await api("social/profile/me", 200, { cookie: D.cookie, method: "PUT", data: { bio: "secret bio", interests: "", visibility: "private" } });
  assert.ok(!(await api("social/people?q=Social", 200, { cookie: B.cookie })).value.people.some((p) => p.id === D.id));
  const limited = (await api("social/profiles/" + D.id, 200, { cookie: B.cookie })).value.profile;
  assert.equal(limited.limited, true);
  assert.equal(limited.bio, undefined);
  await api("social/profiles/" + D.id + "/posts", 404, { cookie: B.cookie });
  await api("social/follows/" + D.id, 403, { cookie: B.cookie, method: "PUT" });
  console.log("19 private profile protection passed");

  // 20. Age policy (server-side) + minor discovery/DM protection
  await api("register", 403, { data: { email: "child@recovery.invalid", name: "Child", role: "athlete", password, birthDate: "2020-01-01" } });
  await api("register", 403, { data: { email: "teen@recovery.invalid", name: "Teen", role: "athlete", password, birthDate: "2012-01-01", jurisdiction: "UA" } });
  await db.prepare("INSERT INTO ai_profiles (user_id,goal,level,inventory,birth_year,updated_at) VALUES (?,?,?,?,?,?)").bind(D.id, "fitness", "beginner", "[]", new Date().getUTCFullYear() - 14, Date.now()).run();
  await api("social/profile/me", 200, { cookie: D.cookie, method: "PUT", data: { bio: "", interests: "", visibility: "public" } });
  assert.ok(!(await api("social/people?q=Social", 200, { cookie: B.cookie })).value.people.some((p) => p.id === D.id));
  await api("social/conversations", 404, { cookie: B.cookie, data: { userId: D.id } });
  await db.prepare("DELETE FROM ai_profiles WHERE user_id=?").bind(D.id).run();
  console.log("20 age gate + minor discovery/DM protection passed");

  // 15. Blocking hides posts and stops messages/follows
  const dPost = (await api("social/posts", 201, { cookie: D.cookie, data: { body: "D public post" } })).value.post;
  assert.ok((await api("social/feed?mode=global", 200, { cookie: B.cookie })).value.posts.some((p) => p.id === dPost.id));
  await api("social/blocks/" + D.id, 200, { cookie: B.cookie, method: "PUT" });
  assert.ok(!(await api("social/feed?mode=global", 200, { cookie: B.cookie })).value.posts.some((p) => p.id === dPost.id));
  await api("social/conversations", 404, { cookie: B.cookie, data: { userId: D.id } });
  await api("social/follows/" + D.id, 404, { cookie: B.cookie, method: "PUT" });
  await api("social/blocks/" + D.id, 200, { cookie: B.cookie, method: "DELETE" });
  console.log("15 block enforcement passed");

  // 21. Persistence across a fresh login
  const relogin = await api("login", 200, { data: { email: A.email, password: A.password } });
  const meAgain = (await api("social/profile/me", 200, { cookie: relogin.cookie })).value.profile;
  assert.equal(meAgain.bio, "Powerlifter from Kyiv");
  assert.ok((await api("social/posts/" + post1.id, 200, { cookie: relogin.cookie })).value.post);
  console.log("21 persistence after re-login passed");

  // Pagination walk over feed (DB-seeded older posts + cursor)
  const baseTs = Date.now() - 100000;
  for (let i = 0; i < 15; i++) {
    await db.prepare("INSERT INTO community_posts (id,author_id,room_id,body,created_at) VALUES (?,?,?,?,?)")
      .bind(randomUUID(), C.id, null, "pagination fixture " + i, baseTs + i * 1000).run();
  }
  const seen = [];
  let cursor = null;
  for (let page = 0; page < 12; page++) {
    const data = (await api("social/feed?mode=global&limit=5" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""), 200, { cookie: B.cookie })).value;
    seen.push(...data.posts.map((p) => p.id));
    cursor = data.nextCursor;
    if (!cursor) break;
  }
  assert.equal(new Set(seen).size, seen.length, "feed pages must not repeat posts");
  assert.ok(seen.length >= 15);
  console.log("feed cursor pagination passed (" + seen.length + " posts walked)");

  // Rate limit: 10 posts/minute per account on the social API
  let rateLimited = false;
  for (let i = 0; i < 12 && !rateLimited; i++) {
    const res = await runtime.dispatchFetch(base + "/api/v1/social/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: base, Cookie: C.cookie },
      body: JSON.stringify({ body: "rate probe " + i }),
    });
    if (res.status === 429) rateLimited = true;
    await res.json().catch(() => null);
  }
  assert.ok(rateLimited, "post rate limit must trigger");
  console.log("rate limiting passed");

  console.log("IRON SOCIAL API acceptance passed: profiles, search, follows, posts, photos, snapshots, reactions, comments, edit/delete, save, messages, notifications, reports/moderation, privacy, age gates, blocking, persistence, pagination, rate limits.");
} finally {
  await runtime.dispose();
}
