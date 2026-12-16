import { describe, expect, it } from "vitest";
import {
  buildMusicPlaylists,
  getAdjacentTrackIndex,
  getDefaultPlaylistIndex,
  getInitialMusicSelection,
  getEndedAction,
  getLyricPreview,
  getQueueEntries,
  nextRepeatMode,
} from "@/features/public-home/music-player-logic";
import { formatMusicDuration, formatMusicTimeLabel } from "@/lib/music-duration";
import { getKolkataHandAngles, getKolkataTimeParts } from "@/features/public-home/watch-time";
import {
  deriveMusicLibrary,
  findMissingExistingTracks,
  summarizeMusicLibrary,
  type ExistingMusicTrack,
  type MusicSourceFile,
} from "@/server/music/library";
import { collectMusicReferenceLabels } from "@/server/media/reference-labels";
import { musicLanguageContentSchema, musicTrackContentSchema, planTrackPosition } from "@/server/admin/music/schemas";
import { parseLrc } from "@/server/music/lyrics";
import { filterLyricsForDuration } from "@/lib/lrc";
import { findLyricsForAudio } from "@/server/music/library";
import type { MusicPlaylistView, MusicTrackView } from "@/features/public-home/types";

function track(id: string, title: string, language: "punjabi" | "hindi", extra: Partial<MusicTrackView> = {}): MusicTrackView {
  return { id, title, artist: "Artist", language, hasLyrics: false, ...extra };
}

const playlists: MusicPlaylistView[] = [
  { language: "punjabi", label: "Punjabi Songs", tracks: [track("p1", "One", "punjabi"), track("p2", "Two", "punjabi")] },
  { language: "hindi", label: "Hindi Songs", tracks: [track("h1", "Hindi One", "hindi")] },
];

