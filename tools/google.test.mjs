import assert from "node:assert/strict";
import test from "node:test";
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";
import { createGmailTransport } from "../server/google/gmail-transport.ts";
import { verifyGoogleIdentity } from "../server/google/identity.ts";

const env = {
  GMAIL_CLIENT_ID: "fixture-client",
  GMAIL_CLIENT_SECRET: "fixture-secret",
  GMAIL_REFRESH_TOKEN: "fixture-refresh",
  GMAIL_SENDER: "sender@example.invalid",
  GMAIL_REPLY_TO: "support@example.invalid",
};
function mail(overrides = {}) {
  return new Request("https://iron-mail.internal/send", {
    method: "POST",
    body: JSON.stringify({
      from: "ignored@example.invalid",
      to: ["recipient@example.invalid"],
      subject: "Перевірка",
      text: "Одноразове посилання",
      ...overrides,
    }),
  });
}

test("Gmail transport fixes the sender, encodes MIME and shares token refresh", async () => {
  let refreshes = 0;
  let sends = 0;
  const transport = createGmailTransport(env, async (url, options) => {
    if (url === "https://oauth2.googleapis.com/token") {
      refreshes++;
      assert.equal(options.body.get("grant_type"), "refresh_token");
      return Response.json({ access_token: "fixture-access", expires_in: 3600 });
    }
    sends++;
    assert.equal(url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.equal(options.headers.Authorization, "Bearer fixture-access");
    const { raw } = JSON.parse(options.body);
    const decoded = Buffer.from(raw, "base64url").toString();
    assert.match(decoded, /^From: IRON FORCE <sender@example\.invalid>\r\nTo: recipient@example\.invalid\r\nReply-To: support@example\.invalid\r\nSubject: =\?UTF-8\?B\?/);
    assert.match(decoded, /MIME-Version: 1.0/);
    const [, body] = decoded.split("\r\n\r\n");
    assert.equal(Buffer.from(body, "base64").toString(), "Одноразове посилання");
    return Response.json({ id: "fixture-message" });
  });
  const ready = await transport.fetch(new Request("https://iron-mail.internal/ready"));
  assert.equal(ready.status, 204);
  assert.equal(sends, 0);
  const results = await Promise.all([transport.fetch(mail()), transport.fetch(mail())]);
  assert.deepEqual(results.map((result) => result.status), [204, 204]);
  assert.equal(refreshes, 1);
  assert.equal(sends, 2);
  assert.equal((await transport.fetch(mail({ to: ["bad@example.invalid\r\nBcc: other@example.invalid"] }))).status, 400);
  assert.equal((await transport.fetch(mail({ subject: "bad\r\nheader" }))).status, 400);
  assert.equal(sends, 2);
});

test("Gmail transport fails closed when authorization is missing or rejected", async () => {
  const unavailable = createGmailTransport({ ...env, GMAIL_REFRESH_TOKEN: "" }, () => assert.fail("Unexpected provider request"));
  assert.equal((await unavailable.fetch(mail())).status, 503);
  let attempts = 0;
  const rejected = createGmailTransport(env, async () => {
    attempts++;
    return new Response(null, { status: 401 });
  });
  assert.equal((await rejected.fetch(mail())).status, 502);
  assert.equal((await rejected.fetch(new Request("https://iron-mail.internal/ready"))).status, 503);
  assert.equal(attempts, 1);
});

test("Google identity verifies signature, nonce, issuer and audience", async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const keys = createLocalJWKSet({ keys: [await exportJWK(publicKey)] });
  const nonce = "fixture-nonce-with-at-least-thirty-two-characters";
  const signed = await new SignJWT({ nonce, email: "person@gmail.com", email_verified: true })
    .setProtectedHeader({ alg: "RS256" }).setIssuer("https://accounts.google.com").setAudience("fixture-audience")
    .setSubject("fixture-subject").setIssuedAt().setExpirationTime("2m").sign(privateKey);
  assert.deepEqual(await verifyGoogleIdentity(signed, "fixture-audience", nonce, keys), {
    subject: "fixture-subject", email: "person@gmail.com", authoritativeEmail: true,
  });
  await assert.rejects(verifyGoogleIdentity(signed, "wrong-audience", nonce, keys));
  await assert.rejects(verifyGoogleIdentity(signed, "fixture-audience", nonce + "-other", keys));
  const other = await generateKeyPair("RS256");
  await assert.rejects(verifyGoogleIdentity(signed, "fixture-audience", nonce, createLocalJWKSet({ keys: [await exportJWK(other.publicKey)] })));
});
