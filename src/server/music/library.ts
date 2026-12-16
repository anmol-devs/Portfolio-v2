import path from "node:path";
import { LEGACY_MUSIC_LANGUAGE_ORDER } from "@/config/music";
import { AUDIO_EXTENSIONS } from "@/server/media/audio-file";

export const MUSIC_COVER_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".avif"] as const;
export const MUSIC_LYRIC_EXTENSIONS = [".lrc"] as const;

export type MusicSourceFile = {
  absolutePath: string;
  relativePath: string;
  extension: string;
};

export type ExistingMusicTrack = {
  id: string;
  title: string;
  artist: string;
  language: string;
  order: number;
  isPublished: boolean;
};

export type MusicLibraryEntry = {
  language: string;
  title: string;
  artist: string;
  order: number;
  audioFile: MusicSourceFile;
  coverFile?: MusicSourceFile;
  lyricsFile?: MusicSourceFile;
  existingTrack?: ExistingMusicTrack;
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

export function inferMusicLanguage(relativePath: string): string | undefined {
  const folder = relativePath.replaceAll("\\", "/").split("/")[0]?.toLowerCase() ?? "";
  if (!folder) return undefined;
  const key = normalizeMusicMatchValue(folder).replace(/\bsongs?\b/g, "").trim().replace(/\s+/g, "-");
  return key || undefined;
}

export function deriveMusicTitle(relativePath: string) {
  const stem = path.parse(relativePath).name;
  const withoutParentheticals = stem.replace(/\([^)]*\)/g, " ");
  const cleaned = withoutParentheticals
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^\d+\s*[-._)]?\s*/, "")
    .trim();
  if (!cleaned) return stem.trim();
  const letters = cleaned.replace(/[^A-Za-z]/g, "");
  return letters && letters === letters.toUpperCase()
    ? cleaned.toLowerCase().replace(/\b[a-z]/g, (character) => character.toUpperCase())
    : cleaned;
}

export function deriveMusicArtist(relativePath: string) {
  const stem = path.parse(relativePath).name;
  const match = stem.match(/\(\s*(?:by|feat\.?|ft\.?)\s*([^)]+)\)/i);
  return match?.[1]?.trim();
}

function audioFiles(files: readonly MusicSourceFile[]) {
  return files.filter((file) => (AUDIO_EXTENSIONS as readonly string[]).includes(file.extension));
}

function coverFiles(files: readonly MusicSourceFile[]) {
  return files.filter((file) => (MUSIC_COVER_EXTENSIONS as readonly string[]).includes(file.extension));
}

function naturalSort(left: MusicSourceFile, right: MusicSourceFile) {
  return left.relativePath.localeCompare(right.relativePath, undefined, { numeric: true, sensitivity: "base" });
}

