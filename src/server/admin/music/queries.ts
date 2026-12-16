import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { MediaAsset, MusicLanguage, MusicTrack } from "@/server/db/models";
import { ensureMusicLanguageRecords, getMusicLanguages } from "@/server/music/languages";
import type { MusicLanguageAdminData, MusicLanguageFilter, MusicMediaOption, MusicTrackAdminData } from "@/server/admin/music/types";

type MediaRecord = {
  _id: { toString(): string };
  url: string;
  fileName: string;
  kind: "image" | "document" | "audio";
  mimeType: string;
  sizeBytes: number;
  durationSeconds?: number | null;
  status: "active" | "trash";
};

function toAdminTrack(track: {
  _id: { toString(): string };
  title: string;
  artist: string;
  language: string;
  coverMediaId?: { toString(): string } | null;
  audioMediaId?: { toString(): string } | null;
  durationSeconds?: number | null;
  order: number;
  isPublished: boolean;
  isDefault?: boolean | null;
  hasLyrics?: boolean | null;
  lyrics?: unknown[] | null;
  lyricsFileName?: string | null;
  updatedAt: Date;
}, mediaById: Map<string, MediaRecord>): MusicTrackAdminData {
  const cover = track.coverMediaId ? mediaById.get(track.coverMediaId.toString()) : undefined;
  const audio = track.audioMediaId ? mediaById.get(track.audioMediaId.toString()) : undefined;
  const activeCover = cover?.kind === "image" && cover.status === "active" ? cover : undefined;
  const activeAudio = audio?.kind === "audio" && audio.status === "active" ? audio : undefined;

  return {
    id: track._id.toString(),
    title: track.title,
    artist: track.artist,
    language: track.language,
    coverMediaId: track.coverMediaId?.toString() ?? "",
    audioMediaId: track.audioMediaId?.toString() ?? "",
    coverUrl: activeCover?.url,
    audioUrl: activeAudio?.url,
    coverFileName: cover?.fileName,
    audioFileName: audio?.fileName,
    durationSeconds: track.durationSeconds ?? activeAudio?.durationSeconds ?? undefined,
    order: track.order,
    isPublished: track.isPublished,
    isDefault: Boolean(track.isDefault),
    hasLyrics: Boolean(track.hasLyrics),
    lyricsLineCount: Array.isArray(track.lyrics) ? track.lyrics.length : 0,
    lyricsFileName: track.lyricsFileName ?? "",
    updatedAt: new Date(track.updatedAt).toISOString(),
  };
}

async function mediaMapForTracks(tracks: Array<{ coverMediaId?: Types.ObjectId | null; audioMediaId?: Types.ObjectId | null }>) {
  const mediaIds = tracks
    .flatMap((track) => [track.coverMediaId, track.audioMediaId])
    .filter((id): id is Types.ObjectId => Boolean(id));
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds } })
        .select({ url: 1, fileName: 1, kind: 1, mimeType: 1, sizeBytes: 1, durationSeconds: 1, status: 1 })
        .lean()
    : [];
  return new Map(media.map((asset) => [asset._id.toString(), asset as MediaRecord]));
}

export async function getMusicTracksForAdmin(): Promise<MusicTrackAdminData[]> {
  await connectDB();
  const [tracks, languages] = await Promise.all([MusicTrack.find().lean(), ensureMusicLanguageRecords()]);
  const mediaById = await mediaMapForTracks(tracks);
  const languageOrder = new Map(languages.map((language) => [language.key, language.order]));
  return tracks
    .sort((left, right) => {
      const orderDifference = (languageOrder.get(left.language) ?? 9999) - (languageOrder.get(right.language) ?? 9999);
      return orderDifference || left.language.localeCompare(right.language) || left.order - right.order;
    })
    .map((track) => toAdminTrack(track, mediaById));
}

export async function getMusicTrackForAdmin(id: string): Promise<MusicTrackAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const track = await MusicTrack.findById(id).lean();
  if (!track) return null;
  return toAdminTrack(track, await mediaMapForTracks([track]));
}

export async function getMusicMediaOptions(kind: "image" | "audio"): Promise<MusicMediaOption[]> {
  await connectDB();
  const media = await MediaAsset.find({ status: "active", kind })
    .sort({ createdAt: -1 })
    .select({ fileName: 1, altText: 1, url: 1, durationSeconds: 1, sizeBytes: 1, mimeType: 1 })
    .lean();
  return media.map((asset) => ({
    id: asset._id.toString(),
    label: kind === "image" && asset.altText ? `${asset.fileName} — ${asset.altText}` : asset.fileName,
    url: asset.url,
    fileName: asset.fileName,
    durationSeconds: asset.durationSeconds,
    sizeBytes: asset.sizeBytes,
    mimeType: asset.mimeType,
  }));
}

export async function getMusicLanguagesForAdmin(): Promise<MusicLanguageAdminData[]> {
  const languages = await ensureMusicLanguageRecords();
  return languages.map(({ id, key, label, isVisible, order, trackCount, updatedAt }) => ({
    id,
    key,
    label,
    isVisible,
    order,
    trackCount,
    updatedAt,
  }));
}

export async function getPublicMusicLanguages() {
  return getMusicLanguages();
}

export function filterMusicTracksByLanguage(
  tracks: readonly MusicTrackAdminData[],
  filter: MusicLanguageFilter,
  languages: readonly MusicLanguageAdminData[],
) {
  const order = new Map(languages.map((language) => [language.key, language.order]));
  return tracks
    .filter((track) => filter === "all" || track.language === filter)
    .sort((left, right) => (order.get(left.language) ?? 9999) - (order.get(right.language) ?? 9999) || left.order - right.order);
}

export async function getLanguageIdsByKey(keys: readonly string[]) {
  await connectDB();
  const docs = await MusicLanguage.find({ key: { $in: keys } }).select({ key: 1 }).lean();
  return new Map(docs.map((doc) => [doc.key, doc._id.toString()]));
}
