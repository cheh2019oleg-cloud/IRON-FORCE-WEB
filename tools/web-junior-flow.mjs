import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac, pbkdf2Sync, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { chromium } from "playwright-core";

const root = new URL("../", import.meta.url);
const local = (name) => fileURLToPath(new URL(name, root));
const shots = process.env.JUNIOR_SCREENSHOTS || "C:/Users/getma/AppData/Local/Temp/kilo/junior-shots";
mkdirSync(shots, { recursive: true });
const origin = "https://iron-force-junior.invalid";
const ownerId = randomUUID();
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30", modules: true, scriptPath: local("server/worker.mjs"), d1Databases: ["DB"],
  assets: { directory: local("public"), routerConfig: { static_routing: { user_worker: ["/api/*"] }, has_user_worker: true }, assetConfig: { not_found_handling: "single-page-application" } },
  bindings: { IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_AGE_POLICY: "1", IRON_JUNIOR: "1", IRON_TEEN_AGE_RULES: "{}", IRON_PUBLIC_ORIGIN: origin, IRON_ADMIN_USER_ID: ownerId, IRON_ADMIN_TOTP_SECRET: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
  serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
});
async function api(path, status, { cookie, method = "GET", data } = {}) {
  const headers = { ...(cookie && { Cookie: cookie }) };
  if (method !== "GET") headers.Origin = origin;
  if (data) headers["Content-Type"] = "application/json";
  const res = await runtime.dispatchFetch(`${origin}/api/v1/${path}`, { method, headers, body: data && JSON.stringify(data) });
  const value = await res.json().catch(() => ({}));
  assert.equal(res.status, status, `${method} ${path}: ${value.error ?? res.status}`);
  return { value, cookie: res.headers.get("Set-Cookie")?.split(";")[0] };
}
const password = randomUUID();
async function fixture(id, label, role, db) {
  const email = `${label}@juniorflow.invalid`, salt = randomUUID();
  const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
  await db.batch([
    db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?)").bind(id, email, label, hash, salt, role),
    db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?)").bind(id, Date.now()),
    db.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?)").bind(id, "1990-01-01", "backfill", Date.now()),
  ]);
  const { cookie } = await api("login", 200, { method: "POST", data: { email, password } });
  return { id, email, cookie };
}
let browser;
try {
  const sql = JSON.parse(execFileSync("python3", ["-c", `
from pathlib import Path
import json, sqlite3, sys
sql, statements = '', []
for name in sys.argv[1:]:
    for line in Path(name).read_text().splitlines(keepends=True):
        sql += line
        if sqlite3.complete_statement(sql):
            statements.append(sql.strip())
            sql = ''
print(json.dumps(statements))
`, local("database/schema.sql"), local("database/next/0023_google_identity.sql")], { encoding: "utf8" }));
  const db = await runtime.getD1Database("DB");
  await db.batch(sql.map((s) => db.prepare(s)));
  const owner = await fixture(ownerId, "owner", "athlete", db);
  const coach = await fixture(randomUUID(), "coach", "coach", db);
  const guardian = await fixture(randomUUID(), "guardian", "athlete", db);
  const { value: room } = await api("rooms", 201, { cookie: coach.cookie, method: "POST", data: { title: "Junior Flow Team", description: "flow" } });
  const invite = (await api("junior/invitations", 201, { cookie: coach.cookie, method: "POST", data: { roomId: room.room.id, guardianId: guardian.id } })).value;
  const policy = (await api("junior/policy", 200)).value;
  await api(`junior/invitations/${invite.id}/consent`, 200, { cookie: guardian.cookie, method: "POST", data: { consentVersion: policy.consentVersion, consent: true, jurisdiction: "UA", permissions: { profile: true, attendance: true, progress: true, "coach-notes": true, achievements: true, schedule: true } } });
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const mac = createHmac("sha1", Buffer.alloc(20)).update(counter).digest();
  const code = String((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1000000).padStart(6, "0");
  await api("admin/unlock", 200, { cookie: owner.cookie, method: "POST", data: { code } });
  await api(`junior/invitations/${invite.id}/approve`, 200, { cookie: owner.cookie, method: "POST", data: { guardianAndCoachVerified: true } });
  const yr = new Date().getUTCFullYear();
  await api(`junior/invitations/${invite.id}/profile`, 201, { cookie: guardian.cookie, method: "POST", data: { nickname: "Flow Junior", birthDate: `${yr - 7}-03-04` } });
  await api(`junior/profiles/${invite.id}/activity`, 201, { cookie: coach.cookie, method: "POST", data: { activity: "coordination", day: new Date().toISOString().slice(0, 10) } });

  const browserOrigin = (await runtime.ready).origin;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--disable-dev-shm-usage"] });
  async function loginPage(accountSeed, viewport) {
    const ctx = await browser.newContext({ viewport, serviceWorkers: "block" });
    await ctx.addCookies([{ name: "iron_session", value: accountSeed.cookie.split("=")[1], url: browserOrigin }]);
    await ctx.addInitScript(() => localStorage.setItem("iron-locale", "uk"));
    return ctx.newPage();
  }
  const coachPage = await loginPage(coach, { width: 1280, height: 900 });
  coachPage.setDefaultTimeout(15000);
  await coachPage.goto(`${browserOrigin}/junior`, { waitUntil: "domcontentloaded" });
  await coachPage.getByRole("button", { name: "Вікові групи" }).click();
  await coachPage.locator('.junior-cabinet input[name="name"]').fill("Flow група 6-8");
  await coachPage.getByRole("button", { name: "Створити групу" }).click();
  await coachPage.getByText("Flow група 6-8").waitFor();
  await coachPage.screenshot({ path: `${shots}/01-coach-groups.png`, fullPage: true });
  await coachPage.getByRole("button", { name: "Каталог вправ" }).click();
  await coachPage.getByText("Ходіння по лінії").waitFor();
  await coachPage.screenshot({ path: `${shots}/02-coach-catalog.png`, fullPage: true });
  await coachPage.getByRole("button", { name: "Тренувальні програми" }).click();
  await coachPage.locator('.junior-cabinet input[name="title"]').fill("Flow програма");
  await coachPage.locator('.junior-cabinet input[name="ex-walk-line-relay"]').check();
  await coachPage.getByRole("button", { name: "Створити безпечну програму" }).click();
  await coachPage.getByText("Flow програма").waitFor();
  await coachPage.screenshot({ path: `${shots}/03-coach-program.png`, fullPage: true });

  const guardianPage = await loginPage(guardian, { width: 390, height: 844 });
  guardianPage.setDefaultTimeout(15000);
  await guardianPage.goto(`${browserOrigin}/junior`, { waitUntil: "domcontentloaded" });
  await guardianPage.getByRole("button", { name: "Звіти для батьків" }).click();
  await guardianPage.getByRole("button", { name: "Сформувати звіт для представника" }).click();
  await guardianPage.getByText("Flow Junior").waitFor();
  await guardianPage.screenshot({ path: `${shots}/04-guardian-report-mobile.png`, fullPage: true });
  await guardianPage.getByRole("button", { name: "Досягнення" }).click();
  await guardianPage.getByText("Перший спортивний крок").waitFor();
  await guardianPage.screenshot({ path: `${shots}/05-guardian-achievements.png`, fullPage: true });
  console.log("WEB JUNIOR FLOW PASSED");
} finally {
  await browser?.close();
  await runtime.dispose();
}
