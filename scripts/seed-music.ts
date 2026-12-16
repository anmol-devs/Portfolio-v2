import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import sharp from "sharp";
import { del, put } from "@vercel/blob";
import { MediaAsset, MusicLanguage, MusicTrack } from "../src/server/db/models/index.js";
import { LEGACY_MUSIC_LANGUAGE_ORDER, formatMusicLanguageLabel } from "../src/config/music.js";
import {
  deriveMusicLibrary,
  findMissingExistingTracks,
  summarizeMusicLibrary,
  type ExistingMusicTrack,
  type MusicSourceFile,
} from "../src/server/music/library.js";
import { inspectAudioFile, type AudioInspection } from "../src/server/media/audio-file.js";
import { buildMediaStorageKey, inspectMediaFile } from "../src/server/media/validation.js";
import { parseLrc } from "../src/server/music/lyrics.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

const DEFAULT_MUSIC_ROOT = path.resolve(process.cwd(), "Songs");
const COVER_SIZE = 1000;
const COVER_QUALITY = 92;

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function walkFiles(root: string, current = root): Promise<MusicSourceFile[]> {
  const entries = await readdir(current, { withFileTypes: true });
  const files: MusicSourceFile[] = [];
  for (const entry of entries) {
    const absolutePath = path.join(current, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walkFiles(root, absolutePath));
      continue;
    }
    if (!entry.isFile()) continue;
    files.push({
      absolutePath,
      relativePath: path.relative(root, absolutePath).replaceAll("\\", "/"),
      extension: path.extname(entry.name).toLowerCase(),
    });
  }
  return files;
}

type AudioOptimization = {
  buffer: Buffer;
  inspection: AudioInspection;
  optimized: boolean;
  originalBytes: number;
};

async function optimizeAudio(file: MusicSourceFile, tempDirectory: string): Promise<AudioOptimization> {
  const original = await readFile(file.absolutePath);
  const extension = path.extname(file.relativePath) || ".mp3";
  const outputPath = path.join(tempDirectory, `${randomUUID()}${extension}`);
  const ffmpeg = process.env.FFMPEG_PATH?.trim() || "ffmpeg";
  const result = spawnSync(ffmpeg, [
    "-v", "error", "-y",
    "-i", file.absolutePath,
    "-map", "0:a:0",
    "-c:a", "copy",
    "-map_metadata", "-1",
    "-map_chapters", "-1",
    "-id3v2_version", "0",
    "-write_id3v1", "0",
    outputPath,
  ], { windowsHide: true });

  if (!result.error && result.status === 0) {
    try {
      const optimizedBuffer = await readFile(outputPath);
      if (optimizedBuffer.byteLength > 0) {
        const inspection = await inspectAudioFile({ buffer: optimizedBuffer, fileName: path.basename(file.absolutePath) });
        return { buffer: optimizedBuffer, inspection, optimized: true, originalBytes: original.byteLength };
      }
    } catch {
      // Fall back to the untouched source if the optimized stream cannot be validated.
    } finally {
      await rm(outputPath, { force: true }).catch(() => undefined);
    }
  } else {
    await rm(outputPath, { force: true }).catch(() => undefined);
  }

  return {
    buffer: original,
    inspection: await inspectAudioFile({ buffer: original, fileName: path.basename(file.absolutePath) }),
    optimized: false,
    originalBytes: original.byteLength,
  };
}

