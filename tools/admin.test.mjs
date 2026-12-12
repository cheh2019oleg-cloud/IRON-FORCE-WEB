import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pbkdf2Sync, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Miniflare } from "miniflare";

const root = new URL("../", import.meta.url);
const local = name => fileURLToPath(new URL(name, root));

test("ADMIN CENTER roles, unlock, user control, moderation, modules, settings, backups and audit", async () => {
  const origin = "https://iron-force-admin.invalid";
  const ownerId = randomUUID();
  const runtime = new Miniflare({
    compatibilityDate: "2026-07-30",
    modules: true,
    scriptPath: local("server/worker.mjs"),
    d1Databases: ["DB"],
    assets: {
      directory: local("public"),
      routerConfig: { static_routing: { user_worker: ["/api/*"] }, has_user_worker: true },
      assetConfig: { not_found_handling: "single-page-application" },
    },
    bindings: {
      IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_AGE_POLICY: "1", IRON_JUNIOR: "1",
      IRON_PUBLIC_ORIGIN: origin, IRON_ADMIN_USER_ID: ownerId, IRON_ADMIN_TOTP_SECRET: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    },
    serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
  });
  async function api(path, status, { cookie, bearer, method = "GET", data } = {}) {
    const headers = { ...(cookie && { Cookie: cookie }), ...(bearer && { Authorization: bearer }) };
    if (!bearer && method !== "GET" && !path.startsWith("auth/mobile/")) headers.Origin = origin;
    if (data) headers["Content-Type"] = "application/json";
    const response = await runtime.dispatchFetch(`${origin}/api/v1/${path}`, { method, headers, body: data && JSON.stringify(data) });
    const value = await response.json().catch(() => ({}));
    assert.equal(response.status, status, `${method} ${path}: ${value.error ?? response.status}`);
    return { value, cookie: response.headers.get("Set-Cookie")?.split(";")[0] };
  }
  const password = randomUUID();
  async function fixture(id, label, role, db) {
    const email = `${label}@admin.invalid`;
    const salt = randomUUID();
    const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
    await db.batch([
      db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?)").bind(id, email, label, hash, salt, role),
      db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?)").bind(id, Date.now()),
    ]);
    const { cookie } = await api("login", 200, { method: "POST", data: { email, password } });
    return { email, web: { cookie }, id };
  }
  const cab = "admin/cabinet";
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
    await db.batch(sql.map(statement => db.prepare(statement)));
    await api("ready", 200);

    const [owner, mod, target, plain] = await Promise.all([
      fixture(ownerId, "owner", "athlete", db), fixture(randomUUID(), "mod", "athlete", db),
      fixture(randomUUID(), "target", "athlete", db), fixture(randomUUID(), "plain", "athlete", db),
    ]);

    // Non-admins see nothing; owner is locked until password confirmation.
    assert.equal((await api(`${cab}/access`, 404, plain.web)).value.error, "missing");
    assert.equal((await api(`${cab}/dashboard`, 404, plain.web)).value.error, "missing");
    const access = await api(`${cab}/access`, 200, owner.web);
    assert.equal(access.value.role, "owner");
    assert.equal(access.value.unlocked, false);
    await api(`${cab}/dashboard`, 401, owner.web);
    await api(`${cab}/unlock-password`, 401, { ...owner.web, method: "POST", data: { password: "wrong-password" } });
    await api(`${cab}/unlock-password`, 200, { ...owner.web, method: "POST", data: { password } });
    const dash = await api(`${cab}/dashboard`, 200, owner.web);
    assert.ok(dash.value.counts.accounts >= 4);
    assert.equal(dash.value.productionVersion, null);
    assert.equal(dash.value.mailConfigured, true); // IRON_MAIL service binding is bound in this harness

    // Grants: owner only, owner protected, no duplicates, no self-elevation.
    await api(`${cab}/grants`, 201, { ...owner.web, method: "POST", data: { userId: mod.id, role: "moderator", reason: "rotation" } });
    assert.equal((await api(`${cab}/grants`, 409, { ...owner.web, method: "POST", data: { userId: mod.id, role: "admin" } })).value.error, "grant_exists");
    assert.equal((await api(`${cab}/grants`, 403, { ...owner.web, method: "POST", data: { userId: ownerId, role: "admin" } })).value.error, "account_protected");
    assert.equal((await api(`${cab}/grants`, 400, { ...owner.web, method: "POST", data: { userId: plain.id, role: "superuser" } })).value.error, "invalid");
    const grants = await api(`${cab}/grants`, 200, owner.web);
    assert.ok(grants.value.grants.some(g => g.userId === mod.id && g.role === "moderator"));

    // Moderator: read + moderation decide, but no user writes/grants/backups.
    const modAccess = await api(`${cab}/access`, 200, mod.web);
    assert.equal(modAccess.value.role, "moderator");
    await api(`${cab}/unlock-password`, 200, { ...mod.web, method: "POST", data: { password } });
    await api(`${cab}/dashboard`, 200, mod.web);
    assert.equal((await api(`${cab}/users/${target.id}/suspend`, 403, { ...mod.web, method: "POST", data: { reason: "test" } })).value.error, "role");
    await api(`${cab}/grants`, 403, mod.web);
    await api(`${cab}/backups`, 403, { ...mod.web, method: "POST", data: { label: "x", sha256: "a".repeat(64), sizeBytes: 1, status: "recorded" } });
    await api(`${cab}/settings`, 403, { ...mod.web, method: "PUT", data: { settings: { platform_name: "X" } } });

    // Owner protection and user lifecycle with audit.
    assert.equal((await api(`${cab}/users/${ownerId}/suspend`, 403, { ...owner.web, method: "POST", data: { reason: "test" } })).value.error, "account_protected");
    await api(`${cab}/users/${target.id}/suspend`, 200, { ...owner.web, method: "POST", data: { reason: "policy test" } });
    assert.ok(await db.prepare("SELECT 1 FROM account_suspensions WHERE user_id=?").bind(target.id).first());
    assert.equal((await api("login", 401, { method: "POST", data: { email: target.email, password } })).value.error, "credentials");
    await api(`${cab}/users/${target.id}/restore`, 200, { ...owner.web, method: "POST", data: { reason: "resolved" } });
    await api("login", 200, { method: "POST", data: { email: target.email, password } });

    await api(`${cab}/users/${target.id}/warning`, 201, { ...owner.web, method: "POST", data: { reason: "first warning" } });
    await api(`${cab}/users/${target.id}/restriction`, 201, { ...owner.web, method: "POST", data: { reason: "cooling off", days: 7 } });
    assert.equal((await api("login", 401, { method: "POST", data: { email: target.email, password } })).value.error, "credentials");
    await api(`${cab}/users/${target.id}/unrestrict`, 200, { ...owner.web, method: "POST", data: { reason: "served" } });
    await api("login", 200, { method: "POST", data: { email: target.email, password } });

    const users = await api(`${cab}/users?q=target`, 200, owner.web);
    assert.equal(users.value.users.length, 1);
    assert.ok("ageCategory" in users.value.users[0]);
    assert.ok(!("birth_date" in users.value.users[0]) && !("birthDate" in users.value.users[0]));
    const history = await api(`${cab}/users/${target.id}/history`, 200, { ...owner.web, method: "POST", data: {} });
    assert.ok(history.value.history.some(h => h.action === "suspend_account"));
    assert.ok(history.value.history.some(h => h.action === "restrict_account"));

    // Moderation case lifecycle.
    const kase = await api(`${cab}/moderation/cases`, 201, { ...owner.web, method: "POST", data: { source: "post", sourceId: randomUUID(), detail: "reported content" } });
    await api(`${cab}/moderation/cases/${kase.value.id}/decide`, 200, { ...owner.web, method: "POST", data: { decision: "upheld", action: "none", reason: "reviewed" } });
    const queue = await api(`${cab}/moderation/queue`, 200, owner.web);
    assert.ok(queue.value.cases.some(c => c.id === kase.value.id && c.status === "upheld"));

    // Modules: 10 canonical, no IRON ANATOMY; maintenance gates regular users only.
    const modules = await api(`${cab}/modules`, 200, owner.web);
    assert.equal(modules.value.modules.length, 10);
    assert.ok(!modules.value.modules.some(m => m.name.includes("anatomy")));
    await api(`${cab}/modules/social`, 200, { ...owner.web, method: "PUT", data: { maintenance: true, note: "test" } });
    assert.equal((await api("social/feed", 503, plain.web)).value.error, "module_maintenance");
    await api(`${cab}/modules/social`, 200, { ...owner.web, method: "PUT", data: { maintenance: false, note: "" } });
    await api(`${cab}/modules/anatomy`, 410, { ...owner.web, method: "PUT", data: { maintenance: true } }); // IRON ANATOMY was removed (410) platform-wide

    // Global maintenance + registration gate via settings.
    await api(`${cab}/settings`, 200, { ...owner.web, method: "PUT", data: { settings: { maintenance_global: "1" } } });
    assert.equal((await api("me", 503, plain.web)).value.error, "maintenance");
    await api("me", 200, owner.web);
    await api(`${cab}/settings`, 200, { ...owner.web, method: "PUT", data: { settings: { maintenance_global: "0", registration_open: "0" } } });
    const now = new Date();
    const adult = `${now.getUTCFullYear() - 30}-01-01`;
    assert.equal((await api("register", 403, { method: "POST", data: { name: "Late", email: "late@admin.invalid", password, role: "athlete", birthDate: adult } })).value.error, "registration_closed");
    await api(`${cab}/settings`, 200, { ...owner.web, method: "PUT", data: { settings: { registration_open: "1" } } });
    assert.equal((await api(`${cab}/settings`, 400, { ...owner.web, method: "PUT", data: { settings: { safety_engine: "0" } } })).value.error, "invalid");

    // AI control: only allowlisted keys; Safety Engine cannot be disabled.
    await api(`${cab}/ai/config`, 200, { ...owner.web, method: "POST", data: { key: "daily_limit", value: 123 } });
    await api(`${cab}/ai/config`, 400, { ...owner.web, method: "POST", data: { key: "safety_engine", value: "0" } });
    const ai = await api(`${cab}/ai`, 200, owner.web);
    assert.equal(String(ai.value.dailyLimitEnv), "123");
    assert.match(ai.value.safetyEngine, /always-on/);
    const aiTest = await api(`${cab}/ai/test`, 200, { ...owner.web, method: "POST", data: {} });
    assert.match(aiTest.value.note, /no model call/);

    // Junior aggregate only.
    const junior = await api(`${cab}/junior/stats`, 200, owner.web);
    assert.ok("aggregate" in junior.value);
    assert.ok(!JSON.stringify(junior.value).includes("birthDate"));

    // Backups registry (owner only) and audit trail.
    const sha = "b".repeat(64);
    await api(`${cab}/backups`, 201, { ...owner.web, method: "POST", data: { label: "test-backup", sha256: sha, sizeBytes: 42, status: "verified" } });
    const backups = await api(`${cab}/backups`, 200, owner.web);
    assert.ok(backups.value.backups.some(b => b.sha256 === sha));
    const audit = await api(`${cab}/audit?q=suspend_account`, 200, owner.web);
    assert.ok(audit.value.audit.length >= 1 && audit.value.audit.every(a => a.action === "suspend_account"));

    // Revoking the grant removes cabinet access immediately.
    await api(`${cab}/grants/${mod.id}`, 200, { ...owner.web, method: "DELETE", data: { reason: "rotation ended" } });
    assert.equal((await api(`${cab}/access`, 404, mod.web)).value.error, "missing");
  } finally {
    await runtime.dispose();
  }
});
