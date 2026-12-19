import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

// Browser acceptance for IRON ECO: real athlete UI flow on /eco — create an
// activity, join a challenge, submit a result, organizer verifies via the
// API, athlete sees the verified state, publishes a record to IRON SOCIAL —
// plus locale/theme and screenshot capture.
async function openEco(browser, origin, cookie, { width = 1440, locale = "en", theme = "dark" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block", timezoneId: "UTC" });
  await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
  await page.addInitScript(({ locale, theme }) => {
    localStorage.setItem("iron-locale", locale);
    localStorage.setItem("iron-theme", theme);
  }, { locale, theme });
  await page.goto(new URL("/eco", origin).href);
  await page.locator(".eco-cabinet").waitFor();
  return page;
}

export async function checkWebEco(api, db, mailToken, { web, appOrigin }) {
  void db;
  // Coach organizer fixture (registered through the real mail flow).
  const coachInput = { email: "eco-coach@recovery.invalid", name: "Eco Coach", role: "coach", password: randomUUID(), birthDate: "1990-01-01" };
  await api("register", 201, { data: coachInput });
  await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(coachInput.email, "verify") } });
  const coach = await api("login", 200, { data: coachInput });
  const challengeId = (await api("eco/challenges", 201, {
    cookie: coach.cookie,
    data: { title: "Browser Bag Week", description: "Browser acceptance challenge", rules: "Daily reusable bag", category: "plastic_less", unit: "sessions", targetValue: 7, startsOn: "2026-12-01", endsOn: "2026-12-31", teamId: null, roomId: null },
  })).value.challengeId;

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const shotDir = process.env.ECO_SCREENSHOTS;
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const shot = async (page, name) => { if (shotDir) await page.screenshot({ path: shotDir + "/" + name, fullPage: true }); };

  try {
    const page = await openEco(browser, appOrigin, web.cookie);

    // Create an activity through the real form.
    await page.getByRole("tab", { name: "Eco activities" }).click();
    await page.getByLabel("Title", { exact: true }).fill("Browser park walk");
    await page.getByRole("button", { name: "Save activity" }).click();
    await page.locator(".eco-flash").waitFor();
    const recordCard = page.locator(".eco-card", { hasText: "Browser park walk" });
    await recordCard.waitFor();
    await shot(page, "eco-activities-desktop-en.png");

    // Join the challenge and submit a result from the UI.
    await page.getByRole("tab", { name: "Eco challenges" }).click();
    const card = page.locator(".eco-card", { hasText: "Browser Bag Week" });
    await card.waitFor();
    await card.getByRole("button", { name: "Join", exact: true }).click();
    await page.locator(".eco-flash").waitFor();
    await card.getByRole("button", { name: "Details" }).click();
    const detail = page.locator(".eco-detail");
    await detail.getByLabel(/Quantity result/).fill("7");
    await detail.getByRole("button", { name: "Submit result" }).click();
    await detail.getByText(/Pending review/).waitFor();

    // Organizer verifies through the API; athlete sees Verified after reload.
    const me = (await api("me", 200, { cookie: web.cookie })).value.account;
    await api(`eco/challenges/${challengeId}/results/${me.id}/review`, 200, { cookie: coach.cookie, data: { decision: "verify" } });
    await page.reload();
    await page.locator(".eco-cabinet").waitFor();
    await page.getByRole("tab", { name: "Eco challenges" }).click();
    await page.locator(".eco-card", { hasText: "Browser Bag Week" }).getByRole("button", { name: "Details" }).click();
    await page.locator(".eco-detail").getByText(/Verified by organizer/).waitFor();
    await shot(page, "eco-challenges-desktop-en.png");

    // Publish the activity record to IRON SOCIAL from the UI.
    await page.getByRole("tab", { name: "Eco activities" }).click();
    await page.locator(".eco-card", { hasText: "Browser park walk" }).getByRole("button", { name: /Publish to IRON SOCIAL/ }).click();
    await page.locator(".eco-flash", { hasText: "Published" }).waitFor();

    // Contribution + achievements tabs render factual data.
    await page.getByRole("tab", { name: "My contribution" }).click();
    await page.getByRole("heading", { name: "Personal contribution" }).waitFor();
    await page.getByRole("tab", { name: "Achievements" }).click();
    await page.locator(".eco-ach", { hasText: "First green step" }).waitFor();

    // Mobile viewport.
    const mobile = await openEco(browser, appOrigin, web.cookie, { width: 390 });
    await mobile.getByRole("tab", { name: "Eco activities" }).click();
    await mobile.locator(".eco-card", { hasText: "Browser park walk" }).waitFor();
    await shot(mobile, "eco-activities-mobile-en.png");

    // Ukrainian + light theme, Russian, Traditional Chinese tabs.
    const uk = await openEco(browser, appOrigin, web.cookie, { locale: "uk", theme: "light", width: 390 });
    assert.equal(await uk.locator("html").getAttribute("data-theme"), "light");
    await uk.getByRole("tab", { name: /Екоактивності/ }).waitFor();
    await uk.getByRole("tab", { name: /Досягнення/ }).waitFor();
    await shot(uk, "eco-activities-mobile-uk-light.png");
    const ru = await openEco(browser, appOrigin, web.cookie, { locale: "ru", theme: "light" });
    await ru.getByRole("tab", { name: /Экоактивности/ }).waitFor();
    const zh = await openEco(browser, appOrigin, web.cookie, { locale: "zh-Hant", theme: "dark" });
    await zh.getByRole("tab", { name: /環保活動/ }).first().waitFor();

    console.log("IRON ECO browser flow passed: activity create, challenge join/result, organizer verify, verified state, SOCIAL publish, contribution/achievements, mobile, uk/ru/zh-Hant + light/dark.");
  } finally {
    await browser.close();
  }
}
