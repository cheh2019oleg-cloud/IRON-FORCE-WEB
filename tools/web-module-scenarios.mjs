import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { performance } from "node:perf_hooks";
import { chromium } from "playwright-core";

function localDate(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

async function checkRoomSchedule(api, db, origin, room, coach, athlete, outsider) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const path = "rooms/" + room.id + "/schedule";
  const calendar = "#schedule-" + room.id;
  const scheduled = "Room browser training";
  const cancelled = "Room browser cancellation";
  const start = new Date(Date.now() + 3_600_000).toISOString().slice(0, 16);
  const startsAt = Date.parse(start + "Z");

  try {
    async function openRoom(cookie, width) {
      const page = await browser.newPage({
        viewport: { width, height: 900 }, serviceWorkers: "block", timezoneId: "UTC",
      });
      await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
      await page.addInitScript(() => localStorage.setItem("iron-locale", "en"));
      await page.goto(new URL("/dashboard", origin).href);
      await page.locator(calendar).locator("summary").click();
      return page;
    }
    const coachPage = await openRoom(coach.cookie, 1440);
    const coachCalendar = coachPage.locator(calendar);
    for (const title of [scheduled, cancelled]) {
      await coachCalendar.getByLabel("Event name").fill(title);
      await coachCalendar.getByLabel("Session start").fill(start);
      await coachCalendar.locator('input[name="duration"]').fill("45");
      await coachCalendar.getByRole("button", { name: "Schedule session" }).click();
      await coachCalendar.getByRole("heading", { name: title, exact: true }).waitFor();
    }
    const list = (await api(path, 200, { cookie: coach.cookie })).value.sessions;
    const session = list.find(({ title }) => title === scheduled);
    assert.equal(session.starts_at, startsAt);
    assert.equal(session.duration_minutes, 45);

    coachPage.once("dialog", (confirmation) => confirmation.accept());
    const cancelledCard = coachCalendar.getByRole("article").filter({ hasText: cancelled });
    await cancelledCard.getByRole("button", { name: "Cancel session" }).click();
    await cancelledCard.getByText(/Cancelled/).waitFor();

    const athletePage = await openRoom(athlete.cookie, 390);
    const athleteCalendar = athletePage.locator(calendar);
    await athleteCalendar.getByRole("heading", { name: scheduled, exact: true }).waitFor();
    await athleteCalendar.getByRole("article").filter({ hasText: cancelled }).getByText(/Cancelled/).waitFor();
    assert.equal(await athleteCalendar.getByRole("button", { name: "Schedule session" }).count(), 0);
    await api(path, 404, { cookie: outsider.cookie });
    const attendance = path + "/" + session.id + "/attendance";
    const attendanceEditor = attendance + "/" + athlete.value.account.id;
    await api(attendance, 403, { cookie: athlete.cookie });
    await api(attendanceEditor, 404, { cookie: coach.cookie, method: "PUT", data: { status: "present" } });

    // Age only this isolated fixture to exercise attendance without waiting an hour.
    await db.prepare("UPDATE room_sessions SET starts_at=? WHERE id=? AND room_id=?")
      .bind(Date.now() - 60_000, session.id, room.id).run();
    await coachPage.reload();
    await coachCalendar.locator("summary").click();
    const card = coachCalendar.getByRole("article").filter({ hasText: scheduled });
    await card.getByRole("button", { name: "Attendance" }).click();
    await card.getByLabel(athlete.value.account.name).selectOption("present");
    await card.getByRole("button", { name: "Save" }).click();
    await card.getByRole("status").getByText("Saved", { exact: true }).waitFor();

    await athletePage.reload();
    await athleteCalendar.locator("summary").click();
    await athleteCalendar.getByRole("article").filter({ hasText: scheduled }).getByText(/Present/).waitFor();
  } finally {
    await browser.close();
  }
  console.log("Room schedule passed in Chromium: coach scheduling, cancellation, attendance and the mobile athlete view.");
}

