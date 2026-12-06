import { verifyGoogleIdentity } from "./identity.js";

interface IdentityEnv {
  GOOGLE_WEB_CLIENT_ID: string;
  GOOGLE_ANDROID_CLIENT_ID?: string;
}

export default {
  async fetch(request: Request, env: IdentityEnv): Promise<Response> {
    if (request.method !== "POST" || new URL(request.url).pathname !== "/verify") {
      return new Response(null, { status: 404 });
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return new Response(null, { status: 400 });
    const { token, nonce, platform } = body as Record<string, unknown>;
    if (typeof token !== "string" || typeof nonce !== "string" || (platform !== "web" && platform !== "mobile")) {
      return new Response(null, { status: 400 });
    }
    const audience = env.GOOGLE_WEB_CLIENT_ID;
    const androidClient = env.GOOGLE_ANDROID_CLIENT_ID;
    if (!audience || (platform === "mobile" && !androidClient)) {
      return new Response(null, { status: 503 });
    }
    const presenters = platform === "mobile" && androidClient ? [audience, androidClient] : [audience];
    try {
      return Response.json(await verifyGoogleIdentity(token, audience, nonce, undefined, presenters));
    } catch {
      return new Response(null, { status: 401 });
    }
  },
};
