import { z } from "zod";
import {
  ANALYTICS_DEVICES,
  classifyReferrer,
  isBotUserAgent,
  normalizeAnalyticsPath,
} from "@/lib/analytics";
import { getIndiaDateString, getIndiaTimeSlotIndex } from "@/lib/ist-date";
import { getTrustedOrigins } from "@/server/auth/origins";
import { connectDB } from "@/server/db/connection";
import { AnalyticsDaily, Project } from "@/server/db/models";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp, readLimitedJson } from "@/server/security/request";

const pageViewSchema = z.object({
  path: z.string().trim().max(160),
  device: z.enum(ANALYTICS_DEVICES).optional(),
  referrer: z.string().max(500).optional().default(""),
});

const NO_STORE = { "Cache-Control": "no-store" };

function quietResponse(status = 204) {
  return new Response(null, { status, headers: NO_STORE });
}

function deviceFromUserAgent(userAgent: string | null) {
  return /mobile|android|iphone|ipad/i.test(userAgent ?? "") ? "mobile" : "desktop";
}

export async function POST(request: Request) {
  if (request.headers.get("sec-gpc") === "1" || request.headers.get("dnt") === "1") return quietResponse();
  if (isBotUserAgent(request.headers.get("user-agent"))) return quietResponse();
  if (request.headers.get("sec-fetch-site") === "cross-site") return quietResponse(403);
  const origin = request.headers.get("origin");
  if (origin) {
    const allowed = getTrustedOrigins().some((expected) => {
      try {
        return new URL(expected).origin === origin;
      } catch {
        return false;
      }
    });
    if (!allowed) return quietResponse(403);
  }

  const body = await readLimitedJson(request, 1024);
  if (!body.ok) return quietResponse(body.reason === "too_large" ? 413 : 400);
  const parsed = pageViewSchema.safeParse(body.data);
  if (!parsed.success) return quietResponse(400);
  const path = normalizeAnalyticsPath(parsed.data.path);
  if (!path) return quietResponse(204);

  const ip = getClientIp(request.headers);
  const decision = await consumeRateLimit(
    rateLimitSubject(`analytics-pageview:${ip}`),
    RATE_LIMIT_POLICIES.analyticsPageview,
  );
  if (!decision.success) {
    const retryAfter = Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1000));
    return new Response(null, { status: 429, headers: { ...NO_STORE, "Retry-After": String(retryAfter) } });
  }
  if (path.startsWith("/projects/")) {
    await connectDB();
    const exists = await Project.exists({ slug: path.slice("/projects/".length), status: "published" });
    if (!exists) return quietResponse(204);
  }

  const now = new Date();
  const date = getIndiaDateString(now);
  const slot = getIndiaTimeSlotIndex(now);
  const device = parsed.data.device ?? deviceFromUserAgent(request.headers.get("user-agent"));
  const source = classifyReferrer(parsed.data.referrer, new URL(request.url).hostname);
  const update = {
    $inc: {
      views: 1,
      [`devices.${device}`]: 1,
      [`sources.${source}`]: 1,
      [`timeSlots.${slot}`]: 1,
    },
  };

  await connectDB();
  try {
    await AnalyticsDaily.updateOne({ date, path }, update, { upsert: true });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      await AnalyticsDaily.updateOne({ date, path }, update);
    } else {
      return quietResponse(500);
    }
  }
  return quietResponse();
}
