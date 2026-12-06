import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { chromium } from "playwright-core";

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
        await card.getByRole("status").waitFor();
        assert.match(await card.getByRole("status").innerText(), /20/);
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

export async function checkWebModules(api, mailToken, { user, web, otherWeb, appOrigin }) {
  const coachInput = { ...user, email: "coach@recovery.invalid", name: "Recovery Coach", role: "coach" };
  await api("register", 201, { data: coachInput });
  const token = await mailToken(coachInput.email, "verify");
  await api("auth/email/verify/confirm", 200, { data: { token } });
  const coach = await api("login", 200, { data: coachInput });
  const date = new Date().toISOString().slice(0, 10);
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
  const roster = (await api("training/roster", 200, { cookie: coach.cookie })).value.members;
  assert.ok(roster.some((entry) => entry.athlete_id === web.value.account.id));
  const { plan } = (await api("training/plans", 201, {
    cookie: coach.cookie, data: { title: "Release plan", items: [{ exercise: "squat", sets: 1, reps: 8, rest: 45 }] },
  })).value;
  await api("training/assignments", 201, { cookie: coach.cookie, data: {
    plan: plan.id, room: room.id, athlete: web.value.account.id,
  } });
  const [assignment] = (await api("training/assignments", 200, { cookie: web.cookie })).value.assignments;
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
  assert.equal((await api(thread, 200, { cookie: coach.cookie })).value.comments.length, 1);
  await api(thread, 404, { cookie: otherWeb.cookie });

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
  await api("admin/overview", 404, { cookie: coach.cookie });
  console.log("WEB modules passed: room membership and privacy, coach consent and revocation, assignments, comments, events, leaderboards, and private habits.");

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
