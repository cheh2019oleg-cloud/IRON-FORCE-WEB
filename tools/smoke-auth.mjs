import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { verifyGoogleIdentity } from "../server/google/identity.ts";

const root = new URL("../", import.meta.url);
const base = "https://iron-force-recovery.invalid";
const mail = [];
const google = process.argv.includes("--google");
const fixture = google ? await generateKeyPair("RS256") : null;
const testKeys = fixture ? createLocalJWKSet({ keys: [await exportJWK(fixture.publicKey)] }) : null;
const audience = "local-google-audience.apps.googleusercontent.com";
let mailReady = false;
const responseSamples = [];
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30",
  modules: true,
  scriptPath: fileURLToPath(new URL("server/worker.mjs", root)),
  d1Databases: ["DB"],
  bindings: { IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_PUBLIC_ORIGIN: base, ...(google && { GOOGLE_WEB_CLIENT_ID: audience }) },
  serviceBindings: {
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
  if (data) {
    headers["Content-Type"] = "application/json";
    if (!native && !bearer) headers.Origin = base;
  }
  if (cookie) headers.Cookie = cookie;
  if (bearer) headers.Authorization = "Bearer " + bearer;
  const result = await runtime.dispatchFetch(base + "/api/v1/" + path, {
    method: method ?? (data ? "POST" : "GET"),
    headers,
    body: data ? JSON.stringify(data) : undefined,
  });
  const value = await result.json();
  assert.equal(result.status, expected, path + ": " + (value.error || value.status || result.status));
  return { value, cookie: result.headers.get("Set-Cookie")?.split(";")[0] };
}

async function mailToken(email, kind) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const message = mail.findLast((m) => m.to[0] === email && m.text.includes("#account-" + kind + "="));
    if (message) return message.text.match(/=([a-f0-9]{64})$/)[1];
    await delay(25);
  }
  assert.fail("Local transport did not receive " + kind);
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
  const webWorkouts = await api("workouts", 200, { cookie: web.cookie });
  assert.ok(webWorkouts.value.workouts.some((entry) => entry.id === operation.id));
  const otherWeb = await api("login", 200, { data: other });
  assert.deepEqual((await api("workouts", 200, { cookie: otherWeb.cookie })).value.workouts, []);

  if (process.argv.includes("--contract")) {
    const bearer = mobile.value.accessToken;
    await api("account/profile", 200, { bearer, method: "PUT", data: { name: user.name, searchable: true } });
    await api("account/support", 201, { bearer, data: { subject: "Recovery question", body: "Sample question" } });
    await api("workouts/" + workout.value.workout.id + "/sets", 201, { bearer, data: { exerciseId: "squat", reps: 10, weightGrams: 0 } });
    await api("nutrition", 201, { bearer, data: { date: "2026-12-06", title: "Sample meal", kcal: 320, proteinGrams: 15, carbGrams: 40, fatGrams: 10 } });
    for (const path of ["/account/export", "/account/support", "/workouts/{workout}/sets", "/nutrition", "/training/records", "/community/people"]) {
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
    console.log("Google challenge isolation, linking, replay rejection, and shared WEB/Android sessions passed.");
  }

  const rotated = await api("auth/mobile/refresh", 200, { native: true, data: { refreshToken: mobile.value.refreshToken } });
  await api("workouts", 401, { bearer: mobile.value.accessToken });
  await api("auth/email/reset/request", 202, { native: true, data: { email: user.email } });
  const reset = await mailToken(user.email, "reset");
  await api("auth/email/reset/confirm", 200, { data: { token: reset, password: randomUUID() } });
  await api("workouts", 401, { bearer: rotated.value.accessToken });
  await api("workouts", 401, { cookie: web.cookie });
  await api("login", 401, { data: user });

  console.log("Email verification, WEB/Android account identity, Sync V2, isolation, token rotation, and password reset passed with local mail capture.");
} finally {
  await runtime.dispose();
}
