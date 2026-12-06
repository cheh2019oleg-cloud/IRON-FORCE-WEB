import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export async function verifyGoogleIdentity(
  token: string,
  audience: string,
  expectedNonce: string,
  keys: JWTVerifyGetKey = googleKeys,
  authorizedParties: readonly string[] = [audience],
) {
  if (!audience || expectedNonce.length < 32 || token.length > 8192) {
    throw new Error("Invalid Google identity input");
  }
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience,
    requiredClaims: ["sub", "exp", "iat", "nonce"],
    maxTokenAge: "10m",
    clockTolerance: 10,
  });
  if (payload.nonce !== expectedNonce || !payload.sub ||
      (payload.azp !== undefined &&
        (typeof payload.azp !== "string" || !authorizedParties.includes(payload.azp)))) {
    throw new Error("Google identity binding failed");
  }

  const email = typeof payload.email === "string" ? payload.email.toLowerCase() : null;
  const hostedDomain = typeof payload.hd === "string" && payload.hd.length > 0;
  const authoritativeEmail = payload.email_verified === true &&
    !!email && (email.endsWith("@gmail.com") || hostedDomain);

  return { subject: payload.sub, email, authoritativeEmail };
}
