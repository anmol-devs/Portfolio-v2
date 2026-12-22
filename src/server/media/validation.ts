import { createHash } from "node:crypto";
import path from "node:path";
import sharp from "sharp";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const MAX_REQUEST_BYTES = 5 * 1024 * 1024;

export type MediaStorageKind = "image" | "document" | "audio";
export type MediaStorageExtension = "jpg" | "png" | "webp" | "avif" | "pdf" | "mp3" | "m4a";

export type MediaInspection = {
  kind: "image" | "document";
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/avif" | "application/pdf";
  extension: "jpg" | "png" | "webp" | "avif" | "pdf";
  fileName: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  checksum: string;
};

const detectedTypes: Record<string, { kind: MediaInspection["kind"]; mimeType: MediaInspection["mimeType"]; extension: MediaInspection["extension"] }> = {
  jpg: { kind: "image", mimeType: "image/jpeg", extension: "jpg" },
  png: { kind: "image", mimeType: "image/png", extension: "png" },
  webp: { kind: "image", mimeType: "image/webp", extension: "webp" },
  avif: { kind: "image", mimeType: "image/avif", extension: "avif" },
  pdf: { kind: "document", mimeType: "application/pdf", extension: "pdf" },
};

export class MediaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaValidationError";
  }
}

export async function readResponseBufferLimited(response: Response, maxBytes: number) {
  if (!response.body) return null;
  const declared = response.headers.get("content-length");
  if (declared !== null) {
    const length = Number(declared);
    if (!Number.isFinite(length) || length < 0 || length > maxBytes) return null;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), total);
}

export function sanitizeFileName(input: string) {
  const base = path.basename(input.replaceAll("\\", "/")).slice(0, 180);
  const extension = path.extname(base).toLowerCase();
  const stem = base.slice(0, base.length - extension.length);
  const sanitizedStem = stem.trim().replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 120) || "file";
  const sanitizedExtension = extension.replace(/[^a-zA-Z0-9.]/g, "").slice(0, 10);
  return `${sanitizedStem}${sanitizedExtension}`;
}

function safeStem(fileName: string) {
  return path.parse(fileName).name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "file";
}

function safeDatabaseName(databaseName: string) {
  return databaseName.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
}

export function buildAudioStoragePrefix(databaseName: string, now = new Date()) {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${safeDatabaseName(databaseName)}/audio/${year}/${month}`;
}

export function buildMediaStorageKey({
  databaseName,
  kind,
  fileName,
  extension,
  now = new Date(),
  id,
}: {
  databaseName: string;
  kind: MediaStorageKind;
  fileName: string;
  extension: MediaStorageExtension;
  now?: Date;
  id: string;
}) {
  const safeDatabase = safeDatabaseName(databaseName);
  const folder = kind === "image" ? "images" : kind === "document" ? "documents" : "audio";
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const safeId = id.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 64);
  return `${safeDatabase}/${folder}/${year}/${month}/${safeStem(fileName)}-${safeId}.${extension}`;
}

export async function inspectMediaFile({ buffer, fileName }: { buffer: Buffer; fileName: string }): Promise<MediaInspection> {
  if (buffer.byteLength === 0) throw new MediaValidationError("The selected file is empty.");
  if (buffer.byteLength > MAX_DOCUMENT_BYTES) throw new MediaValidationError("The selected file is too large.");

  const { fileTypeFromBuffer } = await import("file-type");
  const detected = await fileTypeFromBuffer(new Uint8Array(buffer));
  const trusted = detected ? detectedTypes[detected.ext] : undefined;
  if (!trusted) throw new MediaValidationError("Only JPEG, PNG, WebP, AVIF and PDF files are allowed.");

  if (trusted.kind === "image" && buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new MediaValidationError("Images must be 4 MB or smaller.");
  }
  if (trusted.kind === "document" && buffer.byteLength > MAX_DOCUMENT_BYTES) {
    throw new MediaValidationError("Documents must be 4 MB or smaller.");
  }

  let width: number | undefined;
  let height: number | undefined;
  if (trusted.kind === "image") {
    let metadata;
    try {
      metadata = await sharp(buffer, { failOn: "error", limitInputPixels: 40_000_000 }).metadata();
    } catch {
      throw new MediaValidationError("The image could not be decoded safely.");
    }
    width = metadata.width;
    height = metadata.height;
    if (!width || !height || width < 1 || height < 1) throw new MediaValidationError("The image dimensions are invalid.");
    if (width > 12_000 || height > 12_000) throw new MediaValidationError("Image dimensions are too large.");
  }

  return {
    kind: trusted.kind,
    mimeType: trusted.mimeType,
    extension: trusted.extension,
    fileName: sanitizeFileName(fileName),
    sizeBytes: buffer.byteLength,
    width,
    height,
    checksum: createHash("sha256").update(buffer).digest("hex"),
  };
}
