import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

// Browser acceptance for IRON ARENA: real athlete UI flow on /arena —
// join a competition, submit a manual result, organizer verifies via the
// API, athlete sees the verified state, publishes an achievement to
// IRON SOCIAL — plus locale/theme and screenshot capture.
async function openArena(browser, origin, cookie, { width = 1440, locale = "en", theme = "dark" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block", timezoneId: "UTC" });
  await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
  await page.addInitScript(({ locale, theme }) => {
    localStorage.setItem("iron-locale", locale);
    localStorage.setItem("iron-theme", theme);
  }, { locale, theme });
  await page.goto(new URL("/arena", origin).href);
  await page.locator(".arena-cabinet").waitFor();
  return page;
}

export async function checkWebArena(api, db, mailToken, { web, appOrigin }) {
  void db;
  // Coach organizer fixture (registered through the real mail flow).
  const coachInput = { email: "arena-coach@recovery.invalid", name: "Arena Coach", role: "coach", password: randomUUID(), birthDate: "1990-01-01" };
  await api("register", 201, { data: coachInput });
  await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(coachInput.email, "verify") } });
  const coach = await api("login", 200, { data: coachInput });
  const eventId = (await api("arena/events", 201, {
    cookie: coach.cookie,
    data: {
      title: "Browser Reps Cup", description: "Browser acceptance event", rules: "Fair play",
      discipline: "strength", format: "competition", difficulty: "all", unit: "reps",
      winnerCriteria: "high", startsOn: "2026-12-01", endsOn: "2026-12-31",
      regOpensOn: null, regClosesOn: null, maxParticipants: null, targetValue: null,
      teamMode: false, roomId: null, invitedUserId: null,
    },
  })).value.eventId;
  await api(`arena/events/${eventId}/transition`, 200, { cookie: coach.cookie, data: { status: "registration" } });

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const shotDir = process.env.ARENA_SCREENSHOTS;
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const shot = async (page, name) => { if (shotDir) await page.screenshot({ path: shotDir + "/" + name, fullPage: true }); };

  try {
    const page = await openArena(browser, appOrigin, web.cookie);
    await page.getByRole("tab", { name: "Competitions" }).click();
    const card = page.locator(".arena-card", { hasText: "Browser Reps Cup" });
    await card.waitFor();
    await card.getByRole("button", { name: "Join", exact: true }).click();
    await page.locator(".arena-flash").waitFor();
    await card.getByRole("button", { name: "Details" }).click();
    const detail = page.locator(".arena-detail");
    await detail.getByText("Recovery Athlete").waitFor();
    await shot(page, "arena-competitions-desktop-en.png");

    // Organizer opens registration closure and activates the event.
    await api(`arena/events/${eventId}/transition`, 200, { cookie: coach.cookie, data: { status: "reg_closed" } });
    await api(`arena/events/${eventId}/transition`, 200, { cookie: coach.cookie, data: { status: "active" } });

    await page.reload();
    await page.locator(".arena-cabinet").waitFor();
    await page.getByRole("tab", { name: "Competitions" }).click();
    await page.locator(".arena-card", { hasText: "Browser Reps Cup" }).getByRole("button", { name: "Details" }).click();
    const detail2 = page.locator(".arena-detail");
    await detail2.locator('input[inputmode="decimal"]').fill("42");
    await detail2.getByRole("button", { name: "Submit result" }).click();
    await page.locator(".arena-flash").waitFor();
    await detail2.getByText(/42 reps/).waitFor();

    // Organizer verifies through the API; athlete sees Verified after reload.
    const me = (await api("me", 200, { cookie: web.cookie })).value.account;
    await api(`arena/events/${eventId}/results/${me.id}/review`, 200, { cookie: coach.cookie, data: { decision: "verify" } });
    await page.reload();
    await page.locator(".arena-cabinet").waitFor();
    await page.getByRole("tab", { name: "My entries" }).click();
    await page.locator(".arena-card", { hasText: "Browser Reps Cup" }).getByRole("button", { name: "Details" }).click();
    await page.locator(".arena-detail").getByText(/Verified/).waitFor();

    // Publish the first_entry achievement to IRON SOCIAL from the UI.
    await page.getByRole("tab", { name: "Achievements" }).click();
    await page.locator(".arena-ach", { hasText: "first_entry" }).getByRole("button", { name: /Publish/ }).click();
    await page.locator(".arena-flash", { hasText: "Published" }).waitFor();

    // Organize tab renders the creation form for the athlete (challenge only server-side).
    await page.getByRole("tab", { name: "Organize events" }).click();
    await page.getByText("Create event").first().waitFor();

    await shot(page, "arena-organize-desktop-en.png");

    // Mobile viewport.
    const mobile = await openArena(browser, appOrigin, web.cookie, { width: 390 });
    await mobile.getByRole("tab", { name: "Competitions" }).click();
    await mobile.locator(".arena-card", { hasText: "Browser Reps Cup" }).waitFor();
    await shot(mobile, "arena-competitions-mobile-en.png");

    // Ukrainian + light theme, Russian, Traditional Chinese tabs.
    const uk = await openArena(browser, appOrigin, web.cookie, { locale: "uk", theme: "light", width: 390 });
    assert.equal(await uk.locator("html").getAttribute("data-theme"), "light");
    await uk.getByRole("tab", { name: /Змагання/ }).waitFor();
    await uk.getByRole("tab", { name: /Досягнення/ }).waitFor();
    await shot(uk, "arena-competitions-mobile-uk-light.png");
    const ru = await openArena(browser, appOrigin, web.cookie, { locale: "ru", theme: "light" });
    await ru.getByRole("tab", { name: /Соревнования/ }).waitFor();
    const zh = await openArena(browser, appOrigin, web.cookie, { locale: "zh-Hant", theme: "dark" });
    await zh.getByRole("tab", { name: /競賽/ }).waitFor();

    console.log("IRON ARENA browser flow passed: join, details, manual result, organizer verify, verified state, achievement publish, organize tab, mobile, uk/ru/zh-Hant + light/dark.");
  } finally {
    await browser.close();
  }
}
