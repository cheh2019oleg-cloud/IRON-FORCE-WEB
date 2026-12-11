import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

// Browser acceptance for COACH CENTER: real coach UI invite, athlete accept +
// granular consent, group, builder program, assignment, athlete completion to
// a factual workout, analytics, calendar + attendance, report send, IRON AI
// summary draft apply, IRON SOCIAL message, profile save, consent revocation,
// second-coach isolation, mobile, uk/ru/zh-Hant + light/dark, screenshots.
async function openCoach(browser, origin, cookie, { width = 1440, locale = "en", theme = "dark" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block", timezoneId: "UTC" });
  await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
  await page.addInitScript(({ locale, theme }) => {
    localStorage.setItem("iron-locale", locale);
    localStorage.setItem("iron-theme", theme);
  }, { locale, theme });
  await page.goto(new URL("/coach", origin).href);
  await page.locator(".coach-cabinet").waitFor();
  return page;
}

function localDateTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

export async function checkWebCoach(api, db, mailToken, { web, appOrigin }) {
  void db;
  const athlete = (await api("me", 200, { cookie: web.cookie })).value.account;
  // Coach fixture through the real mail flow.
  const coachInput = { email: "coach-center@recovery.invalid", name: "Browser Coach", role: "coach", password: randomUUID(), birthDate: "1990-01-01" };
  await api("register", 201, { data: coachInput });
  await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(coachInput.email, "verify") } });
  const coach = await api("login", 200, { data: coachInput });
  const coachAccount = (await api("me", 200, { cookie: coach.cookie })).value.account;
  // Second coach for isolation assertions.
  const coach2Input = { email: "coach-center-2@recovery.invalid", name: "Other Coach", role: "coach", password: randomUUID(), birthDate: "1991-01-01" };
  await api("register", 201, { data: coach2Input });
  await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(coach2Input.email, "verify") } });
  const coach2 = await api("login", 200, { data: coach2Input });
  assert.equal((await api("coach/clients", 200, { cookie: coach2.cookie })).value.clients.length, 0);

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const shotDir = process.env.COACH_SCREENSHOTS;
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const shot = async (page, name) => { if (shotDir) await page.screenshot({ path: shotDir + "/" + name, fullPage: true }); };

  try {
    const page = await openCoach(browser, appOrigin, coach.cookie);
    await page.getByRole("tab", { name: "Overview" }).waitFor();
    await page.getByRole("tab", { name: "My athletes" }).waitFor();
    await shot(page, "coach-overview-desktop-en.png");

    // Coach invites the existing athlete by user ID (no fake accounts).
    await page.getByRole("tab", { name: "My athletes" }).click();
    await page.getByLabel("Invite athlete (user ID)").fill(athlete.id);
    await page.getByRole("button", { name: "Invite", exact: true }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "Recovery Athlete" }).waitFor();
    await shot(page, "coach-clients-invited-en.png");

    // Athlete accepts and grants profile+training consent from the real UI.
    const athletePage = await openCoach(browser, appOrigin, web.cookie);
    await athletePage.getByText("My coach and assignments").waitFor();
    const inviteRow = athletePage.locator("li", { hasText: "Browser Coach" }).first();
    await inviteRow.getByRole("button", { name: "Accept", exact: true }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await athletePage.getByLabel("Grant consent to coach (ID)").fill(coachAccount.id);
    await athletePage.getByRole("button", { name: "Grant consent to coach (ID)" }).click();
    await athletePage.locator(".coach-flash").waitFor();

    // Coach sees the consented client card (profile/training gated open).
    await page.reload();
    await page.locator(".coach-cabinet").waitFor();
    await page.getByRole("tab", { name: "My athletes" }).click();
    await page.locator(".coach-card", { hasText: "Recovery Athlete" }).getByRole("button", { name: "Details" }).click();
    await page.locator(".coach-detail", { hasText: "Recovery Athlete" }).waitFor();
    await shot(page, "coach-client-card-en.png");

    // Group through the existing IRON ROOM machinery.
    await page.getByRole("tab", { name: "Sport groups" }).click();
    await page.getByLabel("Group name").fill("Browser Strength Group");
    await page.getByLabel("Direction").fill("Strength");
    await page.getByLabel("Level").fill("Beginner");
    await page.getByRole("button", { name: "Create group" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "Browser Strength Group" }).waitFor();
    await shot(page, "coach-groups-en.png");

    // Workout builder on ZERO_EXERCISES catalog.
    await page.getByRole("tab", { name: "Workout builder" }).click();
    await page.getByLabel("Workout title").fill("Browser Workout");
    await page.getByRole("button", { name: "Save workout" }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "coach-builder-en.png");

    // Activate + assign the program to the athlete from the programs tab.
    await page.getByRole("tab", { name: "Training programs" }).click();
    const programCard = page.locator(".coach-card", { hasText: "Browser Workout" });
    await programCard.waitFor();
    await programCard.getByRole("button", { name: "Activate" }).click();
    await page.locator(".coach-flash").waitFor();
    const assignForm = page.locator(".coach-form").last();
    await assignForm.locator("select").nth(0).selectOption({ label: "Browser Workout" });
    await assignForm.locator("select").nth(1).selectOption({ label: "Recovery Athlete" });
    await assignForm.getByRole("button", { name: "Assign workout" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "Browser Workout" }).first().waitFor();
    await shot(page, "coach-programs-assigned-en.png");

    // Athlete receives, starts and completes with factual minutes/RPE.
    await athletePage.reload();
    await athletePage.locator(".coach-cabinet").waitFor();
    const assignmentCard = athletePage.locator(".coach-card", { hasText: "Browser Workout" }).last();
    await assignmentCard.waitFor();
    await assignmentCard.getByRole("button", { name: "Received", exact: true }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await assignmentCard.getByRole("button", { name: "Start", exact: true }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await assignmentCard.getByLabel("Actual minutes").fill("60");
    await assignmentCard.getByLabel("Difficulty (RPE 1–10)").fill("7");
    await assignmentCard.getByLabel("Perceived difficulty 1–10").fill("6");
    await assignmentCard.getByRole("button", { name: "Complete" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await assignmentCard.getByText(/done/).waitFor();
    await shot(athletePage, "coach-athlete-completed-en.png");

    // Coach feedback on the completed assignment.
    await page.reload();
    await page.locator(".coach-cabinet").waitFor();
    await page.getByRole("tab", { name: "Training programs" }).click();
    await page.locator(".coach-card", { hasText: "Browser Workout" }).getByRole("button", { name: "Details" }).click();
    await page.locator(".coach-detail").getByLabel("Coach feedback").fill("Browser feedback: strong session");
    await page.locator(".coach-detail").getByRole("button", { name: "Save" }).click();
    await page.locator(".coach-flash").waitFor();

    // Calendar session + attendance from the real forms.
    await page.getByRole("tab", { name: "Calendar" }).click();
    const start = new Date(Date.now() + 864e5); start.setHours(10, 0, 0, 0);
    const end = new Date(start.getTime() + 3600e3);
    await page.getByLabel("Session title").fill("Browser Session");
    await page.getByLabel("Starts").fill(localDateTime(start));
    await page.getByLabel("Ends").fill(localDateTime(end));
    await page.getByRole("button", { name: "Create session" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator("li", { hasText: "Browser Session" }).first().waitFor();
    await shot(page, "coach-calendar-en.png");

    await page.getByRole("tab", { name: "Attendance" }).click();
    const attForm = page.locator(".coach-form").first();
    await attForm.locator("select").nth(0).selectOption({ label: "Browser Session" });
    await attForm.locator("select").nth(1).selectOption({ label: "Recovery Athlete" });
    await attForm.getByRole("button", { name: "Mark attendance" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator("li", { hasText: "present" }).first().waitFor();
    await shot(page, "coach-attendance-en.png");

    // Factual analytics after the completed workout.
    await page.getByRole("tab", { name: "Analytics" }).click();
    await page.locator(".coach-form").first().locator("select").nth(0).selectOption({ label: "Recovery Athlete" });
    await page.getByRole("button", { name: "Analytics", exact: true }).click();
    await page.locator(".coach-bars").waitFor();
    await shot(page, "coach-analytics-en.png");

    // Weekly report: generate, comment, send to the athlete.
    await page.getByRole("tab", { name: "Reports" }).click();
    const reportFormEl = page.locator(".coach-form").first();
    await reportFormEl.locator("select").nth(1).selectOption({ label: "Recovery Athlete" });
    await reportFormEl.getByLabel("Program title").fill("Browser Weekly Report");
    await reportFormEl.getByRole("button", { name: "Generate report" }).click();
    await page.locator(".coach-flash").waitFor();
    const reportCard = page.locator(".coach-card", { hasText: "Browser Weekly Report" });
    await reportCard.waitFor();
    await reportCard.getByRole("button", { name: "Details" }).click();
    await page.locator(".coach-detail").getByLabel("Coach comment").fill("Browser comment");
    await page.locator(".coach-detail").getByRole("button", { name: "Save" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-detail").getByRole("button", { name: "Send to athlete" }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "coach-reports-en.png");

    // Athlete sees the sent report.
    await athletePage.reload();
    await athletePage.locator(".coach-cabinet").waitFor();
    await athletePage.locator("li", { hasText: "Browser Weekly Report" }).waitFor();

    // IRON AI summary draft: create as draft, apply explicitly as coach.
    await page.getByRole("tab", { name: "IRON AI — coach assistant" }).click();
    const aiForm = page.locator(".coach-form").first();
    await aiForm.locator("select").nth(0).selectOption({ label: "Recovery Athlete" });
    await aiForm.getByRole("button", { name: "Summary draft" }).click();
    await page.locator(".coach-flash").waitFor();
    const draftCard = page.locator(".coach-card", { hasText: "summary" }).first();
    await draftCard.waitFor();
    await draftCard.getByRole("button", { name: "Apply draft" }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "coach-ai-en.png");

    // Communication uses existing IRON SOCIAL conversations.
    await api("account/profile", 200, { cookie: web.cookie, method: "PUT", data: { name: "Recovery Athlete", searchable: true } });
    await page.getByRole("tab", { name: "Communication" }).click();
    await page.getByLabel("Message an athlete").fill("Recovery");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    const personRow = page.locator("li", { hasText: "Recovery Athlete" }).first();
    await personRow.waitFor();
    await personRow.getByRole("button", { name: "Message" }).click();
    await page.locator(".coach-detail").waitFor();
    await page.locator(".coach-detail").getByLabel("Message", { exact: true }).fill("Browser hello from coach");
    await page.locator(".coach-detail").getByRole("button", { name: "Send", exact: true }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-detail", { hasText: "Browser hello from coach" }).waitFor();
    await shot(page, "coach-comms-en.png");

    // Competitions tab (ARENA/ECO integration surface) renders its note.
    await page.getByRole("tab", { name: "Competitions & marathons" }).click();
    await page.getByText(/IRON ARENA/).first().waitFor();
    await shot(page, "coach-competitions-en.png");

    // My IRON ROOM lists the created group with an invite code.
    await page.reload();
    await page.locator(".coach-cabinet").waitFor();
    await page.getByRole("tab", { name: "My IRON ROOM" }).click();
    await page.locator(".coach-card", { hasText: "Browser Strength Group" }).waitFor();
    await page.locator(".coach-card", { hasText: "Browser Strength Group" }).getByRole("button", { name: "Rotate invite code" }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "coach-room-en.png");

    // Professional profile save + public preview without a fake verified badge.
    await page.getByRole("tab", { name: "Professional profile" }).click();
    await page.getByLabel("Specialty").fill("Strength coaching");
    await page.getByLabel("Professional bio").fill("Browser coach bio");
    await page.getByRole("button", { name: "Save" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.getByText(/verified coach/).waitFor();
    await shot(page, "coach-profile-en.png");

    await page.getByRole("tab", { name: "Settings" }).click();
    await page.getByText(/closed child profiles/).waitFor();
    await shot(page, "coach-settings-en.png");

    // Second coach still sees no client data (isolation).
    assert.equal((await api("coach/clients", 200, { cookie: coach2.cookie })).value.clients.length, 0);
    assert.equal((await api("coach/overview", 200, { cookie: coach2.cookie })).value.counts.activeClients, 0);

    // Re-login persistence for the coach session data.
    const relogin = await api("login", 200, { data: coachInput });
    assert.equal((await api("coach/clients", 200, { cookie: relogin.cookie })).value.clients.length, 1);

    // Revocation: athlete revokes consent; coach card locks training data.
    await athletePage.reload();
    await athletePage.locator(".coach-cabinet").waitFor();
    await athletePage.getByRole("button", { name: "Revoke consent" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await page.reload();
    await page.locator(".coach-cabinet").waitFor();
    await page.getByRole("tab", { name: "My athletes" }).click();
    await page.locator(".coach-card", { hasText: "Recovery Athlete" }).getByRole("button", { name: "Details" }).click();
    await page.locator(".coach-detail").getByText(/No access without/).first().waitFor();
    await shot(page, "coach-after-revoke-en.png");

    // Mobile viewport.
    const mobile = await openCoach(browser, appOrigin, coach.cookie, { width: 390 });
    await mobile.getByRole("tab", { name: "Overview" }).waitFor();
    await shot(mobile, "coach-overview-mobile-en.png");

    // Ukrainian + light, Russian, Traditional Chinese tabs.
    const uk = await openCoach(browser, appOrigin, coach.cookie, { locale: "uk", theme: "light", width: 390 });
    assert.equal(await uk.locator("html").getAttribute("data-theme"), "light");
    await uk.getByRole("tab", { name: /Мої спортсмени/ }).waitFor();
    await uk.getByRole("tab", { name: /Налаштування/ }).waitFor();
    await shot(uk, "coach-overview-mobile-uk-light.png");
    const ru = await openCoach(browser, appOrigin, coach.cookie, { locale: "ru", theme: "light" });
    await ru.getByRole("tab", { name: /Мои спортсмены/ }).waitFor();
    const zh = await openCoach(browser, appOrigin, coach.cookie, { locale: "zh-Hant", theme: "dark" });
    await zh.getByRole("tab", { name: /我的運動員/ }).waitFor();

    console.log("COACH CENTER browser flow passed: invite/accept/consent, group, builder, assignment+completion, feedback, calendar/attendance, analytics, report send, AI draft apply, SOCIAL message, profile, isolation, revocation lock, mobile, uk/ru/zh-Hant + light/dark.");
  } finally {
    await browser.close();
  }
}