describe("music playlist logic", () => {
  it("groups languages in the approved order and sorts each playlist by order", () => {
    const grouped = buildMusicPlaylists([
      { ...track("h1", "Hindi One", "hindi"), order: 1 },
      { ...track("p2", "Two", "punjabi"), order: 2 },
      { ...track("p1", "One", "punjabi"), order: 1 },
    ], [
      { key: "punjabi", label: "Punjabi Songs", order: 0, isVisible: true },
      { key: "hindi", label: "Hindi Songs", order: 1, isVisible: true },
    ]);

    expect(grouped.map((playlist) => playlist.language)).toEqual(["punjabi", "hindi"]);
    expect(grouped.map((playlist) => playlist.label)).toEqual(["Punjabi Songs", "Hindi Songs"]);
    expect(grouped[0].tracks.map((item) => item.id)).toEqual(["p1", "p2"]);
    expect(grouped[1].tracks.map((item) => item.id)).toEqual(["h1"]);
    expect("order" in grouped[0].tracks[0]).toBe(false);
  });

  it("selects Punjabi by default and falls back to the first playable playlist", () => {
    expect(getDefaultPlaylistIndex(playlists)).toBe(0);
    expect(getDefaultPlaylistIndex([
      { language: "punjabi", label: "Punjabi Songs", tracks: [] },
      { language: "hindi", label: "Hindi Songs", tracks: [track("h1", "One", "hindi")] },
    ])).toBe(1);
  });

  it("selects the admin default track and falls back to the first published track", () => {
    const withDefault: MusicPlaylistView[] = [
      { language: "punjabi", label: "Punjabi Songs", tracks: [track("p1", "One", "punjabi"), track("p2", "Two", "punjabi")] },
      { language: "hindi", label: "Hindi Songs", tracks: [{ ...track("h1", "Hindi One", "hindi"), isDefault: true }] },
    ];
    expect(getInitialMusicSelection(withDefault)).toEqual({ playlistIndex: 1, trackIndex: 0 });
    expect(getInitialMusicSelection(playlists)).toEqual({ playlistIndex: 0, trackIndex: 0 });
  });

  it("wraps next and previous for a language playlist", () => {
    expect(getAdjacentTrackIndex({ currentIndex: 2, length: 3, direction: "next", shuffle: false })).toBe(0);
    expect(getAdjacentTrackIndex({ currentIndex: 0, length: 3, direction: "previous", shuffle: false })).toBe(2);
  });

  it("uses deterministic shuffle offsets and never selects the current track", () => {
    expect(getAdjacentTrackIndex({ currentIndex: 1, length: 4, direction: "next", shuffle: true, random: () => 0 })).toBe(2);
    expect(getAdjacentTrackIndex({ currentIndex: 1, length: 4, direction: "previous", shuffle: true, random: () => 0.99 })).toBe(2);
  });

  it("builds a queue from the remaining tracks after the current item", () => {
    const entries = getQueueEntries(playlists[0].tracks, 0);
    expect(entries.map((entry) => entry.track.id)).toEqual(["p2"]);
    expect(entries[0].index).toBe(1);
  });

  it("cycles repeat modes and handles track endings", () => {
    expect(nextRepeatMode("off")).toBe("all");
    expect(nextRepeatMode("all")).toBe("one");
    expect(nextRepeatMode("one")).toBe("off");
    expect(getEndedAction({ currentIndex: 2, length: 3, repeatMode: "off", shuffle: false })).toEqual({ type: "next", index: 0 });
    expect(getEndedAction({ currentIndex: 2, length: 3, repeatMode: "all", shuffle: false })).toEqual({ type: "next", index: 0 });
    expect(getEndedAction({ currentIndex: 2, length: 3, repeatMode: "one", shuffle: false })).toEqual({ type: "restart" });
  });

  it("formats durations without fabricating missing values", () => {
    expect(formatMusicDuration(0)).toBe("0:00");
    expect(formatMusicDuration(65.9)).toBe("1:05");
    expect(formatMusicDuration(undefined)).toBeNull();
    expect(formatMusicTimeLabel(undefined)).toBe("—:—");
  });

  it("formats fixed Kolkata time and analog angles", () => {
    const parts = getKolkataTimeParts(new Date("2026-12-09T15:30:45.000Z"));
    expect(parts.timeLabel).toBe("21:00:45");
    expect(parts.hourAngle).toBe(270);
    expect(parts.minuteAngle).toBe(4.5);
    expect(parts.secondAngle).toBe(270);
  });

  it("calculates fractional hand angles for a continuous second-hand sweep", () => {
    const first = getKolkataHandAngles(new Date("2026-12-09T15:30:45.000Z"));
    expect(first.hourAngle).toBeCloseTo(270.375, 5);
    expect(first.minuteAngle).toBeCloseTo(4.5, 5);
    expect(first.secondAngle).toBeCloseTo(270, 5);

    const later = getKolkataHandAngles(new Date("2026-12-09T15:30:45.100Z"));
    expect(later.hourAngle).toBeCloseTo(270.375833, 5);
    expect(later.minuteAngle).toBeCloseTo(4.51, 5);
    expect(later.secondAngle).toBeCloseTo(270.6, 5);
  });

  it("positions tracks predictably within a language", () => {
    const items = [
      { id: "a", order: 0 },
      { id: "b", order: 1 },
      { id: "c", order: 2 },
    ];
    expect(planTrackPosition(items, "b", 0)).toEqual([
      { id: "b", order: 0 },
      { id: "a", order: 1 },
      { id: "c", order: 2 },
    ]);
    expect(planTrackPosition(items, "a", 2)).toEqual([
      { id: "b", order: 0 },
      { id: "c", order: 1 },
      { id: "a", order: 2 },
    ]);
  });

  it("validates dynamic language keys, track payloads, and default flags", () => {
    expect(musicLanguageContentSchema.safeParse({ key: "english", label: "English Songs", isVisible: true }).success).toBe(true);
    expect(musicLanguageContentSchema.safeParse({ key: "English Songs", label: "English Songs", isVisible: true }).success).toBe(false);

    const trackInput = {
      title: "New Song",
      artist: "Artist",
      language: "punjabi",
      coverMediaId: "",
      audioMediaId: "",
      order: 1,
      isPublished: true,
      isDefault: true,
      lyricsFileName: "new-song.lrc",
      lyricsRaw: "[00:01.00]First line",
      removeLyrics: false,
    };
    expect(musicTrackContentSchema.safeParse(trackInput).success).toBe(true);
    expect(musicTrackContentSchema.safeParse({ ...trackInput, language: "Punjabi Songs" }).success).toBe(false);
    expect(musicTrackContentSchema.safeParse({ ...trackInput, order: 0 }).success).toBe(false);
    expect(musicTrackContentSchema.safeParse({ ...trackInput, audioMediaId: "invalid" }).success).toBe(false);
  });

  it("returns the current and next timed lyric lines", () => {
    const lines = [
      { timeSeconds: 10, text: "First" },
      { timeSeconds: 20, text: "Second" },
      { timeSeconds: 30, text: "Third" },
    ];
    expect(getLyricPreview(lines, 5)).toMatchObject({ activeIndex: -1, currentIndex: 0, current: { text: "First" }, next: { text: "Second" } });
    expect(getLyricPreview(lines, 20)).toMatchObject({ activeIndex: 1, currentIndex: 1, current: { text: "Second" }, next: { text: "Third" } });
    expect(getLyricPreview(lines, 45)).toMatchObject({ activeIndex: 2, currentIndex: 2, current: { text: "Third" }, next: undefined });
  });
});

