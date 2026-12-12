import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { checkAthleteFlow } from "./web-athlete-flow.mjs";
import { checkAccountLocales } from "./web-account-locales.mjs";
import { checkWebModules } from "./web-module-scenarios.mjs";
import { checkWebSocial } from "./web-social-flow.mjs";
import { checkWebArena } from "./web-arena-flow.mjs";
import { checkWebEco } from "./web-eco-flow.mjs";
import { checkWebCoach } from "./web-coach-flow.mjs";
import { checkWebRoom } from "./web-room-flow.mjs";
import { Miniflare } from "miniflare";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { createGeminiWorker } from "../server/ai/gemini-worker.ts";
import { verifyGoogleIdentity } from "../server/google/identity.ts";

const root = new URL("../", import.meta.url);
const base = "https://iron-force-recovery.invalid";
const mail = [];
const google = process.argv.includes("--google");
const ai = process.argv.includes("--ai");
const webModules = process.argv.includes("--web-modules");
assert.ok(!google || !ai, "Run separate Google Sign-In and AI fixtures");
let geminiCalls = 0;
let cloudCalls = 0;
const gemini = createGeminiWorker({ GEMINI_API_KEY: "test-provider-key" }, async (url, init) => {
  assert.match(url, /models\/gemini-3\.5-flash-lite:generateContent$/);
  assert.equal(init.headers["x-goog-api-key"], "test-provider-key");
  const payload = JSON.parse(init.body);
  assert.ok(!/fixture|sessions":|minutes":|recentSessions|email|password|@/.test(JSON.stringify(payload.contents)));
  if (++geminiCalls === 3) return new Response(null, { status: 429 });
  const schema = payload.generationConfig.responseJsonSchema;
  const selected = schema.required.includes("focus") ? { focus: "sessions" } : { first: "bridge", volume: "standard" };
  return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify(selected) }] } }] });
});
const fixture = google ? await generateKeyPair("RS256") : null;
const testKeys = fixture ? createLocalJWKSet({ keys: [await exportJWK(fixture.publicKey)] }) : null;
const audience = "local-google-audience.apps.googleusercontent.com";
const adminFixture = { id: randomUUID(), secret: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", cookie: "iron_session=" + "c".repeat(64) };
let mailReady = false;
const responseSamples = [];
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30",
  modules: true,
  scriptPath: fileURLToPath(new URL(ai ? "tools/worker-ai-fixture.mjs" : "server/worker.mjs", root)),
  d1Databases: ["DB"],
  ...(webModules && { assets: {
    directory: fileURLToPath(new URL("public/", root)),
    routerConfig: { static_routing: { user_worker: ["/api/*"] }, has_user_worker: true },
    assetConfig: { not_found_handling: "single-page-application" },
  } }),
  bindings: { IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_PUBLIC_ORIGIN: base, ...(google && { GOOGLE_WEB_CLIENT_ID: audience }),
    ...(webModules && { IRON_ADMIN_USER_ID: adminFixture.id, IRON_ADMIN_TOTP_SECRET: adminFixture.secret }),
    ...(ai && { IRON_AI_GEMINI_TRIAL: "1", IRON_AI_GEMINI_DAILY_LIMIT: "3", IRON_AI_DAILY_LIMIT: "2" }) },
  serviceBindings: {
    ...(ai && {
      IRON_GEMINI: (request) => gemini.fetch(request),
      IRON_AI_FIXTURE: async (request) => {
        const payload = await request.json();
        const input = JSON.parse(payload.messages[1].content);
        assert.deepEqual(Object.keys(input).sort(), ["allowed", "mode"]);
        return Response.json({ response: ++cloudCalls === 1 ?
          { first: "wall-pushup", volume: "lighter" } : { unexpected: true } });
      },
    }),
    ...(google && { IRON_GOOGLE: async (request) => {
      const { token, nonce } = await request.json();
      try {
        return Response.json(await verifyGoogleIdentity(token, audience, nonce, testKeys));
      } catch {
        return new Response(null, { status: 401 });
      }
    } }),
    IRON_MAIL: async (request) => {
      if (new URL(request.url).pathname === "/ready") return new Response(null, { status: mailReady ? 204 : 503 });
      mail.push(await request.json());
      return new Response(null, { status: 204 });
    },
  },
});

