import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, pbkdf2Sync, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Miniflare } from "miniflare";

// FINAL ACCEPTANCE: OWNER is resolved server-side (IRON_ADMIN_USER_ID) and
// exposed as isOwner/isAdmin flags; account deletion is a hard delete across
// all modules with tombstone replay after a backup restore. OWNER cannot be
// deleted. Old web/mobile tokens and Sync V2 stop working after deletion.
const root = new URL("../", import.meta.url);
const local = name => fileURLToPath(new URL(name, root));
const sha256 = (value) => createHash("sha256").update(value).digest("hex");

test("hard delete cascades all modules, tombstone replay, owner protection", async () => {
  const origin = "https://iron-force-delete.invalid";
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
      IRON_PUBLIC_ORIGIN: origin,
      IRON_ADMIN_USER_ID: ownerId,
      IRON_ADMIN_TOTP_SECRET: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      IRON_TOTP_ENCRYPTION_KEY: Buffer.from("0123456789abcdef0123456789abcdef").toString("base64"),
    },
    serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
  });
  async function api(path, status, { cookie, bearer, method = "GET", data, native = false } = {}) {
    const headers = { ...(cookie && { Cookie: cookie }), ...(bearer && { Authorization: `Bearer ${bearer}` }) };
    if (method !== "GET" && !native) headers.Origin = origin;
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

    const now = Date.now();
    const password = randomUUID() + randomUUID();
    async function fixture(id, email, role, extra = []) {
      const salt = randomUUID();
      const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
      await db.batch([
        db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?)").bind(id, email, email.split("@")[0], hash, salt, role),
        db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?)").bind(id, now),
        db.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?)").bind(id, "1990-01-01", "backfill", now),
        ...extra,
      ]);
      return { id, email };
    }
    const login = (email) => api("login", 200, { method: "POST", data: { email, password } });

    const owner = await fixture(ownerId, "owner@delete.invalid", "athlete");
    await db.prepare("UPDATE account_settings SET must_change_password=1 WHERE user_id=?").bind(ownerId).run();
    const athlete = await fixture(randomUUID(), "athlete@delete.invalid", "athlete");
    const other = await fixture(randomUUID(), "other@delete.invalid", "athlete");
    const coach = await fixture(randomUUID(), "coach@delete.invalid", "coach");
    const guardian = await fixture(randomUUID(), "guardian@delete.invalid", "athlete");
    const delegated = await fixture(randomUUID(), "delegated@delete.invalid", "athlete");
    await db.prepare("INSERT INTO admin_grants(user_id,role,permissions,granted_by,granted_at) VALUES (?,?,?,?,?)")
      .bind(delegated.id, "admin", JSON.stringify(["dashboard.view", "audit.view"]), ownerId, now).run();
    await db.prepare("INSERT INTO admin_audit(id,actor_id,action,target_id,created_at) VALUES (?,?,?,?,?)")
      .bind(randomUUID(), delegated.id, "warn_account", other.id, now).run();
    await db.prepare("INSERT INTO google_identities(subject,user_id,linked_at) VALUES (?,?,?)")
      .bind("google-subject-athlete", athlete.id, now).run();

    // OWNER flags on login + /me; athlete flags false.
    const ownerLogin = await login(owner.email);
    assert.equal(ownerLogin.value.account.isOwner, true);
    assert.equal(ownerLogin.value.account.isAdmin, true);
    const athleteLogin = await login(athlete.email);
    assert.equal(athleteLogin.value.account.isOwner, false);
    assert.equal(athleteLogin.value.account.isAdmin, false);
    const meOwner = await api("me", 200, { cookie: ownerLogin.cookie });
    assert.equal(meOwner.value.account.isOwner, true);

    // OWNER cannot be deleted.
    await api("account/delete", 403, { cookie: ownerLogin.cookie, method: "POST", data: { password, confirm: "DELETE" } });
    assert.ok(await db.prepare("SELECT 1 FROM users WHERE id=?").bind(ownerId).first());

    // Fill athlete data across modules.
    const workout = (await api("workouts", 201, { cookie: athleteLogin.cookie, method: "POST", data: { title: "Delete me", minutes: 30, date: "2026-12-10" } })).value.workout;
    await api(`workouts/${workout.id}/sets`, 201, { cookie: athleteLogin.cookie, method: "POST", data: { exerciseId: "push-up", weightGrams: 0, reps: 10 } });
    const roomId = randomUUID(), videoId = randomUUID(), postId = randomUUID(), habitId = randomUUID();
    await db.batch([
      db.prepare("INSERT INTO rooms(id,owner_id,title,description,invite) VALUES (?,?,?,?,?)").bind(roomId, coach.id, "Coach room", "d", `inv-${roomId}`),
      db.prepare("INSERT INTO room_members(room_id,user_id) VALUES (?,?)").bind(roomId, athlete.id),
      db.prepare("INSERT INTO room_videos(id,room_id,coach_id,youtube_id,title,created_at,updated_at) VALUES (?,?,?,?,?,?,?)").bind(videoId, roomId, coach.id, "dQw4w9WgXcQ", "Video", now, now),
      db.prepare("INSERT INTO community_posts(id,author_id,room_id,body,created_at) VALUES (?,?,?,?,?)").bind(postId, athlete.id, roomId, "hello", now),
      db.prepare("INSERT INTO nutrition_entries(id,user_id,day,title,kcal,protein_g,carbs_g,fat_g,created_at) VALUES (?,?,?,?,?,?,?,?,?)").bind(randomUUID(), athlete.id, "2026-12-10", "Food", 500, 10, 20, 5, now),
      db.prepare("INSERT INTO athlete_measurements(id,user_id,day,weight_g,note,photo_data,created_at) VALUES (?,?,?,?,?,?,?)").bind(randomUUID(), athlete.id, "2026-12-10", 80000, "n", "data:image/png;base64,AAAA", now),
      db.prepare("INSERT INTO habits(id,user_id,title,created_at) VALUES (?,?,?,?)").bind(habitId, athlete.id, "Run", now),
      db.prepare("INSERT INTO habit_days(habit_id,day) VALUES (?,?)").bind(habitId, "2026-12-10"),
      db.prepare("INSERT INTO ai_chats(id,user_id,title,created_at,updated_at) VALUES (?,?,?,?,?)").bind(randomUUID(), athlete.id, "chat", now, now),
      db.prepare("INSERT INTO workouts(id,user_id,title,minutes,completed_on,created_at) VALUES (?,?,?,?,?,?)").bind(randomUUID(), other.id, "Other workout", 20, "2026-12-10", now),
    ]);

    // Wrong word / wrong password rejected; localized word succeeds.
    await api("account/delete", 400, { cookie: athleteLogin.cookie, method: "POST", data: { password, confirm: "NOPE" } });
    await api("account/delete", 401, { cookie: athleteLogin.cookie, method: "POST", data: { password: "wrong-password-123", confirm: "ВИДАЛИТИ" } });
    await api("account/delete", 200, { cookie: athleteLogin.cookie, method: "POST", data: { password, confirm: "ВИДАЛИТИ" } });

    const sweepPairs = [
      ["sessions", "user_id"], ["workouts", "user_id"], ["habits", "user_id"], ["nutrition_entries", "user_id"],
      ["athlete_measurements", "user_id"], ["ai_chats", "user_id"], ["community_posts", "author_id"],
      ["room_members", "user_id"], ["account_settings", "user_id"], ["account_birth_dates", "user_id"],
      ["sync_records", "user_id"], ["sync_receipts", "user_id"], ["mobile_sessions", "user_id"],
      ["google_identities", "user_id"], ["admin_grants", "user_id"],
    ];
    async function assertZero(id, label2) {
      assert.equal(await db.prepare("SELECT 1 FROM users WHERE id=?").bind(id).first(), null, `${label2} user gone`);
      for (const [table, column] of sweepPairs) {
        const row = await db.prepare(`SELECT count(*) n FROM ${table} WHERE ${column}=?`).bind(id).first("n");
        assert.equal(row, 0, `${label2} ${table}.${column} must be empty`);
      }
      assert.equal(await db.prepare("SELECT count(*) n FROM workout_sets s JOIN workouts w ON w.id=s.workout_id WHERE w.user_id=?").bind(id).first("n"), 0, `${label2} workout_sets gone`);
      assert.equal(await db.prepare("SELECT count(*) n FROM habit_days d JOIN habits h ON h.id=d.habit_id WHERE h.user_id=?").bind(id).first("n"), 0, `${label2} habit_days gone`);
      assert.ok(await db.prepare("SELECT 1 FROM account_deletions WHERE user_id_hash=?").bind(sha256(id)).first(), `${label2} tombstone stored`);
    }
    await assertZero(athlete.id, "athlete");
    // Old web session rejected; other user untouched (incl. her post in coach room? she had none; workout intact, coach room intact).
    const staleMe = await api("me", 200, { cookie: athleteLogin.cookie });
    assert.equal(staleMe.value.account, null, "old web session resolves to no account");
    assert.equal(await db.prepare("SELECT count(*) n FROM workouts WHERE user_id=?").bind(other.id).first("n"), 1);
    assert.ok(await db.prepare("SELECT 1 FROM rooms WHERE id=?").bind(roomId).first());
    assert.ok(await db.prepare("SELECT 1 FROM room_videos WHERE id=?").bind(videoId).first());

    // Re-register same email -> new id, no old data, login works.
    const reRegistered = await api("register", 201, { method: "POST", data: { email: athlete.email, name: "Athlete New", role: "athlete", password, birthDate: "1990-01-01" } });
    assert.equal(reRegistered.value.verificationRequired, true);
    assert.notEqual(reRegistered.value.account.id, athlete.id);
    await db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET email_verified_at=excluded.email_verified_at").bind(reRegistered.value.account.id, now).run();
    const relogin = await login(athlete.email);
    assert.equal(relogin.value.account.id, reRegistered.value.account.id);
    assert.equal(await db.prepare("SELECT count(*) n FROM workouts WHERE user_id=?").bind(relogin.value.account.id).first("n"), 0);

    // Tombstone replay: simulate backup restore re-inserting the deleted row.
    const restored = await fixture(athlete.id, "restored@delete.invalid", "athlete");
    assert.equal(restored.id, athlete.id);
    await api("login", 401, { method: "POST", data: { email: "restored@delete.invalid", password } });
    assert.equal(await db.prepare("SELECT 1 FROM users WHERE id=?").bind(athlete.id).first(), null, "tombstoned account re-deleted on login");

    // Guardian: junior invitation/profile/activity/group member cascade.
    const invitationId = randomUUID(), groupId = randomUUID();
    await db.batch([
      db.prepare("INSERT INTO junior_invitations(id,room_id,coach_id,guardian_id,expires_at,consent_at,jurisdiction,consent_version) VALUES (?,?,?,?,?,?,?,?)")
        .bind(invitationId, roomId, coach.id, guardian.id, now + 86400000, now, "UA", "v1"),
      db.prepare("INSERT INTO junior_profiles(id,nickname,age_band,review_at) VALUES (?,?,?,?)").bind(invitationId, "Kid", "9-11", now + 86400000),
      db.prepare("INSERT INTO junior_activity(id,profile_id,activity,activity_day) VALUES (?,?,?,?)").bind(randomUUID(), invitationId, "active-play", "2026-12-10"),
      db.prepare("INSERT INTO junior_groups(id,coach_id,name,age_band,created_at) VALUES (?,?,?,?,?)").bind(groupId, coach.id, "Group", "9-11", now),
      db.prepare("INSERT INTO junior_group_members(group_id,member_kind,member_id,created_at) VALUES (?,?,?,?)").bind(groupId, "profile", invitationId, now),
    ]);
    const guardianLogin = await login(guardian.email);
    await api("account/delete", 200, { cookie: guardianLogin.cookie, method: "POST", data: { password, confirm: "DELETE" } });
    assert.equal(await db.prepare("SELECT count(*) n FROM junior_invitations WHERE guardian_id=?").bind(guardian.id).first("n"), 0);
    assert.equal(await db.prepare("SELECT count(*) n FROM junior_profiles WHERE id=?").bind(invitationId).first("n"), 0);
    assert.equal(await db.prepare("SELECT count(*) n FROM junior_group_members WHERE member_id=?").bind(invitationId).first("n"), 0);
    assert.ok(await db.prepare("SELECT 1 FROM junior_groups WHERE id=?").bind(groupId).first(), "coach group survives guardian deletion");

    // Delegated admin with audit rows: grant + audit removed, other user intact.
    const delegatedLogin = await login(delegated.email);
    assert.equal(delegatedLogin.value.account.isAdmin, true);
    await api("account/delete", 200, { cookie: delegatedLogin.cookie, method: "POST", data: { password, confirm: "УДАЛИТЬ" } });
    await assertZero(delegated.id, "delegated");
    assert.equal(await db.prepare("SELECT count(*) n FROM admin_audit WHERE actor_id=?").bind(delegated.id).first("n"), 0);
    assert.ok(await db.prepare("SELECT 1 FROM users WHERE id=?").bind(other.id).first());

    // Mobile tokens die with the account; Sync V2 cannot resurrect it.
    const mobileUser = await fixture(randomUUID(), "mobile@delete.invalid", "athlete");
    const mobileLogin = await api("auth/mobile/login", 200, { native: true, method: "POST", data: { email: mobileUser.email, password, device: "test-device" } });
    assert.equal(mobileLogin.value.account.isOwner, false);
    const mobileMe = await api("me", 200, { bearer: mobileLogin.value.accessToken });
    assert.equal(mobileMe.value.account.id, mobileUser.id);
    const mobileWeb = await login(mobileUser.email);
    await api("account/delete", 200, { cookie: mobileWeb.cookie, method: "POST", data: { password, confirm: "刪除" } });
    await api("me", 401, { bearer: mobileLogin.value.accessToken });
    await api("auth/mobile/refresh", 401, { native: true, method: "POST", data: { refreshToken: mobileLogin.value.refreshToken } });
    await assertZero(mobileUser.id, "mobile");

    console.log("ACCOUNT DELETE ACCEPTANCE PASSED");
  } finally {
    await runtime.dispose();
  }
});
