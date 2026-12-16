import type { MusicPlaylistView, MusicTrackView } from "@/features/public-home/types";
import type { MusicLyricLine } from "@/features/public-home/types";

export type OrderedMusicTrackView = MusicTrackView & { order: number };

export type MusicLanguageView = {
  key: string;
  label: string;
  order: number;
  isVisible?: boolean;
};

export function buildMusicPlaylists(
  tracks: readonly OrderedMusicTrackView[],
  languages: readonly MusicLanguageView[],
): MusicPlaylistView[] {
  return [...languages]
    .filter((language) => language.isVisible !== false)
    .sort((left, right) => left.order - right.order)
    .map((language) => ({
      language: language.key,
      label: language.label,
      tracks: tracks
        .filter((track) => track.language === language.key)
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
          hasLyrics: track.hasLyrics,
          isDefault: track.isDefault,
        })),
    }))
    .filter((playlist) => playlist.tracks.length > 0);
}

export type RepeatMode = "off" | "all" | "one";

export function getDefaultPlaylistIndex(playlists: readonly MusicPlaylistView[]) {
  return getInitialMusicSelection(playlists).playlistIndex;
}

export function getInitialMusicSelection(playlists: readonly MusicPlaylistView[]) {
  for (let playlistIndex = 0; playlistIndex < playlists.length; playlistIndex += 1) {
    const trackIndex = playlists[playlistIndex].tracks.findIndex((track) => track.isDefault);
    if (trackIndex >= 0) return { playlistIndex, trackIndex };
  }
  const firstPlayable = playlists.findIndex((playlist) => playlist.tracks.length > 0);
  return { playlistIndex: firstPlayable >= 0 ? firstPlayable : 0, trackIndex: 0 };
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
  return {
    type: "next",
    index: getAdjacentTrackIndex({ currentIndex, length, direction: "next", shuffle, random }),
  };
}

export function getTimeProgress(currentTime: number, duration?: number) {
  if (!duration || !Number.isFinite(duration) || duration <= 0) return 0;
  return Math.max(0, Math.min(1, currentTime / duration));
}

export function getLyricPreview(lines: readonly MusicLyricLine[], currentTime: number) {
  if (lines.length === 0) return { activeIndex: -1, currentIndex: 0, current: undefined, next: undefined };
  let low = 0;
  let high = lines.length - 1;
  let activeIndex = -1;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    if (lines[middle].timeSeconds <= currentTime) {
      activeIndex = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  const currentIndex = activeIndex >= 0 ? activeIndex : 0;
  return {
    activeIndex,
    currentIndex,
    current: lines[currentIndex],
    next: lines[currentIndex + 1],
  };
}