async function api(path, expected, { data, cookie, bearer, native = false, method } = {}) {
  const headers = {};
  const verb = method ?? (data ? "POST" : "GET");
  if (data) headers["Content-Type"] = "application/json";
  if (!native && !bearer && !["GET", "HEAD"].includes(verb)) headers.Origin = base;
  if (cookie) headers.Cookie = cookie;
  if (bearer) headers.Authorization = "Bearer " + bearer;
  const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
    method: verb,
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });
  const value = await result.json();
  assert.equal(result.status, expected, path + ": " + (value.error || value.status || result.status));
  return { value, cookie: result.headers.get("Set-Cookie")?.split(";")[0] };
}

async function mailLink(email, kind, previous = null) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const message = mail.findLast((m) => m.to[0] === email && m.text.includes("#account-" + kind + "="));
    const link = message?.text.match(/https:\/\/[^\s]+#account-(?:verify|reset)=[a-f0-9]{64}/)?.[0];
    if (link) {
      const url = new URL(link);
      if (url.hash.split("=")[1] !== previous) return url;
    }
    await delay(25);
  }
  assert.fail("Local transport did not receive " + kind);
}
async function mailToken(email, kind, previous) {
  return (await mailLink(email, kind, previous)).hash.split("=")[1];
}

try {
  const statements = JSON.parse(execFileSync("python3", ["-c", `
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
`, fileURLToPath(new URL("database/schema.sql", root)),
    ...(google ? [fileURLToPath(new URL("database/next/0023_google_identity.sql", root))] : [])], { encoding: "utf8" }));
  const db = await runtime.getD1Database("DB");
  await db.batch(statements.map((sql) => db.prepare(sql)));

  const password = randomUUID();
  const user = { email: google ? "iron-force-local-fixture@gmail.com" : "athlete@recovery.invalid", name: "Recovery Athlete", role: "athlete", password };
  const other = { ...user, email: "other@recovery.invalid", name: "Recovery Other" };
  assert.equal((await api("ready", 503)).value.status, "configuration_required");
  await api("register", 503, { data: user });
  assert.equal(await db.prepare("SELECT count(*) AS accounts FROM users").first("accounts"), 0);
  mailReady = true;
  const ready = await api("ready", 200);
  assert.equal(ready.value.status, "ready");

  for (const account of [user, other]) {
    await api("register", 201, { data: account });
    await api("login", 403, { data: account });
    const token = await mailToken(account.email, "verify");
    await api("auth/email/verify/confirm", 200, { data: { token } });
    await api("auth/email/verify/confirm", 400, { data: { token } });
  }

  const web = await api("login", 200, { data: user });
  const mobile = await api("auth/mobile/login", 200, { native: true, data: { ...user, device: "Recovery Android" } });
  assert.ok(web.cookie);
  assert.equal(web.value.account.id, mobile.value.account.id);
  const workout = await api("workouts", 201, {
    cookie: web.cookie, data: { title: "Recovery workout", minutes: 20, date: "2026-12-06" },
  });
  const synced = await api("sync/pull?cursor=0", 200, { bearer: mobile.value.accessToken });
  assert.equal(synced.value.version, 2);
  assert.ok(synced.value.changes.some((change) => change.id === workout.value.workout.id));
  const operation = {
    operationId: randomUUID(), entity: "workout", id: randomUUID(), action: "upsert", baseVersion: 0,
    expectedAccountId: web.value.account.id,
    data: { title: "From Android", minutes: 12, date: "2026-12-06" },
  };
  const first = await api("sync/push", 200, { bearer: mobile.value.accessToken, data: operation });
  const retry = await api("sync/push", 200, { bearer: mobile.value.accessToken, data: operation });
  assert.equal(first.value.version, retry.value.version);
  const conflictOperationId = randomUUID();
  const conflict = await api("sync/push", 409, {
    bearer: mobile.value.accessToken,
    data: {
      ...operation,
      operationId: conflictOperationId,
      data: { title: "Stale Android workout", minutes: 14, date: "2026-12-06" },
    },
  });
  assert.equal(conflict.value.error, "conflict");
  assert.equal(conflict.value.operationId, conflictOperationId);
  assert.equal(conflict.value.current.entity, "workout");
  assert.equal(conflict.value.current.id, operation.id);
  assert.equal(conflict.value.current.deleted, false);
  assert.equal(conflict.value.current.data.title, "From Android");
  assert.equal(typeof conflict.value.current.data.createdAt, "number");
  assert.equal(conflict.value.current.data.sourceId, null);
  const reused = await api("sync/push", 409, {
    bearer: mobile.value.accessToken,
    data: { ...operation, data: { ...operation.data, title: "Changed after receipt" } },
  });
  assert.equal(reused.value.error, "operation_reused");
  const webWorkouts = await api("workouts", 200, { cookie: web.cookie });
  assert.ok(webWorkouts.value.workouts.some((entry) => entry.id === operation.id));
  const otherWeb = await api("login", 200, { data: other });
  assert.deepEqual((await api("workouts", 200, { cookie: otherWeb.cookie })).value, {
    workouts: [], summary: { sessions: 0, minutes: 0 },
  });

  if (process.argv.includes("--contract")) {
    const bearer = mobile.value.accessToken;
    await api("account/profile", 200, { bearer, method: "PUT", data: { name: user.name, searchable: true } });
    await api("account/support", 201, { bearer, data: { subject: "Recovery question", body: "Sample question" } });
    await api("workouts/" + workout.value.workout.id + "/sets", 201, { bearer, data: { exerciseId: "squat", reps: 10, weightGrams: 0 } });
    await api("nutrition", 201, { bearer, data: { date: "2026-12-06", title: "Sample meal", kcal: 320, proteinGrams: 15, carbGrams: 40, fatGrams: 10 } });
    for (const path of ["/workouts", "/account/export", "/account/support", "/workouts/{workout}/sets", "/nutrition", "/training/records", "/community/people"]) {
      const route = path.replace("{workout}", workout.value.workout.id);
      const query = path === "/community/people" ? "?q=Recovery" : path === "/nutrition" ? "?day=2026-12-06" : "";
      const result = await api(route.slice(1) + query, 200, { bearer: mobile.value.accessToken });
      responseSamples.push({ path, value: result.value });
    }
    execFileSync("python3", [fileURLToPath(new URL("tools/check-android-contract.py", root)), "--samples"], {
      input: JSON.stringify(responseSamples), stdio: ["pipe", "inherit", "inherit"],
    });
  }

  assert.equal((await api("auth/google/web/config", 200)).value.clientId, google ? audience : null);
  if (google) {
    const googleRoute = (platform, action) => `auth/google/${platform}/${action}`;
    async function credential(nonce, email = user.email) {
      return new SignJWT({ nonce, email, email_verified: true })
        .setProtectedHeader({ alg: "RS256" })
        .setIssuer("https://accounts.google.com").setAudience(audience)
        .setSubject("test-google-subject").setIssuedAt().setExpirationTime("2m")
        .sign(fixture.privateKey);
    }
    async function challenge(platform, purpose, cookie) {
      return (await api(googleRoute(platform, "challenge"), 200, {
        cookie, native: platform === "mobile", data: { purpose },
      })).value.nonce;
    }

    let nonce = await challenge("web", "login");
    await api(googleRoute("web", "login"), 401, { data: { nonce, credential: await credential(nonce) } });
    nonce = await challenge("web", "link", web.cookie);
    await api(googleRoute("web", "link"), 401, { cookie: web.cookie, data: { nonce, password, credential: await credential(nonce, "different@gmail.com") } });
    nonce = await challenge("web", "link", web.cookie);
    const link = { nonce, password, credential: await credential(nonce) };
    await api(googleRoute("web", "link"), 400, { cookie: otherWeb.cookie, data: link });
    await api(googleRoute("web", "link"), 200, { cookie: web.cookie, data: link });
    await api(googleRoute("web", "link"), 400, { cookie: web.cookie, data: link });
    nonce = await challenge("web", "login");
    const login = { nonce, credential: await credential(nonce), device: "Google Android test" };
    await api(googleRoute("mobile", "login"), 400, { native: true, data: login });
    await api(googleRoute("web", "login"), 403, { native: true, data: login });
    const googleWeb = await api(googleRoute("web", "login"), 200, { data: login });
    assert.equal(googleWeb.value.account.id, web.value.account.id);
    nonce = await challenge("mobile", "login");
    const googleMobile = await api(googleRoute("mobile", "login"), 200, {
      native: true, data: { ...login, nonce, credential: await credential(nonce) },
    });
    assert.equal(googleMobile.value.account.id, web.value.account.id);
    const records = await api("workouts", 200, { bearer: googleMobile.value.accessToken });
    assert.ok(records.value.workouts.some((entry) => entry.id === workout.value.workout.id));
    await db.prepare("DROP TABLE google_challenges").run();
    assert.equal((await api("ready", 503)).value.status, "database_unavailable");
    console.log("Google challenge isolation, linking, replay rejection, shared session contract, and schema readiness passed.");
  }

  if (ai) {
    const prefs = { goal: "strength", level: "beginner", equipment: "bodyweight" };
    await api("training/profile", 200, { cookie: web.cookie, method: "PUT", data: prefs });
    await api("training/profile", 200, { cookie: otherWeb.cookie, method: "PUT", data: prefs });
    const coachId = randomUUID(), roomId = randomUUID(), assignment = randomUUID();
    await db.batch([
      db.prepare("INSERT INTO users VALUES (?,?,'Coach','test-hash','test-salt','coach')").bind(coachId, "coach@fixture.invalid"),
      db.prepare("INSERT INTO rooms(id,owner_id,title,description,invite) VALUES (?,?,'Fixture room','Fixture','invite')").bind(roomId, coachId),
      db.prepare("INSERT INTO plan_assignments VALUES (?,?,?,?,'PRIVATE fixture title','[]',1)").bind(assignment, web.value.account.id, coachId, roomId),
    ]);
    const guidance = async (locale, data = {}, cookie = web.cookie) =>
      (await api("training/guidance", 200, { cookie, data: { model: true, locale, ...data } })).value;
    const first = await guidance("uk");
    assert.equal(first.engine, "model");
    assert.equal(first.items[0].exercise, "bridge");
    assert.equal(first.volume, "lighter");
    await db.prepare("INSERT INTO room_members VALUES (?,?)").bind(roomId, web.value.account.id).run();
    const coach = await guidance("en");
    assert.equal(coach.mode, "coach");
    assert.equal(coach.focus, "sessions");
    assert.equal(coach.report.id, assignment);
    assert.equal(coach.report.title, "PRIVATE fixture title");
    assert.equal(Object.hasOwn(coach, "items"), false);
    await db.prepare("DELETE FROM room_members WHERE room_id=? AND user_id=?").bind(roomId, web.value.account.id).run();
    assert.equal((await guidance("ru")).items[0].exercise, "wall-pushup");
    assert.equal((await guidance("zh-Hant")).engine, "rules");
    assert.equal((await guidance("uk", {}, otherWeb.cookie)).engine, "rules");
    assert.equal(geminiCalls, 3);
    assert.equal(cloudCalls, 2);
    console.log("IRON AI tests passed: Gemini first, provider fallback, deterministic limits, both modes and four locales.");
  }

  if (webModules) {
    await db.batch([
      db.prepare("INSERT INTO users VALUES (?,?,'Recovery Owner','fixture','fixture','coach')").bind(adminFixture.id, "owner@recovery.invalid"),
      db.prepare("INSERT INTO account_settings (user_id,email_verified_at) VALUES (?,?)").bind(adminFixture.id, Date.now()),
      db.prepare("INSERT INTO sessions VALUES (?,?,?)").bind(
        createHash("sha256").update(adminFixture.cookie.split("=")[1]).digest("hex"), adminFixture.id, Date.now() + 900_000,
      ),
    ]);
    const appOrigin = await runtime.ready;
    await checkAthleteFlow(api, db, { web, otherWeb, origin: appOrigin });
    await checkWebModules(api, db, mailToken, { user, web, otherWeb, appOrigin, adminCookie: adminFixture.cookie });
    if (process.argv.includes("--social")) await checkWebSocial(api, db, mailToken, { web, otherWeb, other, appOrigin });
    if (process.argv.includes("--arena")) await checkWebArena(api, db, mailToken, { web, otherWeb, other, appOrigin });
    if (process.argv.includes("--eco")) await checkWebEco(api, db, mailToken, { web, otherWeb, other, appOrigin });
    if (process.argv.includes("--coach")) await checkWebCoach(api, db, mailToken, { web, otherWeb, other, appOrigin });
    if (process.argv.includes("--room")) await checkWebRoom(api, db, mailToken, { web, otherWeb, other, appOrigin });
    await checkAccountLocales(appOrigin, mailLink);

    const restored = await api("login", 200, { data: other });
    const disposableUser = restored.value.account.id;
    const date = new Date().toISOString().slice(0, 10);
    await api("workouts", 201, { cookie: restored.cookie, data: { title: "Deletion fixture", minutes: 15, date } });
    await api("nutrition", 201, { cookie: restored.cookie, data: {
      title: "Deletion fixture meal", date, kcal: 240, proteinGrams: 10, carbGrams: 32, fatGrams: 8,
    } });
    await api("habits", 201, { cookie: restored.cookie, data: { title: "Deletion fixture habit" } });
    const personalExport = (await api("account/export", 200, { cookie: restored.cookie })).value;
    assert.equal(personalExport.account.id, disposableUser);
    assert.equal(personalExport.data.workouts.length, 1);
    assert.equal(personalExport.data.nutrition.length, 1);
    assert.equal(personalExport.data.habits.length, 1);
    await api("account/delete", 200, { cookie: restored.cookie, data: { confirm: "DELETE", password: other.password } });
    await api("account/export", 401, { cookie: restored.cookie });
    await api("login", 401, { data: other });
    const retained = await db.prepare(`SELECT
      (SELECT COUNT(*) FROM users WHERE id=?) +
      (SELECT COUNT(*) FROM account_settings WHERE user_id=?) +
      (SELECT COUNT(*) FROM workouts WHERE user_id=?) +
      (SELECT COUNT(*) FROM nutrition_entries WHERE user_id=?) +
      (SELECT COUNT(*) FROM habits WHERE user_id=?) +
      (SELECT COUNT(*) FROM sessions WHERE user_id=?) +
      (SELECT COUNT(*) FROM sync_records WHERE user_id=?) AS remaining`).bind(...Array(7).fill(disposableUser)).first();
    assert.equal(retained.remaining, 0);
    console.log("Account export and deletion passed: credentials and session invalidated, tested D1 records removed.");
  }

  const rotated = await api("auth/mobile/refresh", 200, { native: true, data: { refreshToken: mobile.value.refreshToken } });
  await api("workouts", 401, { bearer: mobile.value.accessToken });
  await api("auth/email/reset/request", 202, { native: true, data: { email: user.email } });
  const reset = await mailToken(user.email, "reset");
  await api("auth/email/reset/request", 202, { data: { email: user.email } });
  const laterReset = await mailToken(user.email, "reset", reset);
  const newPassword = randomUUID();
  await api("auth/email/reset/confirm", 200, { data: { token: reset, password: newPassword } });
  await api("auth/email/reset/confirm", 400, { data: { token: reset, password: randomUUID() } });
  await api("auth/email/reset/confirm", 400, { data: { token: laterReset, password: randomUUID() } });
  await api("login", 200, { data: { ...user, password: newPassword } });
  await api("workouts", 401, { bearer: rotated.value.accessToken });
  await api("workouts", 401, { cookie: web.cookie });
  await api("login", 401, { data: user });

  console.log("Email verification, WEB/Android account identity, Sync V2, isolation, token rotation, and password reset passed with local mail capture.");
} finally {
  await runtime.dispose();
}