describe("music seed intake", () => {
  const files: MusicSourceFile[] = [
    { absolutePath: "C:/music/Punjabi Songs/Fixture Song (by Artist One).mp3", relativePath: "Punjabi Songs/Fixture Song (by Artist One).mp3", extension: ".mp3" },
    { absolutePath: "C:/music/Punjabi Songs/Fixture Song image.jpg", relativePath: "Punjabi Songs/Fixture Song image.jpg", extension: ".jpg" },
    { absolutePath: "C:/music/Hindi Songs/TASALLI.mp3", relativePath: "Hindi Songs/TASALLI.mp3", extension: ".mp3" },
    { absolutePath: "C:/music/Hindi Songs/TASALLI.jpg", relativePath: "Hindi Songs/TASALLI.jpg", extension: ".jpg" },
  ];

  it("derives language, names, artists and sidecar covers from filenames", () => {
    const entries = deriveMusicLibrary(files, []);
    expect(entries).toHaveLength(2);
    expect(entries[0]).toMatchObject({ language: "punjabi", title: "Fixture Song", artist: "Artist One", order: 0 });
    expect(entries[0].coverFile?.relativePath).toBe("Punjabi Songs/Fixture Song image.jpg");
    expect(entries[1]).toMatchObject({ language: "hindi", title: "Tasalli", artist: "Unknown artist", order: 0 });
    expect(entries[1].coverFile?.relativePath).toBe("Hindi Songs/TASALLI.jpg");
  });

  it("matches variants, preserves stored artists, and fills a missing playlist slot", () => {
    const existingTracks: ExistingMusicTrack[] = [
      { id: "existing-fixture", title: "Fixture Song", artist: "Stored Artist", language: "punjabi", order: 4, isPublished: true },
      { id: "missing-slot", title: "Unmatched Song", artist: "Stored Artist", language: "hindi", order: 0, isPublished: true },
    ];
    const entries = deriveMusicLibrary([
      { absolutePath: "C:/music/Punjabi Songs/Fixture Song x Another Version.mp3", relativePath: "Punjabi Songs/Fixture Song x Another Version.mp3", extension: ".mp3" },
      { absolutePath: "C:/music/Hindi Songs/New Different Song (by New Artist).mp3", relativePath: "Hindi Songs/New Different Song (by New Artist).mp3", extension: ".mp3" },
    ], existingTracks);

    expect(entries[0]).toMatchObject({ title: "Fixture Song x Another Version", artist: "Stored Artist", order: 4 });
    expect(entries[0].existingTrack?.id).toBe("existing-fixture");
    expect(entries[1]).toMatchObject({ title: "New Different Song", artist: "New Artist", order: 0 });
    expect(entries[1].existingTrack).toBeUndefined();
    expect(findMissingExistingTracks(entries, existingTracks).map((track) => track.id)).toEqual(["missing-slot"]);
  });

  it("is deterministic and reports missing existing tracks", () => {
    const first = deriveMusicLibrary(files, []);
    const second = deriveMusicLibrary(files, []);
    expect(second.map((entry) => [entry.title, entry.order])).toEqual(first.map((entry) => [entry.title, entry.order]));
    expect(summarizeMusicLibrary(first, []).missingExistingTracks).toEqual([]);
  });

  it("parses LRC timestamps, multiple tags, offsets and word-timing markup", () => {
    const lines = parseLrc([
      "[ar:Fixture]",
      "[offset:100]",
      "[00:01.50][00:02.250] First <00:01.70>line",
      "[00:05.00] Second line",
      "[00:06.00]",
    ].join("\n"));
    expect(lines).toEqual([
      { timeSeconds: 1.4, text: "First line" },
      { timeSeconds: 2.15, text: "First line" },
      { timeSeconds: 4.9, text: "Second line" },
    ]);
    expect(filterLyricsForDuration(lines, 3.5)).toEqual({
      lines: [{ timeSeconds: 1.4, text: "First line" }, { timeSeconds: 2.15, text: "First line" }],
      omitted: 1,
    });
  });

  it("matches an LRC sidecar in the same language folder", () => {
    const lyrics = findLyricsForAudio(
      { absolutePath: "C:/music/Hindi Songs/Fixture.mp3", relativePath: "Hindi Songs/Fixture.mp3", extension: ".mp3" },
      [
        { absolutePath: "C:/music/Hindi Songs/Fixture.lrc", relativePath: "Hindi Songs/Fixture.lrc", extension: ".lrc" },
        { absolutePath: "C:/music/Punjabi Songs/Fixture.lrc", relativePath: "Punjabi Songs/Fixture.lrc", extension: ".lrc" },
      ],
    );
    expect(lyrics?.relativePath).toBe("Hindi Songs/Fixture.lrc");
  });
});

describe("music media references", () => {
  it("labels cover and audio references for trash protection", () => {
    const labels = collectMusicReferenceLabels([
      { title: "Aphrodite", coverMediaId: { toString: () => "cover-1" }, audioMediaId: { toString: () => "audio-1" } },
    ]);
    expect(labels.get("cover-1")).toEqual(["Music cover: Aphrodite"]);
    expect(labels.get("audio-1")).toEqual(["Music audio: Aphrodite"]);
  });
});