async function optimizeCover(file: MusicSourceFile) {
  const original = await readFile(file.absolutePath);
  const buffer = await sharp(original, { failOn: "error", limitInputPixels: 40_000_000 })
    .rotate()
    .resize(COVER_SIZE, COVER_SIZE, { fit: "cover", position: "centre" })
    .webp({ quality: COVER_QUALITY, effort: 6, smartSubsample: true })
    .toBuffer();
  const fileName = `${path.parse(file.relativePath).name}.webp`;
  const inspection = await inspectMediaFile({ buffer, fileName });
  if (inspection.kind !== "image") throw new Error(`${file.relativePath}: optimized cover is not an image`);
  return { buffer, inspection, originalBytes: original.byteLength };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const allowProduction = process.argv.includes("--allow-production");
  const musicRoot = path.resolve(
    process.env.PORTFOLIO_MUSIC_DIR?.trim() || process.env.MUSIC_SOURCE_DIR?.trim() || DEFAULT_MUSIC_ROOT,
  );
  const uri = requireEnv("MONGODB_URI");
  const dbName = requireEnv("MONGODB_DB_NAME");
  if (apply && dbName === "portfolio_prod" && !allowProduction) {
    throw new Error("Refusing to modify portfolio_prod without --allow-production");
  }

  let files: MusicSourceFile[] = [];
  let sourceAvailable = true;
  try {
    files = await walkFiles(musicRoot);
  } catch {
    sourceAvailable = false;
  }
  if (apply && files.length === 0) throw new Error(`No media files found in ${musicRoot}`);

  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (apply && !token) throw new Error("BLOB_READ_WRITE_TOKEN is required to import optimized media");

  await mongoose.connect(uri, { dbName, autoIndex: true, serverSelectionTimeoutMS: 15_000 });
  const documents = await MusicTrack.find()
    .select({ title: 1, artist: 1, language: 1, order: 1, isPublished: 1 })
    .lean();
  const existingTracks: ExistingMusicTrack[] = documents.map((track) => ({
    id: track._id.toString(),
    title: track.title,
    artist: track.artist,
    language: track.language,
    order: track.order,
    isPublished: track.isPublished,
  }));
  let languageKeys = (await MusicLanguage.find().sort({ order: 1, createdAt: 1 }).select({ key: 1 }).lean()).map((language) => language.key);
  if (languageKeys.length === 0) {
    const keys = [...new Set([
      ...LEGACY_MUSIC_LANGUAGE_ORDER,
      ...existingTracks.map((track) => track.language),
    ])];
    if (apply) {
      for (let index = 0; index < keys.length; index += 1) {
        await MusicLanguage.updateOne(
          { key: keys[index] },
          { $setOnInsert: { key: keys[index], label: formatMusicLanguageLabel(keys[index]), isVisible: true, order: index } },
          { upsert: true, runValidators: true },
        );
      }
    }
    languageKeys = keys;
  }

  const entries = deriveMusicLibrary(files, existingTracks, languageKeys);
  const missingTracks = findMissingExistingTracks(entries, existingTracks);
  const summary = summarizeMusicLibrary(entries, existingTracks);
  const report: Record<string, unknown> = {
    mode: apply ? "applied" : "dry-run",
    sourceDirectory: musicRoot,
    sourceAvailable,
    audioOptimization: "ffmpeg stream copy (no re-encode) with metadata/artwork stripped",
    coverOptimization: `sharp ${COVER_SIZE}x${COVER_SIZE} WebP quality ${COVER_QUALITY}`,
    summary,
    tracks: entries.map((entry) => ({
      language: entry.language,
      title: entry.title,
      artist: entry.artist,
      order: entry.order,
      audio: entry.audioFile.relativePath,
      cover: entry.coverFile?.relativePath ?? null,
      lyrics: entry.lyricsFile?.relativePath ?? null,
      existing: Boolean(entry.existingTrack),
      issues: entry.issues,
    })),
    unpublishedTracks: missingTracks.map((track) => ({ title: track.title, artist: track.artist, language: track.language })),
  };

  if (!apply) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const tempRoot = path.resolve(".artifacts/music-import");
  await mkdir(tempRoot, { recursive: true });
  const tempDirectory = await mkdtemp(path.join(tempRoot, "run-"));
  let uploadedAudio = 0;
  let uploadedCovers = 0;
  let reusedAudio = 0;
  let reusedCovers = 0;
  let lyricsImported = 0;
  let originalAudioBytes = 0;
  let optimizedAudioBytes = 0;
  const warnings: string[] = [];
  const missingLyrics: string[] = [];

  async function ensureAudioAsset(file: MusicSourceFile, title: string) {
    const optimized = await optimizeAudio(file, tempDirectory);
    if (!optimized.optimized) warnings.push(`${title}: audio optimization was skipped; serving the validated source`);
    originalAudioBytes += optimized.originalBytes;
    optimizedAudioBytes += optimized.buffer.byteLength;
    const { inspection } = optimized;
    const existing = await MediaAsset.findOne({ kind: "audio", status: "active", checksum: inspection.checksum })
      .select({ _id: 1, durationSeconds: 1 })
      .lean();
    if (existing) {
      reusedAudio += 1;
      return { id: existing._id, durationSeconds: inspection.durationSeconds ?? existing.durationSeconds, inspection };
    }
    const storageKey = buildMediaStorageKey({
      databaseName: dbName,
      kind: "audio",
      fileName: inspection.fileName,
      extension: inspection.extension,
      id: randomUUID().replaceAll("-", "").slice(0, 20),
    });
    const blob = await put(storageKey, optimized.buffer, {
      access: "public",
      token: token!,
      contentType: inspection.mimeType,
      addRandomSuffix: false,
      allowOverwrite: false,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    try {
      const media = await MediaAsset.create({
        kind: "audio",
        provider: "vercel-blob",
        storageKey: blob.pathname,
        url: blob.url,
        fileName: inspection.fileName,
        mimeType: inspection.mimeType,
        sizeBytes: inspection.sizeBytes,
        durationSeconds: inspection.durationSeconds,
        checksum: inspection.checksum,
        status: "active",
        createdBy: "music-import",
      });
      uploadedAudio += 1;
      return { id: media._id, durationSeconds: media.durationSeconds, inspection };
    } catch (error) {
      await del(blob.url, { token: token! }).catch(() => undefined);
      throw error;
    }
  }

  async function ensureCoverAsset(file: MusicSourceFile, title: string, artist: string) {
    const optimized = await optimizeCover(file);
    const existing = await MediaAsset.findOne({ kind: "image", status: "active", checksum: optimized.inspection.checksum })
      .select({ _id: 1 })
      .lean();
    if (existing) {
      reusedCovers += 1;
      return existing._id;
    }
    const storageKey = buildMediaStorageKey({
      databaseName: dbName,
      kind: "image",
      fileName: optimized.inspection.fileName,
      extension: optimized.inspection.extension,
      id: randomUUID().replaceAll("-", "").slice(0, 20),
    });
    const blob = await put(storageKey, optimized.buffer, {
      access: "public",
      token: token!,
      contentType: optimized.inspection.mimeType,
      addRandomSuffix: false,
      allowOverwrite: false,
      cacheControlMaxAge: 60 * 60 * 24 * 30,
    });
    try {
      const media = await MediaAsset.create({
        kind: "image",
        provider: "vercel-blob",
        storageKey: blob.pathname,
        url: blob.url,
        fileName: optimized.inspection.fileName,
        mimeType: optimized.inspection.mimeType,
        sizeBytes: optimized.inspection.sizeBytes,
        width: optimized.inspection.width,
        height: optimized.inspection.height,
        altText: `Cover artwork for ${title} by ${artist}`,
        checksum: optimized.inspection.checksum,
        status: "active",
        createdBy: "music-import",
      });
      uploadedCovers += 1;
      return media._id;
    } catch (error) {
      await del(blob.url, { token: token! }).catch(() => undefined);
      throw error;
    }
  }

  try {
    for (const track of missingTracks) {
      await MusicTrack.updateOne({ _id: track.id }, { $set: { isPublished: false } });
    }

    for (const entry of entries) {
      const audio = await ensureAudioAsset(entry.audioFile, entry.title);
      const coverId = entry.coverFile
        ? await ensureCoverAsset(entry.coverFile, entry.title, entry.artist)
        : undefined;
      const update: Record<string, unknown> = {
        title: entry.title,
        artist: entry.artist,
        language: entry.language,
        order: entry.order,
        audioMediaId: audio.id,
        durationSeconds: audio.durationSeconds,
        isPublished: true,
      };
      if (coverId) update.coverMediaId = coverId;
      const parsedLyrics = entry.lyricsFile
        ? parseLrc(await readFile(entry.lyricsFile.absolutePath, "utf8"))
        : [];
      const lyrics = audio.durationSeconds
        ? parsedLyrics.filter((line) => line.timeSeconds <= audio.durationSeconds! + 1)
        : parsedLyrics;
      if (parsedLyrics.length > lyrics.length) {
        warnings.push(`${entry.title}: ${parsedLyrics.length - lyrics.length} lyric lines are outside the supplied audio duration and were omitted`);
      }
      if (lyrics.length > 0) lyricsImported += 1;
      else missingLyrics.push(entry.title);
      update.lyrics = lyrics;
      update.hasLyrics = lyrics.length > 0;
      update.lyricsFileName = entry.lyricsFile && lyrics.length > 0 ? path.basename(entry.lyricsFile.relativePath) : undefined;

      if (entry.existingTrack) {
        await MusicTrack.updateOne({ _id: entry.existingTrack.id }, { $set: update }, { runValidators: true });
      } else {
        await MusicTrack.create(update);
      }
    }
    const currentDefault = await MusicTrack.findOne({ isDefault: true }).select({ _id: 1 }).lean();
    if (!currentDefault) {
      const firstPublished = await MusicTrack.findOne({ isPublished: true }).sort({ order: 1, createdAt: 1 }).select({ _id: 1 }).lean();
      if (firstPublished) await MusicTrack.updateOne({ _id: firstPublished._id }, { $set: { isDefault: true } });
    }
  } finally {
    await rm(tempDirectory, { recursive: true, force: true }).catch(() => undefined);
  }

  report.applied = {
    uploadedAudio,
    uploadedCovers,
    reusedAudio,
    reusedCovers,
    originalAudioBytes,
    optimizedAudioBytes,
    audioBytesSaved: Math.max(0, originalAudioBytes - optimizedAudioBytes),
    unpublishedTracks: missingTracks.length,
    lyricsImported,
    missingLyrics,
  };
  report.warnings = warnings;
  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
