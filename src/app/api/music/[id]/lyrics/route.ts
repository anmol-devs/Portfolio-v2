import { getMusicLyricsView } from "@/server/portfolio/queries";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp } from "@/server/security/request";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const decision = await consumeRateLimit(
    rateLimitSubject(`music-lyrics:${getClientIp(request.headers)}`),
    RATE_LIMIT_POLICIES.musicLyrics,
  );
  if (!decision.success) {
    const retryAfter = Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1000));
    return new Response(null, {
      status: 429,
      headers: { "Cache-Control": "no-store", "Retry-After": String(retryAfter) },
    });
  }

  const { id } = await params;
  const lines = await getMusicLyricsView(id);
  if (!lines) {
    return Response.json({ error: "Lyrics not found." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return Response.json(
    { lines },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
