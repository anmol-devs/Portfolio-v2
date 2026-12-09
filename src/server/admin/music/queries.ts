import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { MUSIC_LANGUAGES, type MusicLanguage } from "@/config/music";
import { connectDB } from "@/server/db/connection";
import { MediaAsset, MusicTrack } from "@/server/db/models";
import type { MusicMediaOption, MusicTrackAdminData } from "@/server/admin/music/types";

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
  language: MusicLanguage;
  coverMediaId?: { toString(): string } | null;
  audioMediaId?: { toString(): string } | null;
  durationSeconds?: number | null;
  order: number;
  isPublished: boolean;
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
    updatedAt: new Date(track.updatedAt).toISOString(),
  };
}

export async function getMusicTracksForAdmin(): Promise<MusicTrackAdminData[]> {
  await connectDB();
  const tracks = await MusicTrack.find().lean();
  const mediaIds = tracks
    .flatMap((track) => [track.coverMediaId, track.audioMediaId])
    .filter((id): id is Types.ObjectId => Boolean(id));
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds } })
        .select({ url: 1, fileName: 1, kind: 1, mimeType: 1, sizeBytes: 1, durationSeconds: 1, status: 1 })
        .lean()
    : [];
  const mediaById = new Map(media.map((asset) => [asset._id.toString(), asset as MediaRecord]));
  return tracks
    .sort((left, right) => {
      const languageDifference = MUSIC_LANGUAGES.indexOf(left.language) - MUSIC_LANGUAGES.indexOf(right.language);
      return languageDifference || left.order - right.order;
    })
    .map((track) => toAdminTrack(track, mediaById));
}

export async function getMusicTrackForAdmin(id: string): Promise<MusicTrackAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const track = await MusicTrack.findById(id).lean();
  if (!track) return null;
  const mediaIds = [track.coverMediaId, track.audioMediaId].filter((id): id is Types.ObjectId => Boolean(id));
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds } })
        .select({ url: 1, fileName: 1, kind: 1, mimeType: 1, sizeBytes: 1, durationSeconds: 1, status: 1 })
        .lean()
    : [];
  return toAdminTrack(track, new Map(media.map((asset) => [asset._id.toString(), asset as MediaRecord])));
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
