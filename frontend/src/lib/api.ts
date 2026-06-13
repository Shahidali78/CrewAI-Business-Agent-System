import type {
  ChatRequest,
  ChatResponse,
  HealthResponse,
  LeadQualificationRequest,
  LeadQualificationResponse,
  ProposalRequest,
  ProposalResponse,
  UploadDocumentResponse,
} from "@/lib/types";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "/api/backend"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getErrorMessage(payload: unknown): string {
  if (
    payload &&
    typeof payload === "object" &&
    "detail" in payload
  ) {
    const detail = payload.detail;
    if (typeof detail === "string") {
      return detail;
    }
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String(item.msg);
          }
          return String(item);
        })
        .join(" ");
    }
  }
  return "The API request failed. Check that the backend is running.";
}

async function apiRequest<T>(
  path: string,
  init?: RequestInit,
  timeoutMs = 180_000,
): Promise<T> {
  let response: Response;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      ...init,
      signal: controller.signal,
      headers:
        init?.body instanceof FormData
          ? {
              "X-Request-ID": crypto.randomUUID(),
              ...init.headers,
            }
          : {
              "Content-Type": "application/json",
              "X-Request-ID": crypto.randomUUID(),
              ...init?.headers,
            },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.");
    }
    throw new ApiError(
      `Could not reach the backend at ${API_BASE_URL}. Start FastAPI and try again.`,
    );
  } finally {
    window.clearTimeout(timeout);
  }

  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    const payloadRequestId =
      payload &&
      typeof payload === "object" &&
      "request_id" in payload &&
      typeof payload.request_id === "string"
        ? payload.request_id
        : undefined;
    throw new ApiError(
      getErrorMessage(payload),
      response.status,
      response.headers.get("x-request-id") || payloadRequestId,
    );
  }
  return payload as T;
}

export function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>("/health", undefined, 10_000);
}

export function uploadDocument(file: File): Promise<UploadDocumentResponse> {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<UploadDocumentResponse>("/upload-document", {
    method: "POST",
    body,
  }, 120_000);
}

export function sendChat(request: ChatRequest): Promise<ChatResponse> {
  return apiRequest<ChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function qualifyLead(
  request: LeadQualificationRequest,
): Promise<LeadQualificationResponse> {
  return apiRequest<LeadQualificationResponse>("/qualify-lead", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function generateProposal(
  request: ProposalRequest,
): Promise<ProposalResponse> {
  return apiRequest<ProposalResponse>("/generate-proposal", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.requestId) {
    return `${error.message} Reference: ${error.requestId}`;
  }
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}
