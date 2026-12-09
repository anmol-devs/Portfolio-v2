import { randomUUID } from "node:crypto";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { put, del } from "@vercel/blob";
import { MediaAsset, MusicTrack } from "../src/server/db/models/index.js";
import { MUSIC_TRACK_CATALOG } from "../src/server/music/catalog.js";
import {
  planMusicSeed,
  summarizeMusicSeedPlan,
  type MusicManifestEntry,
  type MusicSourceFile,
} from "../src/server/music/intake.js";
import { buildMediaStorageKey, inspectMediaFile } from "../src/server/media/validation.js";
import { inspectAudioFile } from "../src/server/media/audio-file.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

const DEFAULT_MUSIC_ROOT = "D:\\Personal\\Projects\\Portfolio Media\\music";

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

async function readManifest(root: string): Promise<MusicManifestEntry[]> {
  const manifestPath = path.join(root, "manifest.json");
  try {
    await stat(manifestPath);
  } catch {
    return [];
  }
  const parsed = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;
  const entries = Array.isArray(parsed)
    ? parsed
    : typeof parsed === "object" && parsed !== null && "tracks" in parsed && Array.isArray(parsed.tracks)
      ? parsed.tracks
      : [];
  return entries.flatMap((entry): MusicManifestEntry[] => {
    if (typeof entry !== "object" || entry === null) return [];
    const candidate = entry as Record<string, unknown>;
    if (
      (candidate.language !== "punjabi" && candidate.language !== "hindi") ||
      typeof candidate.title !== "string" ||
      typeof candidate.artist !== "string"
    ) {
      return [];
    }
    return [{
      language: candidate.language,
      title: candidate.title,
      artist: candidate.artist,
      audio: typeof candidate.audio === "string" ? candidate.audio : undefined,
      cover: typeof candidate.cover === "string" ? candidate.cover : undefined,
    }];
  });
}

async function main() {
  const apply = process.argv.includes("--apply");
  const allowProduction = process.argv.includes("--allow-production");
  const musicRoot = process.env.PORTFOLIO_MUSIC_DIR?.trim() || process.env.MUSIC_SOURCE_DIR?.trim() || DEFAULT_MUSIC_ROOT;
  let files: MusicSourceFile[] = [];
  let sourceAvailable = true;
  try {
    files = await walkFiles(musicRoot);
  } catch {
    sourceAvailable = false;
  }
  const manifest = sourceAvailable ? await readManifest(musicRoot) : [];
  const plan = planMusicSeed(MUSIC_TRACK_CATALOG, files, manifest);
  const summary = summarizeMusicSeedPlan(plan);

  const report: Record<string, unknown> = {
    mode: apply ? "applied" : "dry-run",
    sourceDirectory: musicRoot,
    sourceAvailable,
    summary,
  };

  if (!apply) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  const uri = requireEnv("MONGODB_URI");
  const dbName = requireEnv("MONGODB_DB_NAME");
  if (dbName === "portfolio_prod" && !allowProduction) {
    throw new Error("Refusing to seed portfolio_prod without --allow-production");
  }
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();

  await mongoose.connect(uri, { dbName, autoIndex: true, serverSelectionTimeoutMS: 15_000 });

  let uploadedAudio = 0;
  let uploadedCovers = 0;
  let reusedAudio = 0;
  let reusedCovers = 0;
  let skippedUploads = 0;
  const warnings: string[] = [];

  async function uploadAudio(file: MusicSourceFile, title: string) {
    const buffer = await readFile(file.absolutePath);
    const inspection = await inspectAudioFile({ buffer, fileName: path.basename(file.absolutePath) });
    if (!inspection.durationSeconds) warnings.push(`${title}: audio duration could not be read from ${file.relativePath}`);
    const existing = await MediaAsset.findOne({ kind: "audio", status: "active", checksum: inspection.checksum })
      .select({ _id: 1, durationSeconds: 1 })
      .lean();
    if (existing) {
      reusedAudio += 1;
      return { id: existing._id, durationSeconds: inspection.durationSeconds ?? existing.durationSeconds };
    }
    if (!token) {
      skippedUploads += 1;
      warnings.push(`${title}: audio file found but BLOB_READ_WRITE_TOKEN is not configured`);
      return undefined;
    }
    const storageKey = buildMediaStorageKey({
      databaseName: dbName,
      kind: "audio",
      fileName: inspection.fileName,
      extension: inspection.extension,
      id: randomUUID().replaceAll("-", "").slice(0, 20),
    });
    const blob = await put(storageKey, buffer, {
      access: "public",
      token,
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
        createdBy: "music-seed",
      });
      uploadedAudio += 1;
      return { id: media._id, durationSeconds: inspection.durationSeconds };
    } catch (error) {
      await del(blob.url, { token }).catch(() => undefined);
      throw error;
    }
  }

  async function uploadCover(file: MusicSourceFile, title: string, artist: string) {
    const buffer = await readFile(file.absolutePath);
    const inspection = await inspectMediaFile({ buffer, fileName: path.basename(file.absolutePath) });
    if (inspection.kind !== "image") throw new Error(`${title}: cover file is not a supported image`);
    const checksum = inspection.checksum;
    const existing = await MediaAsset.findOne({ kind: "image", status: "active", checksum })
      .select({ _id: 1 })
      .lean();
    if (existing) {
      reusedCovers += 1;
      return existing._id;
    }
    if (!token) {
      skippedUploads += 1;
      warnings.push(`${title}: cover file found but BLOB_READ_WRITE_TOKEN is not configured`);
      return undefined;
    }
    const storageKey = buildMediaStorageKey({
      databaseName: dbName,
      kind: "image",
      fileName: inspection.fileName,
      extension: inspection.extension,
      id: randomUUID().replaceAll("-", "").slice(0, 20),
    });
    const blob = await put(storageKey, buffer, {
      access: "public",
      token,
      contentType: inspection.mimeType,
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
        fileName: inspection.fileName,
        mimeType: inspection.mimeType,
        sizeBytes: inspection.sizeBytes,
        width: inspection.width,
        height: inspection.height,
        altText: `Cover artwork for ${title} by ${artist}`,
        checksum,
        status: "active",
        createdBy: "music-seed",
      });
      uploadedCovers += 1;
      return media._id;
    } catch (error) {
      await del(blob.url, { token }).catch(() => undefined);
      throw error;
    }
  }

  for (const entry of plan) {
    const { track, audioFile, coverFile } = entry;
    const update: Record<string, unknown> = {
      title: track.title,
      artist: track.artist,
      language: track.language,
      order: track.order,
      isPublished: true,
    };

    if (audioFile) {
      const audio = await uploadAudio(audioFile, track.title);
      if (audio) {
        update.audioMediaId = audio.id;
        if (audio.durationSeconds) update.durationSeconds = audio.durationSeconds;
      }
    }
    if (coverFile) {
      const coverId = await uploadCover(coverFile, track.title, track.artist);
      if (coverId) update.coverMediaId = coverId;
    }

    await MusicTrack.findOneAndUpdate(
      { language: track.language, title: track.title, artist: track.artist },
      { $set: update },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  report.applied = {
    uploadedAudio,
    uploadedCovers,
    reusedAudio,
    reusedCovers,
    skippedUploads,
    missingAudio: summary.missingAudio.length,
    missingCovers: summary.missingCovers.length,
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
