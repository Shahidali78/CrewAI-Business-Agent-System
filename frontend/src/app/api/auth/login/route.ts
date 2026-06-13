import { NextRequest, NextResponse } from "next/server";
import {
  authConfigurationIssue,
  createSessionToken,
  isAuthRequired,
  passwordMatches,
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
} from "@/lib/auth";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(request: NextRequest) {
  if (!isAuthRequired()) {
    return NextResponse.json({ authenticated: true, auth_required: false });
  }
  if (authConfigurationIssue()) {
    return NextResponse.json(
      { detail: "Authentication is not configured correctly." },
      { status: 503 },
    );
  }

  const key = clientKey(request);
  const now = Date.now();
  const existing = loginAttempts.get(key);
  const attempt =
    existing && existing.resetAt > now
      ? existing
      : { count: 0, resetAt: now + LOGIN_WINDOW_MS };
  if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
    return NextResponse.json(
      { detail: "Too many sign-in attempts. Try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((attempt.resetAt - now) / 1000)),
        },
      },
    );
  }

  const payload = (await request.json().catch(() => null)) as {
    password?: unknown;
  } | null;
  const password =
    typeof payload?.password === "string" ? payload.password.slice(0, 512) : "";

  if (!passwordMatches(password)) {
    attempt.count += 1;
    loginAttempts.set(key, attempt);
    return NextResponse.json(
      { detail: "Invalid access password." },
      { status: 401 },
    );
  }

  loginAttempts.delete(key);
  const response = NextResponse.json({
    authenticated: true,
    auth_required: true,
  });
  response.cookies.set(SESSION_COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}
