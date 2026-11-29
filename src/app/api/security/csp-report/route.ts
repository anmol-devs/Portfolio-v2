import { rateLimitSubject, consumeRateLimit } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp } from "@/server/security/request";

export async function POST(request: Request) {
  const ip = getClientIp(request.headers);
  const limit = await consumeRateLimit(rateLimitSubject(`csp:${ip}`), RATE_LIMIT_POLICIES.cspReport);
  if (!limit.success) return new Response(null, { status: 429 });

  try {
    const body = await request.json() as {
      "csp-report"?: {
        "document-uri"?: string;
        "blocked-uri"?: string;
        "violated-directive"?: string;
        "effective-directive"?: string;
      };
    };
    const report = body["csp-report"];
    if (report) {
      console.warn("CSP violation", {
        documentPath: report["document-uri"] ? new URL(report["document-uri"]).pathname : undefined,
        blockedUri: report["blocked-uri"]?.slice(0, 300),
        directive: (report["effective-directive"] ?? report["violated-directive"])?.slice(0, 120),
      });
    }
  } catch {
    return new Response(null, { status: 400 });
  }

  return new Response(null, { status: 204 });
}
