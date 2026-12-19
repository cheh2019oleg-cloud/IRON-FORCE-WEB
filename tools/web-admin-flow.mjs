import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac, pbkdf2Sync, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { chromium } from "playwright-core";

const root = new URL("../", import.meta.url);
const local = (name) => fileURLToPath(new URL(name, root));
const shots = process.env.ADMIN_SCREENSHOTS || "C:/Users/getma/AppData/Local/Temp/kilo/admin-shots";
mkdirSync(shots, { recursive: true });
const origin = "https://iron-force-admin.invalid";
const ownerId = randomUUID();
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30", modules: true, scriptPath: local("server/worker.mjs"), d1Databases: ["DB"],
  assets: { directory: local("public"), routerConfig: { static_routing: { user_worker: ["/api/*"] }, has_user_worker: true }, assetConfig: { not_found_handling: "single-page-application" } },
  bindings: { IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_AGE_POLICY: "1", IRON_JUNIOR: "1", IRON_PUBLIC_ORIGIN: origin, IRON_ADMIN_USER_ID: ownerId, IRON_ADMIN_TOTP_SECRET: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" },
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
function totpCode(secret) {
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0, val = 0; const out = [];
  for (const ch of secret.toUpperCase().replace(/=+$/, "")) { val = (val << 5) | ABC.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >> (bits - 8)) & 255); bits -= 8; } }
  const step = Math.floor(Date.now() / 30000), buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", Buffer.from(out)).update(buf).digest();
  const off = mac[19] & 15;
  return String((mac.readUInt32BE(off) & 0x7fffffff) % 1000000).padStart(6, "0");
}
async function fixture(id, label, role, db) {
  const email = `${label}@adminflow.invalid`, salt = randomUUID();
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
  const owner = await fixture(ownerId, "ownerflow", "athlete", db);
  const target = await fixture(randomUUID(), "targetflow", "athlete", db);

  const browserOrigin = (await runtime.ready).origin;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--disable-dev-shm-usage"] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: "block" });
  await ctx.addCookies([{ name: "iron_session", value: owner.cookie.split("=")[1], url: browserOrigin }]);
  await ctx.addInitScript(() => localStorage.setItem("iron-locale", "uk"));
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);

  // Direct /admin URL: owner sees the unlock form (no separate admin login).
  await page.goto(`${browserOrigin}/admin`, { waitUntil: "domcontentloaded" });
  await page.locator('.admin-cabinet input[name="password"]').fill(password);
  await page.locator('.admin-cabinet input[name="totpCode"]').fill(totpCode("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"));
  await page.getByRole("button", { name: "Підтвердити та відкрити центр" }).click();
  await page.locator(".admin-sidenav").waitFor();
  await page.getByText("accounts").waitFor();
  await page.screenshot({ path: `${shots}/01-dashboard.png`, fullPage: true });

  // Users: issue a warning to the target, then confirm it in the audit log.
  await page.getByRole("button", { name: "Користувачі" }).click();
  await page.getByRole("heading", { name: "targetflow" }).waitFor();
  const card = page.locator(".admin-cabinet article", { hasText: "targetflow" }).first();
  await card.locator('input[name="reason"]').nth(1).fill("flow warning");
  await card.getByRole("button", { name: "Видати попередження" }).click();
  await page.waitForTimeout(500);
  const warnings = await db.prepare("SELECT count(*) n FROM admin_warnings WHERE user_id=?").bind(target.id).first("n");
  assert.equal(warnings, 1);

  await page.getByRole("button", { name: "Журнал аудиту" }).click();
  await page.getByText("warn_account").waitFor();
  await page.screenshot({ path: `${shots}/02-audit.png`, fullPage: true });

  // Mobile layout renders the same cabinet.
  const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await mob.addCookies([{ name: "iron_session", value: owner.cookie.split("=")[1], url: browserOrigin }]);
  await mob.addInitScript(() => localStorage.setItem("iron-locale", "uk"));
  const mobPage = await mob.newPage();
  mobPage.setDefaultTimeout(15000);
  await mobPage.goto(`${browserOrigin}/admin`, { waitUntil: "domcontentloaded" });
  await mobPage.locator(".admin-sidenav").waitFor();
  await mobPage.screenshot({ path: `${shots}/03-mobile.png`, fullPage: true });
  console.log("WEB ADMIN FLOW PASSED");
} finally {
  await browser?.close();
  await runtime.dispose();
}
