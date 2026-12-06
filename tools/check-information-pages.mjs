import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
assert(["127.0.0.1", "localhost"].includes(base.hostname), "Use a local recovery server");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-dev-shm-usage"],
});
const headings = {
  uk: "Використання сервісів Google",
  en: "Use of Google services",
  ru: "Использование сервисов Google",
  "zh-Hant": "使用 Google 服務",
};
try {
  for (const [locale, heading] of Object.entries(headings)) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
    try {
      await context.addInitScript((language) => localStorage.setItem("iron-locale", language), locale);
      const page = await context.newPage();
      await page.goto(base.href, { waitUntil: "domcontentloaded" });
      await page.locator('.site-footer a[href="/privacy"]').click();
      await page.waitForURL(new URL("/privacy", base).href);
      await page.getByRole("heading", { name: heading }).waitFor();
      assert.equal(await page.locator('main a[href="https://developers.google.com/terms/api-services-user-data-policy"]').count(), 1);
      for (const path of ["/terms", "/help", "/community-rules"]) {
        await page.goto(new URL(path, base).href, { waitUntil: "domcontentloaded" });
        await page.locator("main article h1").waitFor();
        assert.equal(await page.locator("main article p.help-text").count(), 2);
      }
    } finally {
      await context.close();
    }
  }
  console.log("Information pages and Google data disclosure passed in four languages.");
} finally {
  await browser.close();
}
