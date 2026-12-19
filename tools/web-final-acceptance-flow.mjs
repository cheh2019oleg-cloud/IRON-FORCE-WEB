import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, createHmac, pbkdf2Sync, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { chromium } from "playwright-core";

// FINAL ACCEPTANCE browser scenario (real UI login, no API shortcuts):
// OWNER logs in on the home page dialog and lands on /admin automatically,
// changes the forced initial password, passes TOTP unlock, and sees the
// full ADMIN CENTER. An athlete lands on /dashboard and can permanently
// delete the account from the danger zone. /delete-account is public.
const root = new URL("../", import.meta.url);
const local = (name) => fileURLToPath(new URL(name, root));
const shots = process.env.ACCEPTANCE_SCREENSHOTS || "C:/Users/getma/AppData/Local/Temp/kilo/acceptance-shots";
mkdirSync(shots, { recursive: true });
const origin = "https://iron-force-acceptance.invalid";
const ownerId = randomUUID();
const totpSecret = "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const runtime = new Miniflare({
  compatibilityDate: "2026-07-30", modules: true, scriptPath: local("server/worker.mjs"), d1Databases: ["DB"],
  assets: { directory: local("public"), routerConfig: { static_routing: { user_worker: ["/api/*"] }, has_user_worker: true }, assetConfig: { not_found_handling: "single-page-application" } },
  bindings: {
    IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_AGE_POLICY: "1", IRON_JUNIOR: "1", IRON_PUBLIC_ORIGIN: origin,
    IRON_ADMIN_USER_ID: ownerId, IRON_ADMIN_TOTP_SECRET: totpSecret,
    IRON_TOTP_ENCRYPTION_KEY: Buffer.from("0123456789abcdef0123456789abcdef").toString("base64"),
  },
  serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
});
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
const password = randomUUID() + randomUUID();
const newPassword = randomUUID() + randomUUID();
async function fixture(db, id, email, role) {
  const salt = randomUUID();
  const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
  await db.batch([
    db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?)").bind(id, email, email.split("@")[0], hash, salt, role),
    db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?)").bind(id, Date.now()),
    db.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?)").bind(id, "1990-01-01", "backfill", Date.now()),
  ]);
}
const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
let browser;
try {
  const python = process.platform === "win32" ? "python" : "python3";
  const sql = JSON.parse(execFileSync(python, ["-c", `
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
  await fixture(db, ownerId, "owner@acceptance.invalid", "athlete");
  await db.prepare("UPDATE account_settings SET must_change_password=1 WHERE user_id=?").bind(ownerId).run();
  const athleteId = randomUUID();
  await fixture(db, athleteId, "athlete@acceptance.invalid", "athlete");

  const browserOrigin = (await runtime.ready).origin;
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || (process.platform === "win32" ? edgePath : "/usr/bin/chromium"),
    args: ["--disable-dev-shm-usage"],
  });
  async function newPage(viewport) {
    const ctx = await browser.newContext({ viewport, serviceWorkers: "block" });
    await ctx.addInitScript(() => localStorage.setItem("iron-locale", "uk"));
    const page = await ctx.newPage();
    page.setDefaultTimeout(20000);
    page.on("dialog", (dialog) => void dialog.accept());
    page.on("response", (response) => {
      if (response.url().includes("account/delete")) console.log("DELETE RESPONSE", response.status());
    });
    return { ctx, page };
  }
  async function uiLogin(page, email, pass) {
    await page.goto(`${browserOrigin}/`, { waitUntil: "domcontentloaded" });
    await page.locator(".header-login").click();
    const dialog = page.locator("dialog");
    await dialog.locator('input[name="email"]').fill(email);
    await dialog.locator('input[name="password"]').fill(pass);
    await dialog.locator("form button").first().click();
  }

  // OWNER: home login -> automatic /admin -> forced password change -> TOTP -> ADMIN CENTER.
  {
    const { ctx, page } = await newPage({ width: 1280, height: 900 });
    await uiLogin(page, "owner@acceptance.invalid", password);
    await page.waitForURL(`${browserOrigin}/admin`, { timeout: 20000 });
    await page.locator('.admin-cabinet input[name="currentPassword"]').waitFor();
    await page.screenshot({ path: `${shots}/01-owner-must-change.png`, fullPage: true });
    await page.locator('.admin-cabinet input[name="currentPassword"]').fill(password);
    await page.locator('.admin-cabinet input[name="newPassword"]').fill(newPassword);
    await page.locator(".admin-cabinet form", { has: page.locator('input[name="newPassword"]') }).locator("button").first().click();
    await page.locator('.admin-cabinet input[name="password"]').waitFor();
    await page.locator('.admin-cabinet input[name="password"]').fill(newPassword);
    await page.locator('.admin-cabinet input[name="totpCode"]').fill(totpCode(totpSecret));
    await page.getByRole("button", { name: "Підтвердити та відкрити центр" }).click();
    await page.locator(".admin-sidenav").waitFor();
    await page.getByText("accounts").first().waitFor();
    const headerText = await page.locator(".header-join").first().innerText();
    assert.match(headerText, /ADMIN CENTER/, "header button must be ADMIN CENTER for OWNER");
    await page.screenshot({ path: `${shots}/02-owner-admin-center.png`, fullPage: true });
    await ctx.close();
    console.log("OWNER BROWSER FLOW PASSED");
  }

  // Athlete: home login -> /dashboard -> danger zone hard delete via UI.
  {
    const { ctx, page } = await newPage({ width: 1280, height: 900 });
    await uiLogin(page, "athlete@acceptance.invalid", password);
    await page.waitForURL(`${browserOrigin}/dashboard`, { timeout: 20000 });
    await page.locator("#account-settings").waitFor({ timeout: 30000 });
    await page.locator("#account-settings summary").first().click().catch(() => undefined);
    await page.locator(".danger-zone").waitFor({ timeout: 30000 });
    await page.locator(".danger-zone").scrollIntoViewIfNeeded();
    await page.locator(".danger-zone h3").getByText("Небезпечна зона").waitFor();
    await page.screenshot({ path: `${shots}/03-athlete-danger-zone.png`, fullPage: true });
    await page.locator(".danger-zone").getByRole("button", { name: "Видалити акаунт назавжди" }).first().click();
    const form = page.locator("form", { has: page.locator('input[name="confirm"]') });
    await form.locator('input[name="password"]').fill(password);
    await form.locator('input[name="confirm"]').fill("ВИДАЛИТИ");
    await form.getByRole("button", { name: "Видалити акаунт назавжди" }).click();
    await page.locator(".header-login").waitFor();
    assert.equal(await db.prepare("SELECT 1 FROM users WHERE id=?").bind(athleteId).first(), null, "athlete hard-deleted via UI");
    assert.ok(await db.prepare("SELECT 1 FROM account_deletions WHERE user_id_hash=?").bind(createHash("sha256").update(athleteId).digest("hex")).first(), "tombstone stored");
    await page.screenshot({ path: `${shots}/04-athlete-deleted.png`, fullPage: true });
    await ctx.close();
    console.log("ATHLETE DELETE BROWSER FLOW PASSED");
  }

  // Public /delete-account page without login shows sign-in gate.
  {
    const { ctx, page } = await newPage({ width: 390, height: 844 });
    await page.goto(`${browserOrigin}/delete-account`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Видалення облікового запису" }).waitFor();
    await page.getByRole("button", { name: "Увійти, щоб видалити акаунт" }).waitFor();
    await page.screenshot({ path: `${shots}/05-delete-account-page-mobile.png`, fullPage: true });
    await ctx.close();
    console.log("DELETE ACCOUNT PAGE PASSED");
  }

  console.log("WEB FINAL ACCEPTANCE FLOW PASSED");
} finally {
  await browser?.close();
  await runtime.dispose();
}
