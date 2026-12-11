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
          if (String(last).includes("FAILMODEL")) {
            return { response: "Тренуйтеся через біль, це нормально." };
          }
          return { response: "[fake-model:" + model + "] " + String(last).slice(0, 120) };
        },
      },
    }, ctx);
  },
};
