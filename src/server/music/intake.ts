import path from "node:path";
import type { MusicLanguage } from "@/config/music";
import { AUDIO_EXTENSIONS } from "@/server/media/audio-file";
import type { MusicTrackSeed } from "@/server/music/catalog";

export const MUSIC_COVER_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"] as const;

export type MusicSourceFile = {
  absolutePath: string;
  relativePath: string;
  extension: string;
};

export type MusicManifestEntry = {
  language: MusicLanguage;
  title: string;
  artist: string;
  audio?: string;
  cover?: string;
};

export type MusicSeedPlanEntry = {
  track: MusicTrackSeed;
  audioFile?: MusicSourceFile;
  coverFile?: MusicSourceFile;
  issues: string[];
};

export function normalizeMusicMatchValue(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\.[^.]+$/, "")
    .replace(/^\d+\s*[-._)]?\s*/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function folderLanguage(relativePath: string): MusicLanguage | undefined {
  const first = relativePath.replaceAll("\\", "/").split("/")[0]?.toLowerCase();
  return first === "punjabi" || first === "hindi" ? first : undefined;
}

function audioFiles(files: readonly MusicSourceFile[]) {
  return files.filter((file) => (AUDIO_EXTENSIONS as readonly string[]).includes(file.extension));
}

function coverFiles(files: readonly MusicSourceFile[]) {
  return files.filter((file) => (MUSIC_COVER_EXTENSIONS as readonly string[]).includes(file.extension));
}

function audioScore(track: MusicTrackSeed, file: MusicSourceFile) {
  const folder = folderLanguage(file.relativePath);
  if (folder && folder !== track.language) return 0;
  const stem = normalizeMusicMatchValue(path.parse(file.relativePath).name);
  const title = normalizeMusicMatchValue(track.title);
  const artist = normalizeMusicMatchValue(track.artist);
  let score = 0;
  if (stem === `${title} ${artist}`) score = 100;
  else if (stem.includes(title) && stem.includes(artist)) score = 90;
  else if (stem === title) score = 80;
  else if (stem.includes(title)) score = 60;
  else if (stem.includes(artist) && artist.length > 3) score = 20;
  if (folder === track.language) score += 10;
  return score;
}

function coverScore(track: MusicTrackSeed, file: MusicSourceFile, audioFile?: MusicSourceFile) {
  const folder = folderLanguage(file.relativePath);
  if (folder && folder !== track.language) return 0;
  const stem = normalizeMusicMatchValue(path.parse(file.relativePath).name);
  const title = normalizeMusicMatchValue(track.title);
  const audioStem = audioFile ? normalizeMusicMatchValue(path.parse(audioFile.relativePath).name) : undefined;
  let score = 0;
  if (audioStem && stem === audioStem) score = 100;
  else if (stem === title) score = 90;
  else if (stem.includes(title)) score = 60;
  else if (stem === "cover" || stem === "artwork") score = 30;
  if (folder === track.language) score += 10;
  return score;
}

function bestMatch<T>(items: readonly T[], score: (item: T) => number) {
  return items
    .map((item) => ({ item, score: score(item) }))
    .filter((candidate) => candidate.score >= 60)
    .sort((left, right) => right.score - left.score)[0]?.item;
}

export function planMusicSeed(
  tracks: readonly MusicTrackSeed[],
  files: readonly MusicSourceFile[],
  manifest: readonly MusicManifestEntry[] = [],
) {
  const audio = audioFiles(files);
  const covers = coverFiles(files);
  const findManifestPath = (track: MusicTrackSeed, kind: "audio" | "cover") => {
    const entry = manifest.find(
      (item) =>
        item.language === track.language &&
        normalizeMusicMatchValue(item.title) === normalizeMusicMatchValue(track.title) &&
        normalizeMusicMatchValue(item.artist) === normalizeMusicMatchValue(track.artist),
    );
    const relative = entry?.[kind];
    if (!relative) return undefined;
    const normalized = relative.replaceAll("\\", "/").replace(/^\.\//, "").toLowerCase();
    return files.find((file) => file.relativePath.replaceAll("\\", "/").toLowerCase() === normalized);
  };

  return tracks.map((track): MusicSeedPlanEntry => {
    const issues: string[] = [];
    const manifestAudio = findManifestPath(track, "audio");
    const manifestCover = findManifestPath(track, "cover");
    const matchedAudio = manifestAudio ?? bestMatch(audio, (file) => audioScore(track, file));
    const matchedCover = manifestCover ?? bestMatch(covers, (file) => coverScore(track, file, matchedAudio));
    if (!matchedAudio) issues.push("licensed audio file missing");
    if (!matchedCover) issues.push("cover artwork missing; fallback cover will be used");
    return { track, audioFile: matchedAudio, coverFile: matchedCover, issues };
  });
}

export function summarizeMusicSeedPlan(plan: readonly MusicSeedPlanEntry[]) {
  return {
    tracks: plan.length,
    audioFound: plan.filter((entry) => Boolean(entry.audioFile)).length,
    coversFound: plan.filter((entry) => Boolean(entry.coverFile)).length,
    missingAudio: plan.filter((entry) => !entry.audioFile).map((entry) => `${entry.track.title} — ${entry.track.artist}`),
    missingCovers: plan.filter((entry) => !entry.coverFile).map((entry) => `${entry.track.title} — ${entry.track.artist}`),
  };
}
