import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
} from "@/lib/auth-constants";

type SessionPayload = {
  exp: number;
};

export { SESSION_COOKIE_NAME, SESSION_DURATION_SECONDS };

export function isAuthRequired(): boolean {
  return process.env.AUTH_REQUIRED === "true";
}

export function authConfigurationIssue(): string | null {
  if (!isAuthRequired()) {
    return null;
  }
  if (!process.env.APP_ACCESS_PASSWORD) {
    return "APP_ACCESS_PASSWORD is not configured.";
  }
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32) {
    return "SESSION_SECRET must contain at least 32 characters.";
  }
  return null;
}

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }
  return secret;
}

function sign(value: string): string {
  return createHmac("sha256", sessionSecret())
    .update(value)
    .digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export function passwordMatches(password: string): boolean {
  const expected = process.env.APP_ACCESS_PASSWORD;
  return expected !== undefined && expected.length > 0
    ? safeEqual(password, expected)
    : false;
}

export function createSessionToken(): string {
  const payload: SessionPayload = {
    exp: Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) {
    return false;
  }
  const [encoded, signature, ...extra] = token.split(".");
  if (!encoded || !signature || extra.length || !safeEqual(sign(encoded), signature)) {
    return false;
  }
  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SessionPayload;
    return Number.isFinite(payload.exp) && payload.exp > Date.now() / 1000;
  } catch {
    return false;
  }
}
