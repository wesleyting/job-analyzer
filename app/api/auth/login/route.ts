import { NextRequest, NextResponse } from "next/server";
import { passwordsMatch } from "@/lib/password";
import {
  createSessionToken,
  getAppPassword,
  isAuthConfigured,
  SESSION_COOKIE_NAME,
  sessionCookieOptions
} from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const candidate = String(formData.get("password") || "");
  const nextPath = safePath(String(formData.get("next") || "/"), request.url);
  const expected = getAppPassword();

  if (!isAuthConfigured() || !expected) {
    return redirectToLogin(request, "config", nextPath);
  }

  if (!passwordsMatch(candidate, expected)) {
    return redirectToLogin(request, "invalid", nextPath);
  }

  const response = NextResponse.redirect(new URL(nextPath, request.url), 303);
  response.cookies.set(SESSION_COOKIE_NAME, await createSessionToken(), sessionCookieOptions());
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

function redirectToLogin(request: NextRequest, error: string, nextPath: string) {
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("error", error);
  loginUrl.searchParams.set("next", nextPath);
  return NextResponse.redirect(loginUrl, 303);
}

function safePath(value: string, requestUrl: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";

  try {
    const requestOrigin = new URL(requestUrl).origin;
    const destination = new URL(value, requestOrigin);
    if (destination.origin !== requestOrigin) return "/";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/";
  }
}
