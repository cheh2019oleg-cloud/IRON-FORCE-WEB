import assert from "node:assert/strict";
import test from "node:test";
import { createGeminiWorker } from "../server/ai/gemini-worker.ts";

const env = { GEMINI_API_KEY: "test-key" };
const choices = ["squat", "wall-pushup", "bandless-row", "bridge"];
const request = (data) => new Request("https://iron-gemini.internal/suggest", {
  method: "POST", body: JSON.stringify(data),
});
const result = (data, finishReason = "STOP") => Response.json({
  candidates: [{ finishReason, content: { parts: [{ text: JSON.stringify(data) }] } }],
});

test("Gemini rejects input with personal or arbitrary fields before calling Google", async () => {
  const worker = createGeminiWorker(env, () => assert.fail("Provider call not allowed"));
  for (const data of [
    { mode: "coach", locale: "en", notes: "private" },
    { mode: "coach", locale: "de" },
    { mode: "independent", locale: "uk", choices: ["squat", "squat", "bridge", "march"] },
    { mode: "independent", locale: "uk", choices: ["squat", "unknown", "bridge", "march"] },
  ]) assert.equal((await worker.fetch(request(data))).status, 400);
});

test("Gemini rejects output outside the allowlist, added fields, truncation and quota failures", async () => {
  const data = { mode: "independent", locale: "zh-Hant", choices };
  for (const response of [
    result({ first: "unknown", volume: "lighter" }),
    result({ first: "squat", volume: "lighter", note: "unrequested" }),
    result({ first: "squat", volume: "lighter" }, "MAX_TOKENS"),
  ]) {
    const worker = createGeminiWorker(env, async () => response);
    assert.equal((await worker.fetch(request(data))).status, 502);
  }
  const limited = createGeminiWorker(env, async () => new Response(null, { status: 429 }));
  assert.equal((await limited.fetch(request(data))).status, 429);
});

test("Gemini requests structured output for all four locales", async () => {
  for (const locale of ["uk", "en", "ru", "zh-Hant"]) {
    const worker = createGeminiWorker(env, async (_url, init) => {
      const options = JSON.parse(init.body).generationConfig;
      assert.equal(options.responseMimeType, "application/json");
      assert.deepEqual(options.responseJsonSchema.required, ["focus"]);
      assert.equal(options.responseJsonSchema.additionalProperties, false);
      return result({ focus: "minutes" });
    });
    const response = await worker.fetch(request({ mode: "coach", locale }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { focus: "minutes" });
  }
});
