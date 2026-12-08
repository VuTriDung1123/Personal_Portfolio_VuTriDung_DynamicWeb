import crypto from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const MIN_SECRET_LENGTH = 32;

type SessionPayload = {
  sub: string;
  iat: number;
  exp: number;
  nonce: string;
};

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    return null;
  }
  return secret;
}

function sha256Equal(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyScryptHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, saltHex, keyHex] = parts;
  if (!saltHex || !keyHex) return false;

  try {
    const salt = Buffer.from(saltHex, "hex");
    const expectedKey = Buffer.from(keyHex, "hex");
    if (salt.length < 16 || expectedKey.length !== 64) return false;

    const derivedKey = crypto.scryptSync(password, salt, 64, {
      N: 16384,
      r: 8,
      p: 1,
    });
    return crypto.timingSafeEqual(derivedKey, expectedKey);
  } catch {
    return false;
  }
}

export function verifyAdminCredentials(
  username: string,
  password: string
): { ok: boolean; misconfigured?: boolean } {
  const expectedUser = process.env.ADMIN_USERNAME?.trim();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const plainPassword = process.env.ADMIN_PASSWORD;
  const secret = getSessionSecret();

  if (!expectedUser || !secret || (!passwordHash && !plainPassword)) {
    return { ok: false, misconfigured: true };
  }

  const userOk = sha256Equal(username.trim(), expectedUser);
  const passOk = passwordHash
    ? verifyScryptHash(password, passwordHash)
    : sha256Equal(password, plainPassword ?? "");

  return { ok: userOk && passOk };
}

function signSessionToken(username: string, secret: string): string {
  const now = Date.now();
  const payload: SessionPayload = {
    sub: username,
    iat: now,
    exp: now + SESSION_TTL_SECONDS * 1000,
    nonce: crypto.randomBytes(16).toString("hex"),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signatureB64 = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${signatureB64}`;
}

function verifySessionToken(token: string, secret: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest();

  let actualSig: Buffer;
  try {
    actualSig = Buffer.from(sigB64, "base64url");
  } catch {
    return false;
  }

  if (actualSig.length !== expectedSig.length) return false;
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) return false;

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as Partial<SessionPayload>;

    if (
      typeof payload.sub !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return false;
    }

    const expectedUser = process.env.ADMIN_USERNAME?.trim();
    if (!expectedUser) return false;
    return sha256Equal(payload.sub, expectedUser);
  } catch {
    return false;
  }
}

export async function createAdminSession(username: string): Promise<boolean> {
  const secret = getSessionSecret();
  if (!secret) return false;

  const token = signSessionToken(username.trim(), secret);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return true;
}

export async function clearAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const secret = getSessionSecret();
  if (!secret) return false;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;

  return verifySessionToken(token, secret);
}

export async function requireAdmin(): Promise<void> {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    throw new Error("UNAUTHORIZED");
  }
}

/**
 * Authorizes admin REST API calls via either:
 * 1. An authenticated HttpOnly admin session cookie, OR
 * 2. A strong `Authorization: Bearer <API_ADMIN_TOKEN>` header (>= 32 chars)
 *    for external/mobile admin clients (parity with sakura-portfolio).
 */
export async function isAuthorizedAdminApiRequest(
  req: Request
): Promise<boolean> {
  if (await isAdminAuthenticated()) return true;

  const expectedToken = process.env.API_ADMIN_TOKEN?.trim();
  if (!expectedToken || expectedToken.length < MIN_SECRET_LENGTH) {
    return false;
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const providedToken = authHeader.slice(7).trim();
  if (!providedToken) return false;

  return sha256Equal(providedToken, expectedToken);
}
