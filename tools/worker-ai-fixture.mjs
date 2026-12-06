import worker from "../server/worker.mjs";

export default {
  async fetch(request, env, ctx) {
    const operator = await env.DB.prepare("SELECT id FROM users WHERE email='athlete@recovery.invalid'").first();
    return worker.fetch(request, {
      ...env,
      IRON_ADMIN_USER_ID: operator?.id,
      AI: {
        run: async (_model, input) => {
          const response = await env.IRON_AI_FIXTURE.fetch("https://iron-test.internal/ai", {
            method: "POST", body: JSON.stringify(input),
          });
          return response.json();
        },
      },
    }, ctx);
  },
};