async function checkCoachBrowser(origin, cookie, revokeConsent) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const labels = [
    ["uk", "Звіт IRON AI"], ["en", "IRON AI report"],
    ["ru", "Отчёт IRON AI"], ["zh-Hant", "IRON AI 報告"],
  ];

  try {
    for (const [index, [locale, label]] of labels.entries()) {
      const theme = index % 2 ? "light" : "dark";
      const page = await browser.newPage({
        viewport: { width: index % 2 ? 1440 : 390, height: 900 },
        serviceWorkers: "block",
      });
      try {
        await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
        await page.addInitScript(({ locale, theme }) => {
          localStorage.setItem("iron-locale", locale);
          localStorage.setItem("iron-theme", theme);
        }, { locale, theme });
        await page.goto(new URL("/dashboard", origin).href);
        const panel = page.locator("#training-builder");
        await panel.locator("summary").click();
        const report = panel.getByRole("button", { name: label });
        const card = panel.locator("article.functional-card").filter({ has: page.getByRole("button", { name: label }) });
        await report.click();
        const reportMetrics = card.getByRole("status").locator("p").nth(1);
        await reportMetrics.waitFor();
        assert.match(await reportMetrics.innerText(), /\b20\b/);
        assert.equal(await page.locator("html").getAttribute("data-theme"), theme);

        if (index === labels.length - 1) {
          await revokeConsent();
          await report.click();
          await card.getByRole("alert").waitFor();
          assert.equal(await card.getByRole("status").count(), 0);
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log("Coach report passed in Chromium in four locales, with consent revocation checked through the WEB UI.");
}

async function checkHabitBrowser(origin, cookie) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
    await page.goto(new URL("/dashboard", origin).href);
    const tracker = page.locator("#habit-tracker");
    const english = "Gambling-free day";
    await page.locator(".select-language select").selectOption("en");
    const picker = tracker.getByLabel("Habit template");
    await picker.getByRole("option", { name: english }).waitFor({ state: "attached" });
    assert.equal(await picker.getByRole("option").count(), 9);
    await picker.selectOption({ label: english });
    const name = tracker.getByLabel("Habit name");
    assert.equal(await name.inputValue(), english);
    const edited = "A day without online gambling";
    await name.fill(edited);
    await tracker.getByRole("button", { name: "Add a habit" }).click();
    const entry = tracker.locator("li").filter({ hasText: edited });
    const checkedDay = await page.evaluate(() => new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()));
    const checkIn = entry.locator(".habit-check");
    await checkIn.click();
    await entry.locator('.habit-check[aria-pressed="true"]').waitFor();

    await page.reload();
    await entry.locator('.habit-check[aria-pressed="true"]').waitFor();
    for (const [locale, label] of [["uk", "Шаблон звички"], ["ru", "Шаблон привычки"], ["zh-Hant", "習慣範本"]]) {
      await page.locator(".select-language select").selectOption(locale);
      const options = tracker.getByLabel(label).getByRole("option");
      await options.last().waitFor({ state: "attached" });
      assert.equal(await options.count(), 9);
      await entry.waitFor();
    }
    return { title: edited, day: checkedDay };
  } finally {
    await browser.close();
  }
}

function adminCode() {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  // The local all-A Base32 fixture decodes to twenty zero bytes.
  const digest = createHmac("sha1", Buffer.alloc(20)).update(counter).digest();
  const value = digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, "0");
}

