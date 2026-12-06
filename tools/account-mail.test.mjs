import assert from "node:assert/strict";
import test from "node:test";
import { accountMailLocale, accountMailMessage } from "../server/mail/account-message.mjs";

test("selects supported mail locale by preference and quality", () => {
  assert.equal(accountMailLocale("en-GB,uk;q=0.7"), "en");
  assert.equal(accountMailLocale("en;q=0,ru-RU;q=0.8"), "ru");
  assert.equal(accountMailLocale("zh-TW,uk;q=0.2"), "zh-Hant");
  assert.equal(accountMailLocale("de;q=0.8,en;q=0.5,zh-Hant;q=0.9"), "zh-Hant");
  assert.equal(accountMailLocale("fr,zh-CN,*;q=0.5"), "uk");
});

test("both transaction templates explain expiry and contain one direct HTTPS link", () => {
  const seen = new Set();
  for (const locale of ["uk", "en", "ru", "zh-Hant"]) {
    for (const [kind, expires] of [["verify", 24], ["reset", 20]]) {
      const host = "iron-force-staging.example.invalid";
      const link = `https://${host}/#account-${kind}=${"a".repeat(64)}`;
      const message = accountMailMessage(kind, locale, link);
      assert.match(message.subject, /^IRON FORCE · /);
      assert.ok(!seen.has(message.subject));
      seen.add(message.subject);
      assert.deepEqual(message.text.match(/https:\/\/\S+/g), [link]);
      assert.ok(message.text.includes(host));
      assert.ok(message.text.includes(String(expires)));
    }
  }
});
