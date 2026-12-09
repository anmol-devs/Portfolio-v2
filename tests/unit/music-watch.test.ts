import { describe, expect, it } from "vitest";
import {
  buildMusicPlaylists,
  getAdjacentTrackIndex,
  getDefaultPlaylistIndex,
  getEndedAction,
  getQueueEntries,
  nextRepeatMode,
} from "@/features/public-home/music-player-logic";
import { formatMusicDuration, formatMusicTimeLabel } from "@/lib/music-duration";
import { getKolkataHandAngles, getKolkataTimeParts } from "@/features/public-home/watch-time";
import { MUSIC_TRACK_CATALOG } from "@/server/music/catalog";
import { planMusicSeed, summarizeMusicSeedPlan, type MusicSourceFile } from "@/server/music/intake";
import { collectMusicReferenceLabels } from "@/server/media/reference-labels";
import { planTrackPosition } from "@/server/admin/music/schemas";
import type { MusicPlaylistView, MusicTrackView } from "@/features/public-home/types";

function track(id: string, title: string, language: "punjabi" | "hindi", extra: Partial<MusicTrackView> = {}): MusicTrackView {
  return { id, title, artist: "Artist", language, ...extra };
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
    expect(getEndedAction({ currentIndex: 2, length: 3, repeatMode: "off", shuffle: false })).toEqual({ type: "stop" });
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
});

describe("music seed intake", () => {
  const files: MusicSourceFile[] = [
    { absolutePath: "C:/music/punjabi/Aphrodite - Arjan Dhillon.mp3", relativePath: "punjabi/Aphrodite - Arjan Dhillon.mp3", extension: ".mp3" },
    { absolutePath: "C:/music/punjabi/Aphrodite - Arjan Dhillon.webp", relativePath: "punjabi/Aphrodite - Arjan Dhillon.webp", extension: ".webp" },
  ];

  it("reports all 15 supplied tracks as missing audio when the media folder is absent", () => {
    const plan = planMusicSeed(MUSIC_TRACK_CATALOG, []);
    const summary = summarizeMusicSeedPlan(plan);
    expect(plan).toHaveLength(15);
    expect(summary.audioFound).toBe(0);
    expect(summary.missingAudio).toHaveLength(15);
    expect(summary.missingAudio[0]).toBe("Aphrodite — Arjan Dhillon");
  });

  it("matches licensed sidecar files and is deterministic across repeated runs", () => {
    const first = planMusicSeed(MUSIC_TRACK_CATALOG, files);
    const second = planMusicSeed(MUSIC_TRACK_CATALOG, files);
    expect(first[0].audioFile?.relativePath).toBe("punjabi/Aphrodite - Arjan Dhillon.mp3");
    expect(first[0].coverFile?.relativePath).toBe("punjabi/Aphrodite - Arjan Dhillon.webp");
    expect(second.map((entry) => [entry.track.title, entry.audioFile?.relativePath, entry.coverFile?.relativePath])).toEqual(
      first.map((entry) => [entry.track.title, entry.audioFile?.relativePath, entry.coverFile?.relativePath]),
    );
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
