import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHmac, pbkdf2Sync, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Miniflare } from "miniflare";
import { chromium } from "playwright-core";
import { ageOnDate, registrationAgeError } from "../server/junior.mjs";

const root = new URL("../", import.meta.url);
const local = name => fileURLToPath(new URL(name, root));

test("age decisions use completed birthdays and fail closed for unreviewed jurisdictions", () => {
  const before = Date.parse("2026-12-07T23:59:59Z");
  const birthday = Date.parse("2026-12-08T00:00:00Z");
  assert.equal(ageOnDate("2014-12-08", before), 11);
  assert.equal(ageOnDate("2014-12-08", birthday), 12);
  assert.equal(ageOnDate("2016-02-30", birthday), null);
  assert.equal(ageOnDate("2026-12-09", birthday), null);
  assert.equal(registrationAgeError({ birthDate: "2014-12-08", jurisdiction: "US" }, true, '{"US":12}', birthday), "guardian_consent_required");
  assert.equal(registrationAgeError({ birthDate: "2014-12-08", jurisdiction: "DE" }, true, '{"DE":12}', birthday), "guardian_consent_required");
  assert.equal(registrationAgeError({ birthDate: "2014-12-08", jurisdiction: "UA" }, true, '{}', birthday), "guardian_consent_required");
  assert.equal(registrationAgeError({ birthDate: "2014-12-08", jurisdiction: "UA" }, true, '{"UA":12}', birthday), null);
  assert.equal(registrationAgeError({ birthDate: "2014-12-08", role: "coach" }, true, "{}", birthday), "adult_coach_required");
});

