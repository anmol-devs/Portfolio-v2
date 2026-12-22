import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getBlobToken, getServerEnv, isBlobConfigured } from "@/lib/env.server";
import { getAuth } from "@/server/auth/auth";
import { getTrustedOrigins } from "@/server/auth/origins";
import { isAllowedAudioStorageKey } from "@/server/media/audio";
import { AUDIO_MIME_TYPES, MAX_AUDIO_BYTES } from "@/server/media/audio-file";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { isSameOriginRequest, readLimitedJson } from "@/server/security/request";

function json(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request.headers, ...getTrustedOrigins())) return json({ error: "Request rejected." }, 403);
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session || !session.user.twoFactorEnabled) return json({ error: "Unauthorized." }, 401);
  if (!isBlobConfigured()) return json({ error: "Media storage is not configured yet." }, 503);

  const decision = await consumeRateLimit(rateLimitSubject(`admin-audio-upload:${session.session.id}`), RATE_LIMIT_POLICIES.adminUpload);
  if (!decision.success) return json({ error: "Upload limit reached. Try again later." }, 429);

  const parsed = await readLimitedJson(request, 16 * 1024);
  if (!parsed.ok) {
    return json({ error: parsed.reason === "too_large" ? "Upload request is too large." : "Invalid upload request." }, parsed.reason === "too_large" ? 413 : 400);
  }
  if (!parsed.data || typeof parsed.data !== "object" || typeof (parsed.data as { type?: unknown }).type !== "string") {
    return json({ error: "Invalid upload request." }, 400);
  }
  const body = parsed.data as HandleUploadBody;

  const env = getServerEnv();
  try {
    const result = await handleUpload({
      body,
      request,
      token: getBlobToken(),
      onBeforeGenerateToken: async (pathname) => {
        if (!isAllowedAudioStorageKey(pathname, env.MONGODB_DB_NAME)) {
          throw new Error("Invalid audio storage path.");
        }

        return {
          allowedContentTypes: [...AUDIO_MIME_TYPES],
          maximumSizeInBytes: MAX_AUDIO_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
          cacheControlMaxAge: 60 * 60 * 24 * 30,
          tokenPayload: session.user.id,
        };
      },
    });

    return json(result);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "The upload could not be authorized." }, 400);
  }
}
