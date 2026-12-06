import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = new URL(process.argv[2] || "http://127.0.0.1:3000/");
assert(["127.0.0.1", "localhost"].includes(base.hostname), "Use a local recovery server");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--disable-dev-shm-usage"],
});
const account = { id: "c82a114b-b125-4fd0-ac45-bd20800e4ddc", name: "Browser Fixture", email: "fixture@example.invalid", role: "athlete" };
const clientId = "fixture.apps.googleusercontent.com";
const nonce = "a".repeat(64);
const calls = [];

try {
  const page = await browser.newPage({ serviceWorkers: "block" });
  let signedIn = false;
  await page.route("https://accounts.google.com/gsi/client", (route) => route.fulfill({
    contentType: "application/javascript",
    body: `window.google = { accounts: { id: {
      initialize(options) { this.options = options; },
      renderButton(target, options) {
        const button = document.createElement("button");
        button.dataset.locale = options.locale;
        button.textContent = "GIS test button";
        button.onclick = () => this.options.callback({ credential: "fixture." + this.options.nonce });
        target.append(button);
      }
    } } };`,
  }));
  await page.route("**/api/v1/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace("/api/v1/", "");
    if (path === "auth/google/web/config") return route.fulfill({ json: { clientId } });
    if (path === "auth/google/web/challenge") {
      calls.push(["challenge", request.postDataJSON()]);
      return route.fulfill({ json: { nonce, expiresIn: 300 } });
    }
    if (path === "auth/google/web/login") {
      calls.push(["login", request.postDataJSON()]);
      signedIn = true;
      return route.fulfill({ json: { account } });
    }
    if (path === "auth/google/web/link") {
      calls.push(["link", request.postDataJSON()]);
      return route.fulfill({ json: { ok: true } });
    }
    const json = ({
      me: { account: signedIn ? account : null }, workouts: { workouts: [] },
      "account/profile": { account, emailVerified: true, searchable: false },
      "account/web-sessions": { count: 1 }, "auth/devices": { devices: [] },
    })[path] ?? {};
    return route.fulfill({ json });
  });
  await page.goto(new URL("/dashboard", base).href);
  await page.locator(".logged-out .primary").click();
  await page.getByRole("button", { name: "Продовжити з Google" }).click();
  await page.getByRole("button", { name: "GIS test button" }).click();
  await page.getByRole("heading", { name: account.name }).waitFor();
  const section = page.locator("#account-settings");
  if (await section.locator("summary").count()) await section.locator("summary").click();
  await section.getByLabel("Поточний пароль").fill("fixture-password");
  await section.getByRole("button", { name: "Прив’язати Google" }).click();
  await section.getByRole("button", { name: "GIS test button" }).click();
  await section.getByText("Google прив’язано до акаунта.").waitFor();
  await page.locator(".select-language select").selectOption("zh-Hant");
  await section.getByLabel("目前的密碼").fill("fixture-password");
  await section.getByRole("button", { name: "連結 Google" }).click();
  const localizedGoogle = section.getByRole("button", { name: "GIS test button" });
  await localizedGoogle.waitFor();
  assert.equal(await localizedGoogle.getAttribute("data-locale"), "zh-TW");
  assert.deepEqual(calls, [
    ["challenge", { purpose: "login" }], ["login", { nonce, credential: "fixture." + nonce }],
    ["challenge", { purpose: "link" }], ["link", { nonce, credential: "fixture." + nonce, password: "fixture-password" }],
    ["challenge", { purpose: "link" }],
  ]);
  console.log("WEB login and verified-account linking use the expected requests with a browser fixture.");
} finally {
  await browser.close();
}