test("isolated Junior workflow separates roles, restricts age categories and revokes access", async () => {
  const origin = "https://iron-force-junior.invalid";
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
      IRON_REQUIRE_VERIFIED_EMAIL: "1", IRON_AGE_POLICY: "1", IRON_JUNIOR: "1", IRON_TEEN_AGE_RULES: '{"US":13}',
      IRON_PUBLIC_ORIGIN: origin, IRON_ADMIN_USER_ID: ownerId, IRON_ADMIN_TOTP_SECRET: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
    },
    serviceBindings: { IRON_MAIL: () => new Response(null, { status: 204 }) },
  });
  async function api(path, status, { cookie, bearer, method = "GET", data } = {}) {
    const headers = { ...(cookie && { Cookie: cookie }), ...(bearer && { Authorization: bearer }) };
    if (!bearer && method !== "GET" && !path.startsWith("auth/mobile/")) headers.Origin = origin;
    if (data) headers["Content-Type"] = "application/json";
    const response = await runtime.dispatchFetch(`${origin}/api/v1/${path}`, { method, headers, body: data && JSON.stringify(data) });
    const value = await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${value.error ?? response.status}`);
    return { value, cookie: response.headers.get("Set-Cookie")?.split(";")[0] };
  }
  const password = randomUUID();
  let browser;
  async function fixture(id, label, role, db) {
    const email = `${label}@junior.invalid`;
    const salt = randomUUID();
    const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256").toString("hex");
    await db.batch([
      db.prepare("INSERT INTO users VALUES (?,?,?,?,?,?)").bind(id, email, label, hash, salt, role),
      db.prepare("INSERT INTO account_settings(user_id,email_verified_at) VALUES (?,?)").bind(id, Date.now()),
    ]);
    const { cookie } = await api("login", 200, { method: "POST", data: { email, password } });
    return { email, web: { cookie }, id };
  }
  function birthday(yearsAgo) {
    const now = new Date();
    return `${now.getUTCFullYear() - yearsAgo}-01-01`;
  }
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
    const { value: policy } = await api("junior/policy", 200);
    assert.equal(policy.enabled, true);
    await api("ready", 200);
    await api("junior/profiles", 401);
    const register = { name: "Age screen", email: "age-screen@junior.invalid", password, role: "athlete" };
    assert.equal((await api("register", 400, { method: "POST", data: register })).value.error, "age_required");
    assert.equal((await api("register", 403, { method: "POST", data: { ...register, birthDate: birthday(11), consent: true } })).value.error, "junior_invitation_required");
    assert.equal((await api("register", 403, { method: "POST", data: { ...register, birthDate: birthday(12), jurisdiction: "US" } })).value.error, "guardian_consent_required");
    assert.equal(await db.prepare("SELECT count(*) n FROM users").first("n"), 0);
    await api("register", 201, { method: "POST", data: { ...register, birthDate: birthday(13), jurisdiction: "US" } });
    await api("register", 201, { method: "POST", data: { ...register, email: "existing-adult@junior.invalid", birthDate: birthday(52) } });

    const [owner, coach, guardian, stranger] = await Promise.all([
      fixture(ownerId, "owner", "athlete", db), fixture(randomUUID(), "coach", "coach", db),
      fixture(randomUUID(), "guardian", "athlete", db), fixture(randomUUID(), "stranger", "coach", db),
    ]);
    const { value: room } = await api("rooms", 201, { ...coach.web, method: "POST", data: { title: "Junior Team", description: "Coach-supervised group" } });
    const inviteData = { roomId: room.room.id, guardianId: guardian.id };
    await api("junior/invitations", 409, { ...stranger.web, method: "POST", data: inviteData });
    const { value: invite } = await api("junior/invitations", 201, { ...coach.web, method: "POST", data: inviteData });
    const base = `junior/invitations/${invite.id}`;
    const child = { nickname: "Junior 07", birthDate: birthday(7) };
    const consent = { consentVersion: policy.consentVersion, consent: true, jurisdiction: "UA" };
    const approve = { method: "POST", data: { guardianAndCoachVerified: true } };
    await api(`${base}/profile`, 409, { ...guardian.web, method: "POST", data: child });
    await api(`${base}/consent`, 404, { ...coach.web, method: "POST", data: consent });
    await api(`${base}/consent`, 400, { ...guardian.web, method: "POST", data: { ...consent, consentVersion: "old" } });
    await api(`${base}/consent`, 200, { ...guardian.web, method: "POST", data: consent });
    await api(`${base}/profile`, 409, { ...guardian.web, method: "POST", data: child });
    await api(`${base}/approve`, 404, { ...coach.web, ...approve });
    await api(`${base}/approve`, 404, { ...owner.web, ...approve });
    const counter = Buffer.alloc(8);
    counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const mac = createHmac("sha1", Buffer.alloc(20)).update(counter).digest();
    const code = String((mac.readUInt32BE(mac.at(-1) & 15) & 0x7fffffff) % 1000000).padStart(6, "0");
    await api("admin/unlock", 200, { ...owner.web, method: "POST", data: { code } });
    assert.equal((await api("junior/reviews", 200, owner.web)).value.reviews[0].id, invite.id);
    await api(`${base}/approve`, 200, { ...owner.web, ...approve });
    await api(`${base}/approve`, 404, { ...owner.web, ...approve });
    await api(`${base}/profile`, 409, { ...stranger.web, method: "POST", data: child });
    await api(`${base}/profile`, 400, { ...guardian.web, method: "POST", data: { ...child, birthDate: birthday(12) } });
    assert.equal((await api(`${base}/profile`, 201, { ...guardian.web, method: "POST", data: child })).value.ageBand, "6-8");
    await api(`${base}/profile`, 409, { ...guardian.web, method: "POST", data: child });
    const childPath = `junior/profiles/${invite.id}`;
    assert.deepEqual((await api("junior/profiles", 200, stranger.web)).value.profiles, []);
    assert.deepEqual((await api("junior/profiles", 200, owner.web)).value.profiles, []);
    assert.deepEqual((await api("community/people?q=Junior%2007", 200, stranger.web)).value.people, []);
    assert.equal(await db.prepare("SELECT count(*) n FROM room_members WHERE user_id=?").bind(invite.id).first("n"), 0);
    await api(`${childPath}/coach-support`, 404, guardian.web);
    await api(`${childPath}/activity`, 404, stranger.web);
    const day = new Date().toISOString().slice(0, 10);
    await api(`${childPath}/activity`, 400, { ...coach.web, method: "POST", data: { day, activity: "bodyweight-basics" } });
    await api(`${childPath}/activity`, 404, { ...guardian.web, method: "POST", data: { day, activity: "coordination" } });
    await api(`${childPath}/activity`, 201, { ...coach.web, method: "POST", data: { day, activity: "coordination" } });
    const report = (await api(`${childPath}/coach-support`, 200, coach.web)).value;
    assert.equal(report.engine, "rules");
    assert.equal(report.counts.coordination, 1);
    assert.deepEqual(report.observations, ["participation", "balance", "coordination"]);
    const native = (await api("auth/mobile/login", 200, { method: "POST", data: { email: guardian.email, password, device: "Junior test" } })).value;
    const bearer = { bearer: `Bearer ${native.accessToken}` };
    assert.deepEqual((await api(`${childPath}/activity`, 200, bearer)).value.entries, [{ day, activity: "coordination" }]);

    // ---- IRON JUNIOR FINAL: каталог, єдине джерело віку, дозволи, групи, програми, досягнення, звіт
    const catalog = (await api("junior/catalog", 200, coach.web)).value;
    assert.ok(catalog.exercises.length >= 40, "catalog has 40+ exercises");
    assert.ok(catalog.exercises.every(e => e.bands.length >= 1 && e.category && e.equipment && e.supervision));
    const teenLogin = await api("login", 200, { method: "POST", data: { email: "age-screen@junior.invalid", password } }).catch(() => null);
    assert.equal(teenLogin, null, "unverified registered teen cannot login before verification");
    const teenai = await fixture(randomUUID(), "teenai", "athlete", db);
    await db.prepare("INSERT INTO account_birth_dates(user_id,birth_date,source,updated_at) VALUES (?,?,?,?)").bind(teenai.id, birthday(15), "backfill", Date.now()).run();
    await db.prepare("UPDATE account_settings SET searchable=1 WHERE user_id=?").bind(teenai.id).run();
    const teenAge = (await api("account/age", 200, teenai.web)).value;
    assert.equal(teenAge.category, "teen");
    assert.equal(teenAge.birthDateSet, true);
    const aiSettings = { goal: "fatloss", level: "beginner", inventory: ["none"], limitations: "", daysPerWeek: 3, minutes: 30, birthYear: 1950, shareProgress: false };
    assert.equal((await api("ai/settings", 403, { ...teenai.web, method: "PUT", data: aiSettings })).value.error, "age_required");
    assert.equal((await api("ai/program", 403, { ...teenai.web, method: "POST", data: { days: 7, goal: "fatloss" } })).value.error, "age_required");
    const people = (await api("social/people?q=teenai", 200, stranger.web)).value.people;
    assert.deepEqual(people, [], "minor with birth_date is hidden from social people search");
    const unknownAge = (await api("account/age", 200, stranger.web)).value;
    assert.equal(unknownAge.ageUnknown, true);
    assert.equal(unknownAge.birthDateSet, false);
    await api("account/birth-date", 200, { ...stranger.web, method: "POST", data: { birthDate: birthday(30) } });
    assert.equal((await api("account/birth-date", 409, { ...stranger.web, method: "POST", data: { birthDate: birthday(31) } })).value.error, "correction_confirmation_required");
    await api("account/birth-date", 200, { ...stranger.web, method: "POST", data: { birthDate: birthday(31), confirmCorrection: true } });
    assert.ok(await db.prepare("SELECT 1 FROM account_age_changes WHERE user_id=? AND kind='correction'").bind(stranger.id).first());

    const link = (await api(`${base}/link`, 200, { ...coach.web, method: "POST", data: {} })).value;
    assert.match(link.token, /^[0-9a-f]{32}$/);
    assert.equal((await api(`junior/invitations/link/${link.token}`, 200, guardian.web)).value.invitation.id, invite.id);
    await api(`junior/invitations/link/${link.token}`, 404, stranger.web);
    await api(`${base}/link`, 404, { ...guardian.web, method: "POST", data: {} });

    const group = (await api("junior/groups", 201, { ...coach.web, method: "POST", data: { name: "Junior 6-8", ageBand: "6-8" } })).value;
    await api(`junior/groups/${group.id}/members`, 201, { ...coach.web, method: "POST", data: { kind: "profile", memberId: invite.id } });
    const wrongGroup = (await api("junior/groups", 201, { ...coach.web, method: "POST", data: { name: "Junior 9-11", ageBand: "9-11" } })).value;
    await api(`junior/groups/${wrongGroup.id}/members`, 409, { ...coach.web, method: "POST", data: { kind: "profile", memberId: invite.id } });
    await api(`junior/groups/${group.id}/members`, 409, { ...coach.web, method: "POST", data: { kind: "user", memberId: teenai.id } });

    const program = (await api("junior/programs", 201, { ...coach.web, method: "POST", data: { title: "Play basics", profileId: invite.id, exerciseIds: ["walk-line-relay", "mirror-moves"] } })).value;
    assert.equal(program.ageBand, "6-8");
    assert.equal((await api("junior/programs", 400, { ...coach.web, method: "POST", data: { title: "Weight loss plan", profileId: invite.id, exerciseIds: ["walk-line-relay"] } })).value.error, "unsafe_program");
    assert.equal((await api("junior/programs", 400, { ...coach.web, method: "POST", data: { title: "Too hard", profileId: invite.id, exerciseIds: ["teen-circuit-light"] } })).value.error, "unsafe_program");
    const session = (await api(`junior/programs/${program.id}/session`, 200, { ...coach.web, method: "POST", data: {} })).value;
    assert.equal(session.sessionsDone, 1);

    await api(`${childPath}/observations`, 201, { ...coach.web, method: "POST", data: { kind: "coordination", note: "Good balance today" } });
    assert.ok((await api(`${childPath}/observations`, 200, guardian.web)).value.observations.length >= 1);
    await api(`${childPath}/achievements`, 201, { ...coach.web, method: "POST", data: { badge: "nature-guardian" } });
    await api(`${childPath}/achievements`, 409, { ...coach.web, method: "POST", data: { badge: "nature-guardian" } });
    const badges = (await api(`${childPath}/achievements`, 200, guardian.web)).value.achievements.map(a => a.badge);
    assert.ok(badges.includes("first-step") && badges.includes("nature-guardian"), `badges: ${badges}`);
    const guardianReport = (await api(`${childPath}/guardian-report`, 200, guardian.web)).value;
    assert.equal(guardianReport.profile.nickname, child.nickname);
    assert.ok(guardianReport.attendance.total >= 2);
    await api(`${childPath}/guardian-report`, 404, stranger.web);
    await api(`${childPath}/guardian-report`, 404, coach.web);

    const second = (await api("junior/invitations", 201, { ...coach.web, method: "POST", data: inviteData })).value;
    const base2 = `junior/invitations/${second.id}`;
    await api(`${base2}/consent`, 200, { ...guardian.web, method: "POST", data: { ...consent, permissions: { profile: true, attendance: true, progress: false, "coach-notes": true, achievements: true, schedule: true } } });
    await api(`${base2}/approve`, 200, { ...owner.web, ...approve });
    await api(`${base2}/profile`, 201, { ...guardian.web, method: "POST", data: { nickname: "Junior Two", birthDate: birthday(8) } });
    await api(`junior/profiles/${second.id}/coach-support`, 403, coach.web);
    assert.equal((await api(`junior/profiles/${second.id}/coach-support`, 403, coach.web)).value.error, "permission_denied");
    await api(base2, 200, { ...guardian.web, method: "DELETE" });
    assert.equal(await db.prepare("SELECT count(*) n FROM junior_profiles WHERE id=?").bind(second.id).first("n"), 0);
    assert.ok(await db.prepare("SELECT 1 FROM junior_consent_events WHERE invitation_id=? AND kind='granted'").bind(second.id).first());
    assert.ok(await db.prepare("SELECT 1 FROM junior_consent_events WHERE invitation_id=? AND kind='revoked'").bind(second.id).first());

    const browserOrigin = (await runtime.ready).origin;
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--disable-dev-shm-usage"] });
    const webGuardian = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await webGuardian.addCookies([{ name: "iron_session", value: guardian.web.cookie.split("=")[1], url: browserOrigin }]);
    await webGuardian.addInitScript(() => localStorage.setItem("iron-locale", "en"));
    const page = await webGuardian.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(`${browserOrigin}/dashboard`, { waitUntil: "domcontentloaded" });
    const panel = page.locator("#junior");
    await panel.locator("summary").click();
    await panel.getByRole("heading", { name: child.nickname }).waitFor();
    await panel.getByRole("button", { name: "View activity log" }).click();
    await panel.getByText(`${day} · Coordination`, { exact: true }).waitFor();

    const visitor = await browser.newPage({ serviceWorkers: "block" });
    visitor.setDefaultTimeout(8000);
    await visitor.goto(browserOrigin, { waitUntil: "domcontentloaded" });
    await visitor.locator("header .header-join").click();
    const registration = visitor.locator("dialog[open]");
    const birth = registration.locator('input[name="birthDate"]');
    await birth.fill(birthday(11));
    assert.equal(await registration.locator('input[name="email"]').isDisabled(), true);
    await birth.fill(birthday(29));
    await registration.locator('input[name="email"]:enabled').waitFor();
    for (const locale of ["uk", "en", "ru", "zh-Hant"]) {
      await visitor.evaluate(language => localStorage.setItem("iron-locale", language), locale);
      await visitor.goto(`${browserOrigin}/privacy`, { waitUntil: "domcontentloaded" });
      await visitor.getByRole("heading", { name: "IRON FORCE JUNIOR" }).waitFor();
      assert.equal(await visitor.locator("html").getAttribute("lang"), locale);
    }

    await db.prepare("UPDATE junior_profiles SET review_at=0 WHERE id=?").bind(invite.id).run();
    await api(`${childPath}/coach-support`, 404, coach.web);
    await api(`${childPath}/activity`, 200, bearer);

    await api(base, 200, { ...bearer, method: "DELETE" });
    await panel.getByRole("button", { name: "Refresh" }).click();
    await panel.getByRole("heading", { name: child.nickname }).waitFor({ state: "hidden" });
    await api(`${childPath}/activity`, 404, coach.web);
    await api(`${childPath}/activity`, 404, guardian.web);
    await api(`${childPath}/coach-support`, 404, coach.web);
    await api(`${base}/profile`, 409, { ...guardian.web, method: "POST", data: child });
    assert.equal(await db.prepare("SELECT count(*) n FROM junior_activity WHERE profile_id=?").bind(invite.id).first("n"), 0);

    const expired = (await api("junior/invitations", 201, { ...coach.web, method: "POST", data: inviteData })).value;
    await db.prepare("UPDATE junior_invitations SET expires_at=0 WHERE id=?").bind(expired.id).run();
    await api(`junior/invitations/${expired.id}/consent`, 404, { ...guardian.web, method: "POST", data: consent });
    assert.deepEqual((await db.prepare("PRAGMA foreign_key_check").all()).results, []);
  } finally {
    await browser?.close();
    await runtime.dispose();
  }
});
