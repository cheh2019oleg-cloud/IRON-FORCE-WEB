interface GeminiEnv {
  GEMINI_API_KEY: string;
}

const model = "gemini-3.5-flash-lite";
const languages = { uk: "Ukrainian", en: "English", ru: "Russian", "zh-Hant": "Traditional Chinese" } as const;
const exercises = new Set(["bird-dog", "bridge", "dead-bug", "calf-raise", "march", "squat", "wall-pushup", "row", "rdl", "bandless-row"]);
const metrics = ["sessions", "minutes", "consistency"];
type Locale = keyof typeof languages;

function structuredTask(input: Record<string, unknown>) {
  const { mode, locale, choices } = input;
  if (typeof locale !== "string" || !Object.hasOwn(languages, locale)) return null;
  if (Object.keys(input).some((key) => !["mode", "locale", "choices"].includes(key))) return null;
  if (mode === "coach" && choices === undefined) {
    return {
      language: languages[locale as Locale],
      instruction: "Select one generic metric for a factual training report. Do not give advice or add fields.",
      properties: { focus: { type: "string", enum: metrics } },
    };
  }
  if (mode !== "independent" || !Array.isArray(choices) || choices.length !== 4 ||
      new Set(choices).size !== choices.length || !choices.every((choice) => typeof choice === "string" && exercises.has(choice))) return null;
  return {
    language: languages[locale as Locale],
    instruction: "Choose a first exercise from the public catalog choices. Select a generic volume label. Do not add exercises or advice.",
    properties: { first: { type: "string", enum: choices }, volume: { type: "string", enum: ["lighter", "standard"] } },
  };
}

export function createGeminiWorker(env: GeminiEnv, fetcher: typeof fetch = fetch) {
  return {
    async fetch(request: Request): Promise<Response> {
      if (request.method !== "POST" || new URL(request.url).pathname !== "/suggest") return new Response(null, { status: 404 });
      if (!env.GEMINI_API_KEY) return new Response(null, { status: 503 });
      const input = await request.json().catch(() => null);
      const task = input && typeof input === "object" && !Array.isArray(input) ? structuredTask(input) : null;
      if (!task) return new Response(null, { status: 400 });
      const expected = Object.entries(task.properties);
      try {
        const response = await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          signal: AbortSignal.timeout(4000),
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: task.instruction + " UI language: " + task.language + ". Keep enum values unchanged." }] }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: 128,
              thinkingConfig: { thinkingLevel: "MINIMAL" },
              responseMimeType: "application/json",
              responseJsonSchema: { type: "object", properties: task.properties, required: expected.map(([field]) => field), additionalProperties: false },
            },
          }),
        });
        if (!response.ok) return new Response(null, { status: response.status === 429 ? 429 : 502 });
        const payload = await response.json();
        const candidate = payload?.candidates?.[0];
        const parts = candidate?.content?.parts;
        if (candidate?.finishReason !== "STOP" || !Array.isArray(parts)) return new Response(null, { status: 502 });
        const text = parts.filter((part) => !part?.thought && typeof part?.text === "string").map((part) => part.text).join("");
        if (!text || text.length > 384) return new Response(null, { status: 502 });
        const value = JSON.parse(text);
        if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== expected.length ||
            !expected.every(([field, schema]) => schema && schema.enum.includes(value[field]))) return new Response(null, { status: 502 });
        return Response.json(value, { headers: { "Cache-Control": "no-store" } });
      } catch {
        return new Response(null, { status: 502 });
      }
    },
  };
}

export default {
  fetch(request: Request, env: GeminiEnv) {
    return createGeminiWorker(env).fetch(request);
  },
};
