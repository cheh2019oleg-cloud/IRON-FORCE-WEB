import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pbkdf2Sync, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Miniflare } from "miniflare";

// FINAL STABILIZATION point fixes: timed exercises store seconds in
// duration_sec (reps=0) instead of corrupting reps; training records expose
// max_duration_sec separately from max_reps; an AI program adjustment is
// appended exactly once when a sourced workout is first created.
const root = new URL("../", import.meta.url);
const local = name => fileURLToPath(new URL(name, root));

test("timed workout sets and AI adjustment exactly once", async () => {
  const origin = "https://iron-force-stabilization.invalid";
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
      IRON_PUBLIC_ORIGIN: origin,
    },
    serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
  });
  async function api(path, status, { cookie, method = "GET", data } = {}) {
    const headers = { ...(cookie && { Cookie: cookie }) };
    if (method !== "GET") headers.Origin = origin;
    if (data) headers["Content-Type"] = "application/json";
    const response = await runtime.dispatchFetch(`${origin}/api/v1/${path}`, { method, headers, body: data && JSON.stringify(data) });
    const value = await response.json().catch(() => ({}));
    assert.equal(response.status, status, `${method} ${path}: ${value.error ?? response.status}`);
    return { value, cookie: response.headers.get("Set-Cookie")?.split(";")[0] };
  }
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
    await db.batch(sql.map(statement => db.prepare(statement)));

    const password = randomUUID();
    const userId = randomUUID();
    const email = "stab@stabilization.invalid";
    const salt = randomUUID();
    const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
    await db.batch([
      db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?)").bind(userId, email, "stab", hash, salt, "athlete"),
      db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?)").bind(userId, Date.now()),
      db.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?)").bind(userId, "1990-01-01", "backfill", Date.now()),
    ]);
    const { cookie } = await api("login", 200, { method: "POST", data: { email, password } });
    const me = { cookie };

    const workout = (await api("workouts", 201, { ...me, method: "POST", data: { title: "Timed test", minutes: 30, date: "2026-12-10" } })).value.workout;
    assert.ok(workout.id);

    // Timed set: seconds go to duration_sec, reps stay 0.
    await api(`workouts/${workout.id}/sets`, 201, { ...me, method: "POST", data: { exerciseId: "push-up", weightGrams: 0, durationSec: 45 } });
    await api(`workouts/${workout.id}/sets`, 201, { ...me, method: "POST", data: { exerciseId: "push-up", weightGrams: 1000, reps: 12 } });
    const sets = await api(`workouts/${workout.id}/sets`, 200, me);
    assert.equal(sets.value.sets.length, 2);
    const timed = sets.value.sets.find(s => s.duration_sec === 45);
    assert.ok(timed, "timed set stored with duration_sec=45");
    assert.equal(timed.reps, 0);
    assert.equal(sets.value.sets.find(s => s.reps === 12).duration_sec, 0);

    // Invalid combinations are rejected.
    await api(`workouts/${workout.id}/sets`, 400, { ...me, method: "POST", data: { exerciseId: "push-up", weightGrams: 0, durationSec: 45, reps: 10 } });
    await api(`workouts/${workout.id}/sets`, 400, { ...me, method: "POST", data: { exerciseId: "push-up", weightGrams: 0, durationSec: 0 } });
    await api(`workouts/${workout.id}/sets`, 400, { ...me, method: "POST", data: { exerciseId: "push-up", weightGrams: 0, durationSec: 3601 } });
    await api(`workouts/${workout.id}/sets`, 400, { ...me, method: "POST", data: { exerciseId: "push-up", weightGrams: 0, reps: 0 } });

    // Records separate max reps from max duration.
    const records = await api("training/records", 200, me);
    const rec = records.value.records.find(r => r.exercise_id === "push-up");
    assert.equal(rec.max_reps, 12);
    assert.equal(rec.max_duration_sec, 45);
    assert.equal(rec.recorded_sets, 2);

    // Sync trigger payload carries durationSec for timed sets.
    const syncRow = await db.prepare("SELECT data FROM sync_records WHERE entity='workoutSet' AND user_id=? ORDER BY seq DESC LIMIT 1").bind(userId).first();
    const syncData = JSON.parse(syncRow.data);
    assert.equal(syncData.durationSec, 0);
    const timedSync = await db.prepare("SELECT data FROM sync_records WHERE entity='workoutSet' AND user_id=?").bind(userId).all();
    assert.ok(timedSync.results.some(r => JSON.parse(r.data).durationSec === 45 && JSON.parse(r.data).reps === 0));

    // AI adjustment exactly once per created sourced workout.
    const programId = randomUUID();
    await db.prepare("INSERT INTO ai_programs(id,user_id,title,goal,total_days,plan_json,status,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(programId, userId, "Stab program", "strength", 30, JSON.stringify({ sessions: [], adjustments: [] }), "active", Date.now()).run();
    const adjustments = async () => JSON.parse((await db.prepare("SELECT plan_json FROM ai_programs WHERE id=?").bind(programId).first()).plan_json).adjustments ?? [];
    const workoutId = randomUUID();
    const payload = { id: workoutId, title: "Program day", minutes: 40, date: "2026-12-11", rpe: 9, sourceId: programId };
    await api("workouts", 201, { ...me, method: "POST", data: payload });
    assert.equal((await adjustments()).length, 1);
    assert.equal((await adjustments())[0].action, "deload_next");
    await api("workouts", 200, { ...me, method: "POST", data: payload });
    assert.equal((await adjustments()).length, 1, "idempotent replay must not append a second adjustment");
    // Same source+day is deduplicated by workouts_source_day unique index.
    await api("workouts", 200, { ...me, method: "POST", data: { id: randomUUID(), title: "No rpe", minutes: 20, date: "2026-12-11", sourceId: programId } });
    assert.equal((await adjustments()).length, 1);
    // A sourced workout on another day without rpe creates no adjustment.
    await api("workouts", 201, { ...me, method: "POST", data: { id: randomUUID(), title: "No rpe next day", minutes: 20, date: "2026-12-12", sourceId: programId } });
    assert.equal((await adjustments()).length, 1, "sourced workout without rpe adds no adjustment");
  } finally {
    await runtime.dispose();
  }
});
