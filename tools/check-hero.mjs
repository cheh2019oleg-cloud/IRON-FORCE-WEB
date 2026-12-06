import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";

const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
assert(["127.0.0.1", "localhost"].includes(base.hostname), "Use a local recovery server");
const original = execFileSync("git", ["show", "59fa27f:public/assets/index-pylL1wjB.js"]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-dev-shm-usage"],
});

async function capture(viewport, baseline, locale, theme) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block" });
  try {
    await context.addInitScript(({ locale, theme }) => {
      localStorage.setItem("iron-locale", locale);
      localStorage.setItem("iron-theme", theme);
    }, { locale, theme });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    if (baseline) {
      await page.route("**/assets/index-pylL1wjB.js", (route) => route.fulfill({
        contentType: "text/javascript", body: original,
      }));
    }
    await page.goto(base.href, { waitUntil: "domcontentloaded" });
    await page.locator(".hero h1").waitFor({ timeout: 8000 });
    const markup = await page.locator(".hero").evaluate((element) => element.outerHTML);
    const footer = await page.locator(".site-footer").evaluate((element) => element.outerHTML);
    assert.equal(await page.locator("html").getAttribute("lang"), locale);
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    const dialog = page.locator("dialog[open]");
    await page.locator(".hero-actions button").nth(0).click();
    const athlete = await dialog.innerText({ timeout: 5000 });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    await page.locator(".hero-actions button").nth(1).click();
    const coach = await dialog.innerText({ timeout: 5000 });
    assert.deepEqual(errors, []);
    return { markup, footer, athlete, coach };
  } finally {
    await context.close();
  }
}

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    for (const locale of ["uk", "en", "ru", "zh-Hant"]) {
      for (const theme of ["dark", "light"]) {
        assert.deepEqual(
          await capture(viewport, false, locale, theme),
          await capture(viewport, true, locale, theme),
          `${viewport.width} ${locale} ${theme}`,
        );
      }
    }
    console.log("Hero, dialogs, and footer match the baseline in four locales and both themes at", viewport.width);
  }
} finally {
  await browser.close();
}
