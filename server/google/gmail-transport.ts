interface GmailEnvironment {
  GMAIL_CLIENT_ID: string;
  GMAIL_CLIENT_SECRET: string;
  GMAIL_REFRESH_TOKEN: string;
  GMAIL_SENDER: string;
  GMAIL_REPLY_TO?: string;
}

interface Token {
  value: string;
  expiresAt: number;
}

const address = /^[^\s@<>,";:\r\n]+@[^\s@<>,";:\r\n]+\.[^\s@<>,";:\r\n]+$/;

function base64(value: string) {
  return btoa(Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join(""));
}

function mimeSubject(subject: string) {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let chunk = "";
  for (const character of subject) {
    if (encoder.encode(chunk + character).length > 42) {
      chunks.push(chunk);
      chunk = "";
    }
    chunk += character;
  }
  chunks.push(chunk);
  return chunks.map((part) => `=?UTF-8?B?${base64(part)}?=`).join("\r\n ");
}

function mailText(message: unknown, from: string, replyTo?: string) {
  if (!message || typeof message !== "object") return null;
  const { to, subject, text } = message as Record<string, unknown>;
  if (!Array.isArray(to) || to.length !== 1 || typeof to[0] !== "string" || to[0].length > 254 || !address.test(to[0])) return null;
  if (typeof subject !== "string" || !subject || subject.length > 120 || /[\r\n]/.test(subject)) return null;
  if (typeof text !== "string" || !text || text.length > 4000) return null;
  const raw = [
    `From: IRON FORCE <${from}>`,
    `To: ${to[0]}`,
    ...(replyTo ? [`Reply-To: ${replyTo}`] : []),
    `Subject: ${mimeSubject(subject)}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64(text).match(/.{1,76}/g)?.join("\r\n"),
  ].join("\r\n");
  return base64(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function createGmailTransport(env: GmailEnvironment, fetcher: typeof fetch = fetch) {
  let cached: Token | undefined;
  let refreshing: Promise<Token> | undefined;
  let retryAfter = 0;

  async function refresh(signal: AbortSignal): Promise<Token> {
    const response = await fetcher("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: env.GMAIL_CLIENT_ID,
        client_secret: env.GMAIL_CLIENT_SECRET,
        refresh_token: env.GMAIL_REFRESH_TOKEN,
        grant_type: "refresh_token",
      }),
      signal,
    });
    if (!response.ok) throw new Error("Gmail authorization unavailable");
    const payload = await response.json() as { access_token?: unknown; expires_in?: unknown; scope?: unknown };
    if (typeof payload.scope === "string" && !payload.scope.split(/\s+/).includes("https://www.googleapis.com/auth/gmail.send")) {
      throw new Error("Gmail send permission unavailable");
    }
    if (typeof payload.access_token !== "string" || !payload.access_token ||
        typeof payload.expires_in !== "number" || !Number.isFinite(payload.expires_in) || payload.expires_in <= 0) {
      throw new Error("Invalid Gmail authorization response");
    }
    return { value: payload.access_token, expiresAt: Date.now() + payload.expires_in * 1000 };
  }

  async function tokenFor(signal: AbortSignal): Promise<Token> {
    if (cached && cached.expiresAt > Date.now() + 30000) return cached;
    if (Date.now() < retryAfter) throw new Error("Gmail authorization temporarily unavailable");
    refreshing ??= refresh(signal).then((token) => {
      cached = token;
      return token;
    }).catch((error: unknown) => {
      retryAfter = Date.now() + 30000;
      throw error;
    }).finally(() => { refreshing = undefined; });
    return refreshing;
  }

  return {
    async fetch(request: Request): Promise<Response> {
      const path = new URL(request.url).pathname;
      const readiness = request.method === "GET" && path === "/ready";
      if (!readiness && !(request.method === "POST" && path === "/send")) return new Response(null, { status: 404 });
      if (!env.GMAIL_CLIENT_ID || !env.GMAIL_CLIENT_SECRET || !env.GMAIL_REFRESH_TOKEN || !address.test(env.GMAIL_SENDER || "") ||
          (env.GMAIL_REPLY_TO && !address.test(env.GMAIL_REPLY_TO))) {
        return new Response(null, { status: 503 });
      }
      if (readiness) {
        try {
          await tokenFor(AbortSignal.timeout(4000));
          return new Response(null, { status: 204 });
        } catch {
          return new Response(null, { status: 503 });
        }
      }
      let raw: string | null;
      try {
        raw = mailText(await request.json(), env.GMAIL_SENDER, env.GMAIL_REPLY_TO);
      } catch {
        return new Response(null, { status: 400 });
      }
      if (!raw) return new Response(null, { status: 400 });

      try {
        const signal = AbortSignal.timeout(6500);
        const token = await tokenFor(signal);
        const sent = await fetcher("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
          method: "POST",
          headers: { Authorization: "Bearer " + token.value, "Content-Type": "application/json" },
          body: JSON.stringify({ raw }),
          signal,
        });
        if (sent.status === 401 && cached === token) cached = undefined;
        return new Response(null, { status: sent.ok ? 204 : 502 });
      } catch {
        return new Response(null, { status: 502 });
      }
    },
  };
}

let previous: GmailEnvironment | undefined;
let transport: ReturnType<typeof createGmailTransport> | undefined;

export default {
  fetch(request: Request, env: GmailEnvironment) {
    if (previous !== env || !transport) {
      previous = env;
      transport = createGmailTransport(env);
    }
    return transport.fetch(request);
  },
};
