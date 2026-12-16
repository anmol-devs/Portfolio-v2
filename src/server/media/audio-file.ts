import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";
import { parseBuffer } from "music-metadata";
import { MediaValidationError, sanitizeFileName } from "@/server/media/validation";

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
export const AUDIO_MIME_TYPES = ["audio/mpeg", "audio/mp4"] as const;
export const AUDIO_EXTENSIONS = [".mp3", ".m4a"] as const;

export type AudioInspection = {
  kind: "audio";
  mimeType: (typeof AUDIO_MIME_TYPES)[number];
  extension: "mp3" | "m4a";
  fileName: string;
  sizeBytes: number;
  durationSeconds?: number;
  checksum: string;
};

const audioTypes: Record<string, { mimeType: AudioInspection["mimeType"]; extension: AudioInspection["extension"] }> = {
  mp3: { mimeType: "audio/mpeg", extension: "mp3" },
  m4a: { mimeType: "audio/mp4", extension: "m4a" },
};

export function isAllowedAudioMimeType(value: string): value is AudioInspection["mimeType"] {
  return (AUDIO_MIME_TYPES as readonly string[]).includes(value);
}

export async function inspectAudioFile({ buffer, fileName }: { buffer: Buffer; fileName: string }): Promise<AudioInspection> {
  if (buffer.byteLength === 0) throw new MediaValidationError("The selected audio file is empty.");
  if (buffer.byteLength > MAX_AUDIO_BYTES) throw new MediaValidationError("Audio files must be 25 MB or smaller.");

  const detected = await fileTypeFromBuffer(new Uint8Array(buffer));
  const trusted = detected ? audioTypes[detected.ext] : undefined;
  const detectedMime = detected?.mime ?? "";
  const mimeMatches = trusted
    ? detectedMime === trusted.mimeType || (trusted.extension === "m4a" && detectedMime === "audio/x-m4a")
    : false;
  if (!trusted || !mimeMatches) {
    throw new MediaValidationError("Only MP3 and M4A audio files are allowed.");
  }

  let durationSeconds: number | undefined;
  try {
    const metadata = await parseBuffer(new Uint8Array(buffer), { mimeType: trusted.mimeType, size: buffer.byteLength });
    if (metadata.format.duration && Number.isFinite(metadata.format.duration)) {
      durationSeconds = Math.round(metadata.format.duration * 1000) / 1000;
    }
  } catch {
    durationSeconds = undefined;
  }

  return {
    kind: "audio",
    mimeType: trusted.mimeType,
    extension: trusted.extension,
    fileName: sanitizeFileName(fileName),
    sizeBytes: buffer.byteLength,
    durationSeconds,
    checksum: createHash("sha256").update(buffer).digest("hex"),
  };
}
