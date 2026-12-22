import { rateLimitSubject, consumeRateLimit } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp, readLimitedJson } from "@/server/security/request";

function logText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return undefined;
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, maxLength);
}

function documentPath(value: unknown) {
  if (typeof value !== "string") return undefined;
  try {
    return new URL(value).pathname.slice(0, 200);
  } catch {
    return undefined;
  }
}

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = await consumeRateLimit(rateLimitSubject(`csp:${ip}`), RATE_LIMIT_POLICIES.cspReport);
  if (!limit.success) return new Response(null, { status: 429 });

  const body = await readLimitedJson(request, 16 * 1024);
  if (!body.ok) return new Response(null, { status: body.reason === "too_large" ? 413 : 400 });
  const parsed = body.data;
  const report = parsed && typeof parsed === "object"
    ? (parsed as Record<string, unknown>)["csp-report"]
    : undefined;
  if (report && typeof report === "object") {
    const record = report as Record<string, unknown>;
    console.warn("CSP violation", {
      documentPath: documentPath(record["document-uri"]),
      blockedUri: logText(record["blocked-uri"], 300),
      directive: logText(record["effective-directive"] ?? record["violated-directive"], 120),
    });
  }

  return new Response(null, { status: 204 });
}
