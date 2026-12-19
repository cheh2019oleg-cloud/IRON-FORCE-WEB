import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

// Browser acceptance for IRON ROOM FINAL: coach creates a room in the UI,
// generates an invite link with QR, athlete joins via /room?invite= link
// (presentation + confirm), feed post/comment/reaction, material, room
// session in calendar, group assignment completion, achievements, manage
// (invite revoke + audit), second-coach isolation, mobile, uk/ru/zh-Hant +
// light/dark, screenshots.
async function openRoom(browser, origin, cookie, { width = 1440, locale = "en", theme = "dark", path = "/room" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block", timezoneId: "UTC" });
  if (cookie) await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
  await page.addInitScript(({ locale, theme }) => {
    localStorage.setItem("iron-locale", locale);
    localStorage.setItem("iron-theme", theme);
  }, { locale, theme });
  await page.goto(new URL(path, origin).href);
  await page.locator(".room-cabinet").waitFor();
  return page;
}

function localDateTime(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

const workoutItem = () => ({
  title: "Browser room day", goal: "Strength", plannedMinutes: 60, circuit: false,
  warmup: [{ exercise: "march", sets: 1, reps: 10 }],
  main: [{ exercise: "squat", sets: 3, reps: 8, weightKg: 20, restSec: 90 }],
  cooldown: [{ exercise: "bird-dog", sets: 1, reps: 6 }],
  notes: "",
});

export async function checkWebRoom(api, db, mailToken, { web, appOrigin }) {
  void db;
  const athlete = (await api("me", 200, { cookie: web.cookie })).value.account;
  assert.equal(athlete.name, "Recovery Athlete");
  const coachInput = { email: "room-browser-coach@recovery.invalid", name: "Browser Room Coach", role: "coach", password: randomUUID(), birthDate: "1990-01-01" };
  await api("register", 201, { data: coachInput });
  await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(coachInput.email, "verify") } });
  const coach = await api("login", 200, { data: coachInput });
  const coach2Input = { email: "room-browser-coach2@recovery.invalid", name: "Other Room Coach", role: "coach", password: randomUUID(), birthDate: "1991-01-01" };
  await api("register", 201, { data: coach2Input });
  await api("auth/email/verify/confirm", 200, { data: { token: await mailToken(coach2Input.email, "verify") } });
  const coach2 = await api("login", 200, { data: coach2Input });
  assert.equal((await api("room-center/rooms", 200, { cookie: coach2.cookie })).value.rooms.length, 0);

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const shotDir = process.env.ROOM_SCREENSHOTS;
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const shot = async (page, name) => { if (shotDir) await page.screenshot({ path: shotDir + "/" + name, fullPage: true }); };
  const tab = async (page, name) => { await page.locator(".coach-tabs").getByRole("button", { name, exact: true }).click(); };

  try {
    const page = await openRoom(browser, appOrigin, coach.cookie);
    await page.getByRole("button", { name: "My rooms" }).waitFor();
    await shot(page, "room-my-rooms-en.png");

    // Coach creates a room through the real form.
    await page.getByLabel("Room name").fill("Browser Iron Club");
    await page.getByLabel(/Description/).fill("Browser strength club");
    await page.getByLabel(/Slug/).fill("browser-iron-club");
    await page.getByLabel("Rules").fill("Be kind and train safe");
    await page.getByRole("button", { name: "Create room", exact: true }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "Browser Iron Club" }).waitFor();
    await shot(page, "room-created-en.png");

    // Overview shows counts and the legacy invite QR.
    await tab(page, "Overview");
    await page.locator(".room-cabinet", { hasText: "Browser Iron Club" }).waitFor();
    await page.locator("img.room-qr").first().waitFor();
    await shot(page, "room-overview-en.png");

    // Manage: create a hashed invite link, capture its code for the athlete flow.
    await tab(page, "Manage");
    await page.getByLabel("Link label").fill("Browser invite");
    await page.getByRole("button", { name: "Create invite link" }).click();
    await page.locator(".coach-flash").waitFor();
    const manageText = await page.locator(".room-cabinet").innerText();
    const codeMatch = manageText.match(/invite=([a-f0-9]{32})/);
    assert.ok(codeMatch, "fresh invite link with code rendered: " + manageText.slice(0, 400));
    const inviteCode = codeMatch[1];
    await page.locator("img.room-qr").first().waitFor();
    await shot(page, "room-manage-invite-en.png");

    // Athlete opens the invite link logged-in: presentation + confirm join.
    const athletePage = await openRoom(browser, appOrigin, web.cookie, { path: "/room?invite=" + inviteCode });
    await athletePage.getByRole("button", { name: "Join this room" }).waitFor();
    await athletePage.locator(".room-presentation", { hasText: "Browser Iron Club" }).waitFor();
    await shot(athletePage, "room-invite-presentation-en.png");
    await athletePage.getByRole("button", { name: "Join this room" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await shot(athletePage, "room-athlete-joined-en.png");

    // Coach sees the athlete in Members.
    await page.reload();
    await page.locator(".room-cabinet").waitFor();
    await tab(page, "Members");
    await page.locator("td", { hasText: "Recovery Athlete" }).first().waitFor();
    await shot(page, "room-members-en.png");

    // Feed: coach announcement pinned, athlete post, coach reaction + comment.
    await tab(page, "Feed");
    await page.getByLabel("Post to the feed").fill("Browser announcement SECRET_ROOM_UI");
    await page.getByLabel(/Pinned announcement/).check();
    await page.getByRole("button", { name: "Post" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "SECRET_ROOM_UI" }).waitFor();

    await tab(athletePage, "Feed");
    await athletePage.getByLabel("Post to the feed").fill("Browser athlete post");
    await athletePage.getByRole("button", { name: "Post" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await athletePage.locator(".coach-card", { hasText: "Browser athlete post" }).waitFor();
    const athletePost = athletePage.locator(".coach-card", { hasText: "Browser athlete post" });
    await athletePost.getByRole("button", { name: /Comments/ }).click();
    await athletePost.getByRole("button", { name: "Add comment" }).waitFor();
    await athletePost.locator("input").fill("Browser comment");
    await athletePost.getByRole("button", { name: "Add comment" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await shot(athletePage, "room-feed-en.png");

    await page.reload();
    await page.locator(".room-cabinet").waitFor();
    await tab(page, "Feed");
    const coachPostCard = page.locator(".coach-card", { hasText: "Browser athlete post" });
    await coachPostCard.waitFor();
    await coachPostCard.getByRole("button", { name: /Reaction/ }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "room-feed-reaction-en.png");

    // Materials: coach publishes a guide, athlete reads it.
    await tab(page, "Materials");
    await page.getByLabel("Title", { exact: true }).fill("Browser Squat Guide");
    await page.getByLabel("Text").fill("Knees out, chest up");
    await page.getByLabel("Category").fill("technique");
    await page.getByRole("button", { name: "Add material" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "Browser Squat Guide" }).waitFor();
    await shot(page, "room-materials-en.png");
    await tab(athletePage, "Materials");
    await athletePage.locator(".coach-card", { hasText: "Browser Squat Guide" }).waitFor();

    // Video room: coach previews then publishes a YouTube Unlisted video;
    // athlete sees the thumbnail and loads the nocookie player on click.
    await tab(page, "Video room");
    const videoForm = page.locator(".coach-form");
    await videoForm.getByLabel(/YouTube link/).fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await videoForm.getByLabel("Title", { exact: true }).fill("Browser Squat Video");
    await videoForm.getByLabel("Category").fill("technique");
    await videoForm.locator(".coach-actions").getByRole("button", { name: "Preview" }).click();
    const previewFrame = page.locator("iframe.room-video-frame").first();
    await previewFrame.waitFor({ state: "attached" });
    assert.match(await previewFrame.getAttribute("src"), /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
    await videoForm.getByRole("button", { name: "Add video" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".coach-card", { hasText: "Browser Squat Video" }).waitFor();
    await shot(page, "room-videos-en.png");
    await tab(athletePage, "Video room");
    const athleteVideo = athletePage.locator(".coach-card", { hasText: "Browser Squat Video" });
    await athleteVideo.waitFor();
    await athleteVideo.getByRole("button", { name: "Watch" }).click();
    const athleteFrame = athleteVideo.locator("iframe.room-video-frame");
    await athleteFrame.waitFor({ state: "attached" });
    assert.match(await athleteFrame.getAttribute("src"), /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
    await shot(athletePage, "room-videos-athlete-en.png");

    // Room session through the calendar form; athlete sees it.
    await tab(page, "Calendar");
    const start = new Date(Date.now() + 3600e3); start.setMinutes(0, 0, 0);
    await page.getByLabel("Title", { exact: true }).fill("Browser Room Session");
    await page.getByLabel("Starts").fill(localDateTime(start));
    await page.locator(".coach-form").getByRole("button", { name: "Schedule a room session" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator("li", { hasText: "Browser Room Session" }).first().waitFor();
    await shot(page, "room-calendar-en.png");
    await tab(athletePage, "Calendar");
    await athletePage.locator("li", { hasText: "Browser Room Session" }).first().waitFor();

    // Program via API, assign to room via UI, athlete completes it.
    const today = new Date().toISOString().slice(0, 10);
    const program = (await api("coach/programs", 201, {
      cookie: coach.cookie,
      data: { title: "Browser Room Program", kind: "days30", durationDays: 30, goal: "Base", items: [workoutItem()] },
    })).value;
    assert.ok(program.programId);
    await page.reload();
    await page.locator(".room-cabinet").waitFor();
    await tab(page, "Programs");
    await page.locator(".coach-form select").first().selectOption({ label: "Browser Room Program" });
    await page.getByRole("button", { name: "Assign to room" }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "room-programs-en.png");

    await athletePage.reload();
    await athletePage.locator(".room-cabinet").waitFor();
    await tab(athletePage, "Trainings");
    await athletePage.locator("li", { hasText: "Browser Room Program" }).first().waitFor();
    const trainingRow = athletePage.locator("li", { hasText: "Browser Room Program" }).first();
    await trainingRow.getByRole("button", { name: "Received" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await trainingRow.getByRole("button", { name: "Start" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await trainingRow.getByLabel("Actual minutes").fill("55");
    await trainingRow.getByRole("button", { name: "Complete" }).click();
    await athletePage.locator(".coach-flash").waitFor();
    await shot(athletePage, "room-trainings-completed-en.png");

    // Achievements reflect the factual completion.
    await tab(athletePage, "Achievements");
    await athletePage.locator(".coach-stat", { hasText: "Completed assignments" }).first().waitFor();
    await shot(athletePage, "room-achievements-en.png");

    // Competitions tab renders ARENA/ECO integration surface.
    await tab(page, "Competitions / marathons");
    await page.getByText(/IRON ARENA/).first().waitFor();
    await shot(page, "room-competitions-en.png");

    // Communication uses existing IRON SOCIAL.
    await api("account/profile", 200, { cookie: web.cookie, method: "PUT", data: { name: "Recovery Athlete", searchable: true } });
    await tab(page, "Communication");
    await page.getByLabel(/Message a user/).fill("Recovery");
    await page.getByRole("button", { name: "Search" }).click();
    const personRow = page.locator("li", { hasText: "Recovery Athlete" }).first();
    await personRow.waitFor();
    await personRow.getByRole("button", { name: "Message" }).click();
    await page.locator(".coach-detail").waitFor();
    await page.locator(".coach-detail").getByLabel("Message", { exact: true }).fill("Browser room hello");
    await page.locator(".coach-detail").getByRole("button", { name: "Send" }).click();
    await page.locator(".coach-flash").waitFor();
    await shot(page, "room-comms-en.png");

    // Manage: revoke the used invite + audit shows room creation.
    await tab(page, "Manage");
    const inviteRow = page.locator("li", { hasText: "Browser invite" }).first();
    await inviteRow.waitFor();
    await inviteRow.getByRole("button", { name: "Revoke" }).click();
    await page.locator(".coach-flash").waitFor();
    await page.locator(".room-cabinet", { hasText: "room_created" }).waitFor();
    await shot(page, "room-manage-audit-en.png");

    // Second coach isolation: no rooms, API detail 404.
    assert.equal((await api("room-center/rooms", 200, { cookie: coach2.cookie })).value.rooms.length, 0);

    // Re-login persistence.
    const relogin = await api("login", 200, { data: coachInput });
    assert.ok((await api("room-center/rooms", 200, { cookie: relogin.cookie })).value.rooms.length >= 1);

    // Mobile viewport.
    const mobile = await openRoom(browser, appOrigin, coach.cookie, { width: 390 });
    await mobile.locator(".coach-tabs").getByRole("button", { name: "Overview" }).waitFor();
    await shot(mobile, "room-overview-mobile-en.png");

    // Ukrainian + light, Russian, Traditional Chinese.
    const uk = await openRoom(browser, appOrigin, coach.cookie, { locale: "uk", theme: "light", width: 390 });
    assert.equal(await uk.locator("html").getAttribute("data-theme"), "light");
    await uk.getByRole("button", { name: /Мої кімнати/ }).waitFor();
    await uk.getByRole("button", { name: /Керування/ }).waitFor();
    await shot(uk, "room-overview-mobile-uk-light.png");
    const ru = await openRoom(browser, appOrigin, coach.cookie, { locale: "ru", theme: "light" });
    await ru.getByRole("button", { name: /Мои комнаты/ }).waitFor();
    const zh = await openRoom(browser, appOrigin, coach.cookie, { locale: "zh-Hant", theme: "dark" });
    await zh.getByRole("button", { name: /我的房間/ }).waitFor();

    console.log("IRON ROOM browser flow passed: create room, invite+QR, join via link presentation, members, feed announce/post/comment/reaction, materials, video room preview+publish+nocookie watch, calendar session, program assign + athlete completion, achievements, competitions, SOCIAL comms, revoke+audit, isolation, persistence, mobile, uk/ru/zh-Hant + light/dark.");
  } finally {
    await browser.close();
  }
}
