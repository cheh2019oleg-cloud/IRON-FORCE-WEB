import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Miniflare } from "miniflare";
import { registrationAgeError } from "../server/junior.mjs";

const root = new URL("../", import.meta.url);
const local = name => fileURLToPath(new URL(name, root));

test("a declared age under 12 is rejected even when the age policy flag is off", () => {
  const now = Date.parse("2026-12-09T00:00:00Z");
  assert.equal(registrationAgeError({ birthDate: "2015-12-10" }, false, undefined, now), "junior_invitation_required");
  assert.equal(registrationAgeError({ birthDate: "2015-12-10", role: "coach" }, false, undefined, now), "junior_invitation_required");
  assert.equal(registrationAgeError({ email: "adult@example.invalid" }, false, undefined, now), null);
  assert.equal(registrationAgeError({ birthDate: "2000-01-01" }, false, undefined, now), null);
});

test("disabled JUNIOR does not let a child self-register", async () => {
  const origin = "https://iron-force-age-floor.invalid";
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
  const cases = [
    { name: "age policy on, JUNIOR off", bindings: { IRON_AGE_POLICY: "1", IRON_JUNIOR: "0" } },
    { name: "both flags off", bindings: {} },
  ];
  for (const item of cases) {
    const runtime = new Miniflare({
      compatibilityDate: "2026-07-30",
      modules: true,
      scriptPath: local("server/worker.mjs"),
      d1Databases: ["DB"],
      bindings: { IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_PUBLIC_ORIGIN: origin, ...item.bindings },
      serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
    });
    try {
      const db = await runtime.getD1Database("DB");
      await db.batch(sql.map(statement => db.prepare(statement)));
      const birthDate = `${new Date().getUTCFullYear() - 11}-01-01`;
      const body = { name: "Age floor", email: "child-floor@age.invalid", password: "floor-pass-2026", role: "athlete", birthDate, jurisdiction: "UA", consent: true };
      const response = await runtime.dispatchFetch(`${origin}/api/v1/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify(body),
      });
      const value = await response.json();
      assert.equal(response.status, 403, item.name);
      assert.equal(value.error, "junior_invitation_required", item.name);
      assert.equal(await db.prepare("SELECT count(*) n FROM users").first("n"), 0, item.name);
      if (!item.bindings.IRON_AGE_POLICY) {
        const adult = await runtime.dispatchFetch(`${origin}/api/v1/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: origin },
          body: JSON.stringify({ name: "Adult floor", email: "adult-floor@age.invalid", password: "floor-pass-2026", role: "athlete" }),
        });
        assert.equal(adult.status, 201, "omitted birth date stays compatible when the age policy is off");
      } else {
        const omitted = await runtime.dispatchFetch(`${origin}/api/v1/register`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: origin },
          body: JSON.stringify({ name: "Omitted", email: "omitted-floor@age.invalid", password: "floor-pass-2026", role: "athlete" }),
        });
        assert.equal(omitted.status, 400);
        assert.equal((await omitted.json()).error, "age_required");
        assert.equal(await db.prepare("SELECT count(*) n FROM users").first("n"), 0);
      }
    } finally {
      await runtime.dispose();
    }
  }
});
