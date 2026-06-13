import { NextRequest, NextResponse } from "next/server";
import {
  authConfigurationIssue,
  isAuthRequired,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";

const ALLOWED_ROUTES: Record<string, ReadonlySet<string>> = {
  health: new Set(["GET"]),
  "health/live": new Set(["GET"]),
  "health/ready": new Set(["GET"]),
  "upload-document": new Set(["POST"]),
  chat: new Set(["POST"]),
  "qualify-lead": new Set(["POST"]),
  "generate-proposal": new Set(["POST"]),
};

const BACKEND_TIMEOUT_MS = 190_000;
const MAX_PROXY_BODY_BYTES = 12 * 1024 * 1024;

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function jsonError(detail: string, status: number): NextResponse {
  return NextResponse.json(
    { detail },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

async function proxyRequest(
  request: NextRequest,
  context: RouteContext,
): Promise<Response> {
  if (authConfigurationIssue()) {
    return jsonError("Authentication is not configured correctly.", 503);
  }
  if (
    isAuthRequired() &&
    !verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value)
  ) {
    return jsonError("Authentication is required.", 401);
  }

  const { path } = await context.params;
  const route = path.join("/");
  if (!ALLOWED_ROUTES[route]?.has(request.method)) {
    return jsonError("Backend route not found.", 404);
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > MAX_PROXY_BODY_BYTES) {
    return jsonError("Request exceeds the 12 MB proxy limit.", 413);
  }

  const backendBaseUrl = (
    process.env.BACKEND_API_BASE_URL || "http://127.0.0.1:8000"
  ).replace(/\/$/, "");
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const requestId = request.headers.get("x-request-id");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }
  if (requestId) {
    headers.set("X-Request-ID", requestId);
  }
  if (process.env.BACKEND_API_KEY) {
    headers.set("X-API-Key", process.env.BACKEND_API_KEY);
  }

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer();
    if (body.byteLength > MAX_PROXY_BODY_BYTES) {
      return jsonError("Request exceeds the 12 MB proxy limit.", 413);
    }
  }

  try {
    const backendResponse = await fetch(`${backendBaseUrl}/${route}`, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    const responseHeaders = new Headers({
      "Cache-Control": "no-store",
      "Content-Type":
        backendResponse.headers.get("content-type") || "application/json",
    });
    for (const name of ["x-request-id", "x-process-time", "retry-after"]) {
      const value = backendResponse.headers.get(name);
      if (value) {
        responseHeaders.set(name, value);
      }
    }
    return new Response(backendResponse.body, {
      status: backendResponse.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return jsonError(
      timedOut
        ? "The backend workflow timed out."
        : "The backend service is unavailable.",
      timedOut ? 504 : 502,
    );
  }
}

export function GET(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export function POST(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}
