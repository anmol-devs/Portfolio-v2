"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import type { ContentActionState } from "@/server/admin/content/types";
import { beginAdminMutation, auditAdminMutation } from "@/server/admin/content/mutation-context";
import { readFormString } from "@/server/admin/content/form-data";
import { normalizeTrackOrder, parseMusicTrackForm, planTrackPosition, musicTrackFormError } from "@/server/admin/music/schemas";
import { connectDB } from "@/server/db/connection";
import { MediaAsset, MusicTrack } from "@/server/db/models";
import type { MusicLanguage } from "@/config/music";
import { inspectAudioFile } from "@/server/media/audio-file";
import { invalidatePortfolioContent } from "@/server/portfolio/invalidate";

function errorState(message: string, fieldError?: string): ContentActionState {
  return { status: "error", message, fieldError };
}

function duplicateKey(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

async function validateVisualMedia(id: string) {
  if (!id) return { ok: true as const, value: undefined };
  if (!isValidObjectId(id)) return { ok: false as const, message: "Choose a valid cover image." };
  const media = await MediaAsset.findOne({ _id: id, kind: "image", status: "active" }).select({ _id: 1 }).lean();
  return media ? { ok: true as const, value: media._id } : { ok: false as const, message: "The selected cover image is unavailable." };
}

async function validateAudioMedia(id: string) {
  if (!id) return { ok: true as const, value: { mediaId: undefined, durationSeconds: undefined } };
  if (!isValidObjectId(id)) return { ok: false as const, message: "Choose a valid audio file." };
  const media = await MediaAsset.findOne({ _id: id, kind: "audio", status: "active" }).select({
    _id: 1,
    url: 1,
    fileName: 1,
    mimeType: 1,
    durationSeconds: 1,
  });
  if (!media) return { ok: false as const, message: "The selected audio file is unavailable." };

  if (!media.durationSeconds) {
    try {
      const response = await fetch(media.url, { cache: "no-store" });
      if (response.ok) {
        const buffer = Buffer.from(await response.arrayBuffer());
        const inspection = await inspectAudioFile({ buffer, fileName: media.fileName });
        if (inspection.durationSeconds) {
          media.durationSeconds = inspection.durationSeconds;
          await media.save();
        }
      }
    } catch {
      // Duration remains optional; the browser can fall back to loaded audio metadata.
    }
  }

  return { ok: true as const, value: { mediaId: media._id, durationSeconds: media.durationSeconds } };
}

async function normalizeLanguageOrder(language: MusicLanguage) {
  const entries = await MusicTrack.find({ language }).select({ order: 1 }).lean();
  const updates = normalizeTrackOrder(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await MusicTrack.bulkWrite(
      updates.map((update) => ({
        updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } },
      })),
    );
  }
}

async function placeTrackAtPosition(language: MusicLanguage, id: string, targetIndex: number) {
  const entries = await MusicTrack.find({ language }).select({ order: 1 }).lean();
  const updates = planTrackPosition(
    entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })),
    id,
    targetIndex,
  );
  if (updates.length > 0) {
    await MusicTrack.bulkWrite(
      updates.map((update) => ({
        updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } },
      })),
    );
  }
}

export async function createMusicTrackAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseMusicTrackForm(formData);
  if (!parsed.success) return errorState("Review the track values.", musicTrackFormError(parsed));

  await connectDB();
  const cover = await validateVisualMedia(parsed.data.coverMediaId);
  if (!cover.ok) return errorState(cover.message, cover.message);
  const audio = await validateAudioMedia(parsed.data.audioMediaId);
  if (!audio.ok) return errorState(audio.message, audio.message);

  let track;
  try {
    track = await MusicTrack.create({
      title: parsed.data.title,
      artist: parsed.data.artist,
      language: parsed.data.language,
      coverMediaId: cover.value,
      audioMediaId: audio.value.mediaId,
      durationSeconds: audio.value.durationSeconds,
      order: 9999,
      isPublished: parsed.data.isPublished,
    });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That track already exists in this language.", "Use a unique title and artist.");
    return errorState("Could not create the track. Check the values and try again.");
  }

  await placeTrackAtPosition(track.language, track._id.toString(), parsed.data.order - 1);
  await auditAdminMutation(mutation.context, {
    action: "content.music.created",
    targetType: "MusicTrack",
    targetId: track._id.toString(),
    metadata: { title: track.title, artist: track.artist, language: track.language },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  redirect(`/admin/music/${track._id.toString()}/edit`);
}

export async function updateMusicTrackAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "trackId");
  if (!isValidObjectId(id)) return errorState("Track not found.");
  const parsed = parseMusicTrackForm(formData);
  if (!parsed.success) return errorState("Review the track values.", musicTrackFormError(parsed));

  await connectDB();
  const track = await MusicTrack.findById(id);
  if (!track) return errorState("Track not found.");
  const cover = await validateVisualMedia(parsed.data.coverMediaId);
  if (!cover.ok) return errorState(cover.message, cover.message);
  const audio = await validateAudioMedia(parsed.data.audioMediaId);
  if (!audio.ok) return errorState(audio.message, audio.message);

  const previousLanguage = track.language;
  track.title = parsed.data.title;
  track.artist = parsed.data.artist;
  track.language = parsed.data.language;
  track.coverMediaId = cover.value;
  track.audioMediaId = audio.value.mediaId;
  track.durationSeconds = audio.value.durationSeconds;
  track.isPublished = parsed.data.isPublished;

  try {
    await track.save();
  } catch (error) {
    if (duplicateKey(error)) return errorState("That track already exists in this language.", "Use a unique title and artist.");
    return errorState("Could not save the track. Check the values and try again.");
  }

  if (previousLanguage !== track.language) await normalizeLanguageOrder(previousLanguage);
  await placeTrackAtPosition(track.language, track._id.toString(), parsed.data.order - 1);
  await auditAdminMutation(mutation.context, {
    action: "content.music.updated",
    targetType: "MusicTrack",
    targetId: track._id.toString(),
    metadata: { title: track.title, artist: track.artist, language: track.language, isPublished: track.isPublished },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  return { status: "success", message: "Track saved." };
}

export async function moveMusicTrackAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "trackId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const track = await MusicTrack.findById(id).select({ language: 1 }).lean();
  if (!track) throw new Error("Track not found.");
  const entries = await MusicTrack.find({ language: track.language }).select({ order: 1 }).lean();
  const ordered = entries.sort((left, right) => left.order - right.order);
  const currentIndex = ordered.findIndex((entry) => entry._id.toString() === id);
  if (currentIndex < 0) redirect(`/admin/music?language=${track.language}`);
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= ordered.length) redirect(`/admin/music?language=${track.language}`);

  await placeTrackAtPosition(track.language, id, targetIndex);
  await auditAdminMutation(mutation.context, {
    action: "content.music.reordered",
    targetType: "MusicTrack",
    targetId: id,
    metadata: { direction, language: track.language },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  redirect(`/admin/music?language=${track.language}`);
}

export async function deleteMusicTrackAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "trackId");
  if (!isValidObjectId(id)) throw new Error("Track not found.");

  await connectDB();
  const track = await MusicTrack.findByIdAndDelete(id);
  if (!track) throw new Error("Track not found.");
  await normalizeLanguageOrder(track.language);
  await auditAdminMutation(mutation.context, {
    action: "content.music.deleted",
    targetType: "MusicTrack",
    targetId: id,
    metadata: { title: track.title, artist: track.artist, language: track.language },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  redirect(`/admin/music?language=${track.language}`);
}
