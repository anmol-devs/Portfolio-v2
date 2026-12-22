import { randomUUID } from "node:crypto";
import { revalidateTag } from "next/cache";
import { put, del } from "@vercel/blob";
import { getBlobToken, getServerEnv, isBlobConfigured } from "@/lib/env.server";
import { getAuth } from "@/server/auth/auth";
import { getTrustedOrigins } from "@/server/auth/origins";
import { connectDB } from "@/server/db/connection";
import { MediaAsset } from "@/server/db/models";
import {
  buildMediaStorageKey,
  inspectMediaFile,
  MAX_REQUEST_BYTES,
  MediaValidationError,
} from "@/server/media/validation";
import { tryRecordAuditEvent } from "@/server/security/audit";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { isSameOriginRequest } from "@/server/security/request";
import { PORTFOLIO_CACHE_TAGS } from "@/server/portfolio/cache-tags";

function json(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request.headers, ...getTrustedOrigins())) return json({ error: "Request rejected." }, 403);
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session || !session.user.twoFactorEnabled) return json({ error: "Unauthorized." }, 401);
  if (!isBlobConfigured()) return json({ error: "Media storage is not configured yet." }, 503);

  const decision = await consumeRateLimit(rateLimitSubject(`admin-upload:${session.session.id}`), RATE_LIMIT_POLICIES.adminUpload);
  if (!decision.success) return json({ error: "Upload limit reached. Try again later." }, 429);

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (!Number.isFinite(contentLength) || contentLength < 0) return json({ error: "Invalid upload request." }, 400);
    if (contentLength > MAX_REQUEST_BYTES) return json({ error: "Upload is too large." }, 413);
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return json({ error: "Invalid upload request." }, 400);
  }

  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "").trim();
  if (!(file instanceof File) || file.size === 0) return json({ error: "Choose a file to upload." }, 400);
  if (file.size > MAX_REQUEST_BYTES) return json({ error: "Upload is too large." }, 413);
  if (altText.length > 300) return json({ error: "Alt text must be 300 characters or fewer." }, 400);

  let inspection;
  const buffer = Buffer.from(await file.arrayBuffer());
  try {
    inspection = await inspectMediaFile({ buffer, fileName: file.name });
  } catch (error) {
    return json({ error: error instanceof MediaValidationError ? error.message : "The file could not be validated." }, 400);
  }
  if (inspection.kind === "image" && !altText) return json({ error: "Image uploads require descriptive alt text." }, 400);

  const env = getServerEnv();
  const token = getBlobToken()!;
  const storageKey = buildMediaStorageKey({
    databaseName: env.MONGODB_DB_NAME,
    kind: inspection.kind,
    fileName: inspection.fileName,
    extension: inspection.extension,
    id: randomUUID().replaceAll("-", "").slice(0, 20),
  });

  let uploaded;
  try {
    uploaded = await put(storageKey, buffer, {
      access: "public",
      token,
      contentType: inspection.mimeType,
      addRandomSuffix: false,
      allowOverwrite: false,
    });
  } catch {
    return json({ error: "Could not upload the file to Blob storage." }, 502);
  }

  await connectDB();
  let media;
  try {
    media = await MediaAsset.create({
      kind: inspection.kind,
      provider: "vercel-blob",
      storageKey: uploaded.pathname,
      url: uploaded.url,
      fileName: inspection.fileName,
      mimeType: inspection.mimeType,
      sizeBytes: inspection.sizeBytes,
      width: inspection.width,
      height: inspection.height,
      altText: inspection.kind === "image" ? altText : altText || undefined,
      checksum: inspection.checksum,
      status: "active",
      createdBy: session.user.id,
    });
  } catch {
    await del(uploaded.url, { token }).catch(() => undefined);
    return json({ error: "The Blob upload was cleaned up because metadata could not be saved." }, 500);
  }

  await tryRecordAuditEvent({
    actorId: session.user.id,
    action: "content.media.uploaded",
    targetType: "MediaAsset",
    targetId: media._id.toString(),
    metadata: { kind: media.kind, mimeType: media.mimeType, sizeBytes: media.sizeBytes },
    requestHeaders: request.headers,
  });
  revalidateTag(PORTFOLIO_CACHE_TAGS.media, { expire: 0 });
  return json({ media: { id: media._id.toString(), url: media.url, kind: media.kind } }, 201);
}
