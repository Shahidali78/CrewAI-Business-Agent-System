import { NextRequest, NextResponse } from "next/server";
import {
  authConfigurationIssue,
  isAuthRequired,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const authRequired = isAuthRequired();
  const configurationIssue = authConfigurationIssue();
  return NextResponse.json(
    {
      auth_required: authRequired,
      configured: configurationIssue === null,
      authenticated:
        configurationIssue === null &&
        (!authRequired ||
          verifySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value)),
    },
    {
      status: configurationIssue ? 503 : 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
