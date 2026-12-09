import { MUSIC_LANGUAGES, MUSIC_LANGUAGE_LABELS } from "@/config/music";
import type { MusicPlaylistView, MusicTrackView } from "@/features/public-home/types";

export type OrderedMusicTrackView = MusicTrackView & { order: number };

export function buildMusicPlaylists(tracks: readonly OrderedMusicTrackView[]): MusicPlaylistView[] {
  return MUSIC_LANGUAGES.map((language) => ({
    language,
    label: MUSIC_LANGUAGE_LABELS[language],
    tracks: tracks
      .filter((track) => track.language === language)
      .sort((left, right) => left.order - right.order)
      .map((track) => ({
        id: track.id,
        title: track.title,
        artist: track.artist,
        language: track.language,
        durationSeconds: track.durationSeconds,
        cover: track.cover,
        audioUrl: track.audioUrl,
        audioMimeType: track.audioMimeType,
      })),
  }));
}

export type RepeatMode = "off" | "all" | "one";

export function getDefaultPlaylistIndex(playlists: readonly MusicPlaylistView[]) {
  const punjabiIndex = playlists.findIndex((playlist) => playlist.language === "punjabi" && playlist.tracks.length > 0);
  if (punjabiIndex >= 0) return punjabiIndex;
  const firstPlayable = playlists.findIndex((playlist) => playlist.tracks.length > 0);
  return firstPlayable >= 0 ? firstPlayable : 0;
}

export function getAdjacentTrackIndex({
  currentIndex,
  length,
  direction,
  shuffle,
  random = Math.random,
}: {
  currentIndex: number;
  length: number;
  direction: "next" | "previous";
  shuffle: boolean;
  random?: () => number;
}) {
  if (length <= 0) return 0;
  if (length === 1) return 0;
  if (shuffle) {
    const offset = 1 + Math.floor(random() * (length - 1));
    if (direction === "next") return (currentIndex + offset) % length;
    return (currentIndex - offset + length) % length;
  }
  if (direction === "next") return (currentIndex + 1) % length;
  return (currentIndex - 1 + length) % length;
}

export function getQueueEntries(tracks: readonly MusicTrackView[], currentIndex: number) {
  if (tracks.length <= 1) return [];
  return Array.from({ length: tracks.length - 1 }, (_, offset) => {
    const index = (currentIndex + offset + 1) % tracks.length;
    return { index, track: tracks[index] };
  });
}

export function nextRepeatMode(mode: RepeatMode): RepeatMode {
  if (mode === "off") return "all";
  if (mode === "all") return "one";
  return "off";
}

export function getEndedAction({
  currentIndex,
  length,
  repeatMode,
  shuffle,
  random = Math.random,
}: {
  currentIndex: number;
  length: number;
  repeatMode: RepeatMode;
  shuffle: boolean;
  random?: () => number;
}): { type: "restart" } | { type: "stop" } | { type: "next"; index: number } {
  if (repeatMode === "one") return { type: "restart" };
  if (length <= 1) return repeatMode === "all" ? { type: "restart" } : { type: "stop" };
  if (repeatMode === "off" && !shuffle && currentIndex === length - 1) return { type: "stop" };
  return {
    type: "next",
    index: getAdjacentTrackIndex({ currentIndex, length, direction: "next", shuffle, random }),
  };
}

export function getTimeProgress(currentTime: number, duration?: number) {
  if (!duration || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.max(0, Math.min(1, currentTime / duration));
}
