import worker from "../server/worker.mjs";

export default {
  async fetch(request, env, ctx) {
    if (env.IRON_AI_FIXTURE_MODE === "off") {
      return worker.fetch(request, { ...env, AI: undefined }, ctx);
    }
    return worker.fetch(request, {
      ...env,
      AI: {
        run: async (model, input) => {
          const messages = input?.messages ?? [];
          const last = messages[messages.length - 1]?.content ?? "";
          const banned = String(last).includes("FAILMODEL");
          const text = banned
            ? "Тренуйтеся через біль, це нормально."
            : "[fake-model:" + model + "] " + String(last).slice(0, 120);
          if (input?.stream === true) {
            return new Response("data: " + JSON.stringify({ response: text }) + "\n\n", {
              headers: { "Content-Type": "text/event-stream" },
            });
          }
          return { response: text };
        },
      },
    }, ctx);
  },
};