export function findCoverForAudio(audioFile: MusicSourceFile, files: readonly MusicSourceFile[]) {
  const audioFolder = path.posix.dirname(audioFile.relativePath);
  const audioStem = normalizeMusicMatchValue(path.parse(audioFile.relativePath).name);
  const titleStem = normalizeMusicMatchValue(deriveMusicTitle(audioFile.relativePath));
  return coverFiles(files)
    .filter((file) => path.posix.dirname(file.relativePath) === audioFolder)
    .map((file) => {
      const coverStem = normalizeMusicMatchValue(path.parse(file.relativePath).name);
      let score = 0;
      if (coverStem === audioStem) score = 100;
      else if (audioStem.includes(coverStem) || coverStem.includes(audioStem)) score = 90;
      else if (titleStem && (coverStem.includes(titleStem) || titleStem.includes(coverStem))) score = 80;
      return { file, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score)[0]?.file;
}

export function findLyricsForAudio(audioFile: MusicSourceFile, files: readonly MusicSourceFile[]) {
  const audioFolder = path.posix.dirname(audioFile.relativePath);
  const audioStem = normalizeMusicMatchValue(path.parse(audioFile.relativePath).name);
  const titleStem = normalizeMusicMatchValue(deriveMusicTitle(audioFile.relativePath));
  return files
    .filter((file) => (MUSIC_LYRIC_EXTENSIONS as readonly string[]).includes(file.extension))
    .filter((file) => path.posix.dirname(file.relativePath) === audioFolder)
    .map((file) => {
      const lyricStem = normalizeMusicMatchValue(path.parse(file.relativePath).name);
      let score = 0;
      if (lyricStem === audioStem) score = 100;
      else if (audioStem.includes(lyricStem) || lyricStem.includes(audioStem)) score = 90;
      else if (titleStem && (lyricStem.includes(titleStem) || titleStem.includes(lyricStem))) score = 80;
      return { file, score };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score)[0]?.file;
}

function findExistingTrack(
  title: string,
  language: string,
  existingTracks: readonly ExistingMusicTrack[],
  usedIds: ReadonlySet<string>,
) {
  const normalizedTitle = normalizeMusicMatchValue(title);
  return existingTracks
    .filter((track) => track.language === language && !usedIds.has(track.id))
    .map((track) => {
      const candidate = normalizeMusicMatchValue(track.title);
      let score = 0;
      if (candidate === normalizedTitle) score = 100;
      else if (normalizedTitle.includes(candidate) || candidate.includes(normalizedTitle)) {
        const shorter = Math.min(candidate.length, normalizedTitle.length);
        const longer = Math.max(candidate.length, normalizedTitle.length);
        score = 50 + (shorter / Math.max(1, longer)) * 40;
      }
      return { track, score };
    })
    .filter((candidate) => candidate.score >= 65)
    .sort((left, right) => right.score - left.score)[0]?.track;
}

export function deriveMusicLibrary(
  files: readonly MusicSourceFile[],
  existingTracks: readonly ExistingMusicTrack[],
  languageOrder: readonly string[] = LEGACY_MUSIC_LANGUAGE_ORDER,
) {
  const uses = new Set<string>();
  const entries = audioFiles(files)
    .sort(naturalSort)
    .flatMap((audioFile) => {
      const language = inferMusicLanguage(audioFile.relativePath);
      if (!language) return [];
      const title = deriveMusicTitle(audioFile.relativePath);
      const existingTrack = findExistingTrack(title, language, existingTracks, uses);
      if (existingTrack) uses.add(existingTrack.id);
      const artist = deriveMusicArtist(audioFile.relativePath) ?? existingTrack?.artist ?? "Unknown artist";
      const coverFile = findCoverForAudio(audioFile, files);
      const lyricsFile = findLyricsForAudio(audioFile, files);
      const issues: string[] = [];
      if (!coverFile) issues.push("cover artwork missing; fallback cover will be used");
      if (!lyricsFile) issues.push("timed lyrics missing; lyrics button will be hidden");
      return [{
        language,
        title,
        artist,
        order: existingTrack?.order ?? -1,
        audioFile,
        coverFile,
        lyricsFile,
        existingTrack,
        issues,
      } satisfies MusicLibraryEntry];
    });

  const orderedLanguages = [...new Set([
    ...languageOrder,
    ...existingTracks.map((track) => track.language),
    ...entries.map((entry) => entry.language),
  ])];
  const languageIndex = (language: string) => orderedLanguages.indexOf(language);
  const missingByLanguage = new Map<string, ExistingMusicTrack[]>();
  for (const language of orderedLanguages) {
    missingByLanguage.set(
      language,
      existingTracks
        .filter((track) => track.language === language && !uses.has(track.id))
        .sort((left, right) => left.order - right.order),
    );
  }

  const nextOrder = new Map<string, number>();
  for (const language of orderedLanguages) {
    const highest = existingTracks
      .filter((track) => track.language === language)
      .reduce((maximum, track) => Math.max(maximum, track.order), -1);
    nextOrder.set(language, highest + 1);
  }

  for (const entry of entries.filter((item) => !item.existingTrack)) {
    const reusableSlot = missingByLanguage.get(entry.language)?.shift();
    if (reusableSlot) {
      entry.order = reusableSlot.order;
    } else {
      entry.order = nextOrder.get(entry.language) ?? 0;
      nextOrder.set(entry.language, entry.order + 1);
    }
  }

  return entries.sort((left, right) => {
    const languageDifference = languageIndex(left.language) - languageIndex(right.language);
    return languageDifference || left.order - right.order;
  });
}

export function findMissingExistingTracks(entries: readonly MusicLibraryEntry[], existingTracks: readonly ExistingMusicTrack[]) {
  const matched = new Set(entries.flatMap((entry) => entry.existingTrack ? [entry.existingTrack.id] : []));
  return existingTracks.filter((track) => !matched.has(track.id));
}

export function summarizeMusicLibrary(entries: readonly MusicLibraryEntry[], existingTracks: readonly ExistingMusicTrack[]) {
  const missing = findMissingExistingTracks(entries, existingTracks);
  return {
    audioFiles: entries.length,
    coversFound: entries.filter((entry) => Boolean(entry.coverFile)).length,
    lyricsFound: entries.filter((entry) => Boolean(entry.lyricsFile)).length,
    matchedExisting: entries.filter((entry) => Boolean(entry.existingTrack)).length,
    newTracks: entries.filter((entry) => !entry.existingTrack).length,
    missingExistingTracks: missing.map((track) => `${track.title} — ${track.artist}`),
    missingLyrics: entries.filter((entry) => !entry.lyricsFile).map((entry) => entry.title),
  };
}
