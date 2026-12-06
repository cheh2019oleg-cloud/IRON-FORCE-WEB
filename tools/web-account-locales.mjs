import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright-core";

const labels = [
  ["uk", "Підтвердити пошту", "Відновити пароль", "Зміни збережено. Можна увійти."],
  ["en", "Verify email", "Reset password", "Changes saved. You can sign in."],
  ["ru", "Подтвердить почту", "Восстановить пароль", "Изменения сохранены. Можно войти."],
  ["zh-Hant", "驗證電子郵件", "重設密碼", "變更已儲存，你可以登入。"],
];

async function checkSelection(page, expected) {
  await page.locator("html[lang='" + expected + "']").waitFor({ state: "attached" });
  assert.equal(await page.locator(".select-language select").inputValue(), expected);
}

export async function checkAccountLocales(origin, mailLink) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  const newPage = () => browser.newPage({ locale: "en-US", serviceWorkers: "block" });
  const localLink = (link) => new URL(link.pathname + link.search + link.hash, origin).href;

  try {
    for (const [locale, verifyTitle, resetTitle, success] of labels) {
      const email = "locale-" + locale.toLowerCase() + "@recovery.invalid";
      const page = await newPage();
      const emailPage = await newPage();
      try {
        await page.goto(origin.href);
        await checkSelection(page, "uk");
        await page.locator(".select-language select").selectOption(locale);
        await page.locator("header .header-join").click();
        const register = page.locator("dialog[open]");
        await register.locator("input[name=name]").fill("Release locale fixture");
        await register.locator("input[name=email]").fill(email);
        await register.locator("input[name=password]").fill(randomUUID());
        await register.locator("form button[type=submit], form button.primary").click();
        const sent = page.locator("dialog[open]");
        await sent.getByRole("status").waitFor();
        await checkSelection(page, locale);
        assert.equal(await sent.locator("h2").innerText(), verifyTitle);
        const verification = await mailLink(email, "verify");
        assert.equal(verification.searchParams.get("lang"), locale);

        // Email clients may open a fresh browser without an IRON FORCE preference.
        await emailPage.goto(localLink(verification));
        await checkSelection(emailPage, locale);
        const verify = emailPage.locator("dialog[open]");
        assert.equal(await verify.locator("h2").innerText(), verifyTitle);
        await verify.locator("form button.primary").click();
        assert.equal(await verify.getByRole("status").innerText({ timeout: 8000 }), success);
        await verify.locator(".functional-actions button.primary").click();

        const login = emailPage.locator("dialog[open]");
        await login.getByRole("button", { name: resetTitle, exact: true }).click();
        const resetRequest = emailPage.locator("dialog[open]");
        await resetRequest.locator("input[name=email]").fill(email);
        await resetRequest.locator("form button.primary").click();
        await resetRequest.getByRole("status").waitFor();
        const recovery = await mailLink(email, "reset");
        assert.equal(recovery.searchParams.get("lang"), locale);

        if (locale === "uk") {
          const preferred = await newPage();
          try {
            await preferred.goto(origin.href);
            await preferred.locator(".select-language select").selectOption("en");
            await preferred.goto(localLink(recovery));
            await checkSelection(preferred, "en");
            assert.equal(await preferred.locator("#email-dialog-title").innerText(), "Reset password");
          } finally {
            await preferred.close();
          }
        }

        await emailPage.goto(localLink(recovery));
        const reset = emailPage.locator("dialog[open]");
        assert.equal(await reset.locator("h2").innerText(), resetTitle);
        await reset.locator("input[name=password]").fill(randomUUID());
        await reset.locator("form button.primary").click();
        assert.equal(await reset.getByRole("status").innerText({ timeout: 8000 }), success);
        await checkSelection(emailPage, locale);
      } finally {
        await page.close();
        await emailPage.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log("Browser registration, email verification, and password reset preserved all four IRON FORCE locales.");
}
