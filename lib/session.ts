import { SignJWT } from "jose/jwt/sign";
import { jwtVerify } from "jose/jwt/verify";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "job-analyzer-session";

const SESSION_ISSUER = "job-market-analyzer";
const SESSION_AUDIENCE = "job-market-analyzer";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

function getSessionSecret() {
  const value = process.env.SESSION_SECRET?.trim();
  return value && value.length >= 32 ? new TextEncoder().encode(value) : null;
}

export function getAppPassword() {
  const value = process.env.APP_PASSWORD;
  return value && value.length >= 16 ? value : null;
}

export function isAuthConfigured() {
  return Boolean(getAppPassword() && getSessionSecret());
}

export async function createSessionToken() {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }

  return new SignJWT({ scope: "personal-tool" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifySessionToken(token?: string) {
  const secret = getSessionSecret();
  if (!secret || !token) return false;

  try {
    await jwtVerify(token, secret, {
      algorithms: ["HS256"],
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE
    });
    return true;
  } catch {
    return false;
  }
}

export async function requestHasValidSession(request: NextRequest) {
  return verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS
  };
}

export function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Unauthorized." },
    { status: 401, headers: { "Cache-Control": "private, no-store" } }
  );
}
