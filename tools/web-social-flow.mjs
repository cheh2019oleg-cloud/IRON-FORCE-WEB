import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";

// Browser acceptance for IRON SOCIAL (§15): real cross-account interaction
// through the /social UI in Chromium — post, react, comment, follow,
// message, notifications — plus locale/theme and screenshot capture.
async function openSocial(browser, origin, cookie, { width = 1440, locale = "en", theme = "dark" } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: "block", timezoneId: "UTC" });
  await page.context().addCookies([{ name: "iron_session", value: cookie.split("=")[1], url: origin.href }]);
  await page.addInitScript(({ locale, theme }) => {
    localStorage.setItem("iron-locale", locale);
    localStorage.setItem("iron-theme", theme);
  }, { locale, theme });
  await page.goto(new URL("/social", origin).href);
  await page.locator(".social-cabinet").waitFor();
  return page;
}

export async function checkWebSocial(api, db, mailToken, { web, otherWeb, other, appOrigin }) {
  // The web-modules scenario suspends/reinstates the second account, which
  // deletes its web sessions; log in again to get a fresh cookie.
  void mailToken;
  const relogin = other ? await api("login", 200, { data: other }) : null;
  const otherCookie = relogin?.cookie ?? otherWeb.cookie;
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const shotDir = process.env.SOCIAL_SCREENSHOTS;
  await api("account/profile", 200, { cookie: web.cookie, method: "PUT", data: { name: "Recovery Athlete", searchable: true } });
  if (shotDir) await mkdir(shotDir, { recursive: true });
  const shot = async (page, name) => { if (shotDir) await page.screenshot({ path: shotDir + "/" + name, fullPage: true }); };
  const marker = "Browser social post " + Date.now();

  try {
    // Athlete (web) publishes from the composer.
    const athletePage = await openSocial(browser, appOrigin, web.cookie);
    const composer = athletePage.locator(".social-composer");
    await composer.getByLabel("New post").fill(marker);
    await composer.getByRole("button", { name: "Publish" }).click();
    await athletePage.locator(".social-post", { hasText: marker }).waitFor();
    await shot(athletePage, "social-feed-desktop-en.png");

    // Athlete (other) follows, reacts, comments, saves.
    const otherPage = await openSocial(browser, appOrigin, otherCookie);
    const otherFeed = otherPage.locator(".social-post", { hasText: marker });
    await otherFeed.getByRole("button", { name: "Support" }).click();
    await otherFeed.getByRole("button", { name: /Comments/ }).click();
    await otherFeed.getByLabel("Add a comment").fill("Browser comment from second athlete");
    await otherFeed.locator("form.social-inline-form button[type=submit]").click();
    await otherFeed.getByText("Browser comment from second athlete").waitFor();
    await otherFeed.getByRole("button", { name: "Save post" }).click();

    // Follow via Athletes search, then message via the person card.
    await otherPage.getByRole("tab", { name: /Athletes/ }).click();
    await otherPage.getByLabel("Search by name").fill("Recovery Athlete");
    await otherPage.getByRole("button", { name: "Search", exact: true }).click();
    const card = otherPage.locator(".social-person", { hasText: "Recovery Athlete" }).first();
    await card.waitFor();
    await card.getByRole("button", { name: "Follow", exact: true }).click();
    await card.getByRole("button", { name: "Unfollow", exact: true }).waitFor();
    await card.getByRole("button", { name: "Message", exact: true }).click();
    await otherPage.locator(".social-thread").waitFor();
    await otherPage.getByLabel("Write a message…").fill("Browser direct message");
    await otherPage.locator(".social-thread form.social-inline-form button[type=submit]").click();
    await otherPage.locator(".social-message", { hasText: "Browser direct message" }).waitFor();

    // First athlete sees notifications (reaction/comment/follow) and replies.
    await athletePage.reload();
    await athletePage.locator(".social-cabinet").waitFor();
    await athletePage.getByRole("tab", { name: /Notifications/ }).click();
    await athletePage.locator(".social-notif-list").getByText(/reacted to your post|commented on your post|new follower/).first().waitFor();
    await athletePage.getByRole("tab", { name: /Messages/ }).click();
    const conv = athletePage.locator(".social-conv", { hasText: "Recovery Other" });
    await conv.waitFor();
    await conv.click();
    await athletePage.locator(".social-message", { hasText: "Browser direct message" }).waitFor();
    await athletePage.getByLabel("Write a message…").fill("Browser reply from first athlete");
    await athletePage.locator(".social-thread form.social-inline-form button[type=submit]").click();
    await athletePage.locator(".social-message", { hasText: "Browser reply from first athlete" }).waitFor();
    await shot(athletePage, "social-messages-desktop-en.png");

    // Saved tab shows the saved post for the second athlete.
    await otherPage.getByRole("tab", { name: /Saved/ }).click();
    await otherPage.locator(".social-post", { hasText: marker }).waitFor();

    // Mobile viewport.
    const mobilePage = await openSocial(browser, appOrigin, otherCookie, { width: 390 });
    await mobilePage.locator(".social-post", { hasText: marker }).waitFor();
    await shot(mobilePage, "social-feed-mobile-en.png");

    // Ukrainian + light theme, then Traditional Chinese.
    const ukPage = await openSocial(browser, appOrigin, web.cookie, { locale: "uk", theme: "light", width: 390 });
    assert.equal(await ukPage.locator("html").getAttribute("data-theme"), "light");
    await ukPage.getByRole("tab", { name: /Повідомлення/ }).waitFor();
    await ukPage.getByRole("tab", { name: /Стрічка/ }).waitFor();
    await shot(ukPage, "social-feed-mobile-uk-light.png");
    const zhPage = await openSocial(browser, appOrigin, web.cookie, { locale: "zh-Hant", theme: "dark" });
    await zhPage.getByRole("tab", { name: /訊息/ }).waitFor();
    await zhPage.getByRole("tab", { name: /動態/ }).waitFor();
    const ruPage = await openSocial(browser, appOrigin, web.cookie, { locale: "ru", theme: "light" });
    await ruPage.getByRole("tab", { name: /Лента/ }).waitFor();
    await ruPage.getByRole("tab", { name: /Сообщения/ }).waitFor();

    // Cross-check through the API: the other athlete received the reply.
    const conversations = (await api("social/conversations", 200, { cookie: otherCookie })).value.conversations;
    assert.ok(conversations.some((c) => c.unread >= 1), "reply must be unread for the second athlete");
    console.log("IRON SOCIAL browser flow passed: publish, react, comment, save, follow, cross-account messages, notifications, mobile, uk/ru/zh-Hant + light/dark themes.");
  } finally {
    await browser.close();
  }
}
