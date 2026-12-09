import "server-only";
import { getServerEnv } from "@/lib/env.server";

export { AUDIO_EXTENSIONS, AUDIO_MIME_TYPES, MAX_AUDIO_BYTES, inspectAudioFile, isAllowedAudioMimeType } from "@/server/media/audio-file";
export type { AudioInspection } from "@/server/media/audio-file";

export function isAllowedAudioStorageKey(storageKey: string, databaseName: string) {
  const safeDatabase = databaseName.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  return new RegExp(
    `^${safeDatabase}/audio/\\d{4}/\\d{2}/[a-z0-9][a-z0-9._-]*\\.(mp3|m4a)$`,
  ).test(storageKey);
}

export function getAudioUploadPrefix() {
  const env = getServerEnv();
  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const safeDatabase = env.MONGODB_DB_NAME.toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  return `${safeDatabase}/audio/${year}/${month}`;
}