export async function checkWebModules(api, db, mailToken, { user, web, otherWeb, appOrigin, adminCookie }) {
  const coachInput = { ...user, email: "coach@recovery.invalid", name: "Recovery Coach", role: "coach" };
  await api("register", 201, { data: coachInput });
  const token = await mailToken(coachInput.email, "verify");
  await api("auth/email/verify/confirm", 200, { data: { token } });
  const coach = await api("login", 200, { data: coachInput });
  const date = localDate();
  const roomInput = { title: "Recovery Room", description: "Private group" };
  await api("rooms", 403, { cookie: web.cookie, data: roomInput });
  const { room } = (await api("rooms", 201, { cookie: coach.cookie, data: roomInput })).value;
  const roomApi = "rooms/" + room.id;
  const roomFeed = "community/" + roomApi + "/posts";
  await api(roomFeed, 404, { cookie: otherWeb.cookie });
  await api("rooms/join", 200, { cookie: web.cookie, data: { invite: room.invite } });
  const memberView = (await api("rooms", 200, { cookie: web.cookie })).value.rooms;
  assert.equal(memberView.find((r) => r.id === room.id).invite, null);
  await api(roomApi + "/roster", 403, { cookie: web.cookie });
  await checkRoomSchedule(api, db, appOrigin, room, coach, web, otherWeb);
  const roster = (await api("training/roster", 200, { cookie: coach.cookie })).value.members;
  assert.ok(roster.some((entry) => entry.athlete_id === web.value.account.id));
  const { plan } = (await api("training/plans", 201, {
    cookie: coach.cookie, data: { title: "Release plan", items: [{ exercise: "squat", sets: 1, reps: 8, rest: 45 }] },
  })).value;
  await api("training/assignments", 201, { cookie: coach.cookie, data: {
    plan: plan.id, room: room.id, athlete: web.value.account.id,
  } });
  const [assignment] = (await api("training/assignments", 200, { cookie: web.cookie })).value.assignments;
  const { value: automatic } = await api("training/guidance", 200, { cookie: web.cookie, data: { assignment: "" } });
  assert.equal(automatic.mode, "coach");
  assert.equal(automatic.report.id, assignment.id);
  assert.equal(Object.hasOwn(automatic, "items"), false);
  const guidance = (cookie, expected) => api("training/guidance", expected, { cookie, data: { assignment: assignment.id } });
  const complete = (day, minutes) => api("training/complete", 201, { cookie: web.cookie, data: { id: assignment.id, date: day, minutes } });
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  await complete(yesterday, 40);
  await guidance(coach.cookie, 404);
  await api(roomApi + "/consent", 200, { cookie: web.cookie, method: "PUT" });
  assert.equal((await guidance(coach.cookie, 200)).value.report.sessions, 0);
  await complete(date, 20);
  const report = (await guidance(coach.cookie, 200)).value;
  assert.equal(report.mode, "coach");
  assert.equal(report.report.sessions, 1);
  assert.equal(report.report.minutes, 20);
  assert.equal((await guidance(web.cookie, 200)).value.report.minutes, 60);
  await guidance(otherWeb.cookie, 404);
  await checkCoachBrowser(appOrigin, coach.cookie, () => api(roomApi + "/consent", 200, { cookie: web.cookie, method: "DELETE" }));
  await guidance(coach.cookie, 404);
  await api(roomApi + "/consent", 200, { cookie: web.cookie, method: "PUT" });
  await api(roomApi + "/members/self", 200, { cookie: web.cookie, method: "DELETE" });
  await guidance(coach.cookie, 404);
  await api("rooms/join", 200, { cookie: web.cookie, data: { invite: room.invite } });
  await guidance(coach.cookie, 404);

  await api(roomFeed, 201, { cookie: coach.cookie, data: { body: "Recovery private post" } });
  const [post] = (await api(roomFeed, 200, { cookie: web.cookie })).value.posts;
  const thread = "community/posts/" + post.id + "/comments";
  await api(thread, 201, { cookie: web.cookie, data: { body: "Recovery room reply" } });
  const [comment] = (await api(thread, 200, { cookie: coach.cookie })).value.comments;
  assert.equal(comment.body, "Recovery room reply");
  await api(thread, 404, { cookie: otherWeb.cookie });
  await api(thread + "/" + comment.id + "/report", 200, { cookie: coach.cookie, data: { reason: "Moderation rehearsal" } });

  for (const [kind, unit] of [["arena", "seconds"], ["eco", "grams"]]) {
    const eventsApi = "community/events/" + kind;
    await api(eventsApi, 201, { cookie: coach.cookie, data: { title: "Release event", description: "Acceptance event", date } });
    const [event] = (await api(eventsApi, 200, { cookie: web.cookie })).value.events;
    const eventApi = "community/events/" + event.id;
    await api(eventApi + "/entry", 200, { cookie: web.cookie, method: "PUT" });
    await api(eventApi + "/result", 200, { cookie: web.cookie, method: "PUT", data: { value: 120 } });
    const pending = (await api(eventApi + "/leaderboard", 200, { cookie: web.cookie })).value;
    assert.equal(pending.unit, unit);
    assert.deepEqual(pending.rankings, []);
    const review = eventApi + "/reviews/" + web.value.account.id;
    await api(review, 403, { cookie: otherWeb.cookie, method: "PUT", data: { state: "verified", value: 120 } });
    await api(review, 200, { cookie: coach.cookie, method: "PUT", data: { state: "verified", value: 120 } });
    const ranked = (await api(eventApi + "/leaderboard", 200, { cookie: web.cookie })).value.rankings;
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[0].value, 120);
  }

  const { habit } = (await api("habits", 201, { cookie: web.cookie, data: { title: "Recovery sleep routine" } })).value;
  const checkIn = "habits/" + habit.id + "/days/" + date;
  await api(checkIn, 200, { cookie: web.cookie, method: "PUT" });
  await api(checkIn, 404, { cookie: otherWeb.cookie, method: "PUT" });
  assert.deepEqual((await api("habits", 200, { cookie: otherWeb.cookie })).value.habits, []);
  assert.deepEqual((await api("habits", 200, { cookie: web.cookie })).value.habits[0].days, [date]);
  const habitTitle = await checkHabitBrowser(appOrigin, web.cookie);
  const savedHabit = (await api("habits", 200, { cookie: web.cookie })).value.habits.find(({ title }) => title === habitTitle.title);
  assert.ok(savedHabit.days.includes(habitTitle.day), `${habitTitle.day} not in ${savedHabit.days.join(",")}`);
  assert.deepEqual((await api("habits", 200, { cookie: otherWeb.cookie })).value.habits, []);
  await api("habits", 403, { cookie: coach.cookie });
  await api("admin/overview", 404, { cookie: coach.cookie });
  await api("admin/overview", 401, { cookie: adminCookie });
  const code = adminCode();
  await api("admin/unlock", 200, { cookie: adminCookie, data: { code } });
  await api("admin/unlock", 401, { cookie: adminCookie, data: { code } });
  const { commentReports } = (await api("admin/operations", 200, { cookie: adminCookie })).value;
  assert.ok(commentReports.some((report) => report.id === comment.id));
  await api("admin/comments/" + comment.id, 200, { cookie: adminCookie, method: "PUT", data: { decision: "hide" } });
  assert.deepEqual((await api(thread, 200, { cookie: coach.cookie })).value.comments, []);
  const { audit } = (await api("admin/overview", 200, { cookie: adminCookie })).value;
  assert.ok(audit.some((event) => event.target_id === comment.id && event.action === "hide_comment"));
  const suspend = "admin/accounts/" + otherWeb.value.account.id + "/suspension";
  await api(suspend, 200, { cookie: adminCookie, method: "PUT" });
  await api("workouts", 401, { cookie: otherWeb.cookie });
  await api(suspend, 200, { cookie: adminCookie, method: "DELETE" });
  await api("workouts", 401, { cookie: otherWeb.cookie });
  console.log("WEB modules passed: room and coach consent, assignments, comments, events, leaderboards, private habits, administrator TOTP, and audited moderation.");

  const durations = [];
  for (let batch = 0; batch < 20; batch++) {
    await Promise.all(Array.from({ length: 20 }, async (_, index) => {
      const start = performance.now();
      await api(index % 2 ? "training/analytics" : "workouts", 200, { cookie: web.cookie });
      durations.push(performance.now() - start);
    }));
  }
  durations.sort((first, second) => first - second);
  console.log(`Isolated D1 read load: ${durations.length} requests at concurrency 20, p95 ${durations[Math.ceil(durations.length * 0.95) - 1].toFixed(1)} ms, no errors.`);
}
