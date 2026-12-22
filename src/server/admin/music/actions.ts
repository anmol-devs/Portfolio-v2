"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import type { ContentActionState } from "@/server/admin/content/types";
import { beginAdminMutation, auditAdminMutation } from "@/server/admin/content/mutation-context";
import { readFormString } from "@/server/admin/content/form-data";
import { isVercelBlobUrl } from "@/lib/blob-url";
import {
  musicTrackFormError,
  normalizeTrackOrder,
  parseMusicLanguageForm,
  parseMusicTrackForm,
  planTrackPosition,
} from "@/server/admin/music/schemas";
import { connectDB } from "@/server/db/connection";
import { MediaAsset, MusicLanguage, MusicTrack } from "@/server/db/models";
import { inspectAudioFile, MAX_AUDIO_BYTES } from "@/server/media/audio-file";
import { readResponseBufferLimited } from "@/server/media/validation";
import { invalidatePortfolioContent } from "@/server/portfolio/invalidate";
import { filterLyricsForDuration, parseLrc, type TimedLyricLine } from "@/lib/lrc";
import { ensureMusicLanguageKey } from "@/server/music/languages";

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

  if (!media.durationSeconds && isVercelBlobUrl(media.url)) {
    try {
      const response = await fetch(media.url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
      if (response.ok) {
        const buffer = await readResponseBufferLimited(response, MAX_AUDIO_BYTES);
        if (buffer) {
          const inspection = await inspectAudioFile({ buffer, fileName: media.fileName });
          if (inspection.durationSeconds) {
            media.durationSeconds = inspection.durationSeconds;
            await media.save();
          }
        }
      }
    } catch {
      // Duration remains optional; the browser can fall back to loaded audio metadata.
    }
  }

  return { ok: true as const, value: { mediaId: media._id, durationSeconds: media.durationSeconds } };
}

function resolveLyrics(input: {
  lyricsRaw: string;
  lyricsFileName: string;
  removeLyrics: boolean;
  durationSeconds?: number;
  existing?: { lyrics?: TimedLyricLine[]; hasLyrics?: boolean; lyricsFileName?: string };
}) {
  if (input.removeLyrics) {
    return { ok: true as const, lyrics: undefined, hasLyrics: false, lyricsFileName: undefined, omitted: 0 };
  }
  const raw = input.lyricsRaw.trim();
  if (!raw) {
    return {
      ok: true as const,
      lyrics: input.existing?.lyrics,
      hasLyrics: Boolean(input.existing?.hasLyrics),
      lyricsFileName: input.existing?.lyricsFileName,
      omitted: 0,
    };
  }
  const parsed = parseLrc(raw);
  if (parsed.length === 0) {
    return { ok: false as const, message: "The uploaded LRC file does not contain any timed lyric lines." };
  }
  const filtered = filterLyricsForDuration(parsed, input.durationSeconds);
  if (filtered.lines.length === 0) {
    return { ok: false as const, message: "No lyric lines fall within the uploaded audio duration." };
  }
  return {
    ok: true as const,
    lyrics: filtered.lines,
    hasLyrics: true,
    lyricsFileName: input.lyricsFileName.trim().slice(0, 180) || undefined,
    omitted: filtered.omitted,
  };
}

async function normalizeLanguageTrackOrder(language: string) {
  const entries = await MusicTrack.find({ language }).select({ order: 1, createdAt: 1 }).lean();
  const updates = normalizeTrackOrder(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await MusicTrack.bulkWrite(
      updates.map((update) => ({
        updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } },
      })),
    );
  }
}

async function placeTrackAtPosition(language: string, id: string, targetIndex: number) {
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

async function clearOtherDefaults(exceptId?: string) {
  await MusicTrack.updateMany(
    exceptId ? { isDefault: true, _id: { $ne: exceptId } } : { isDefault: true },
    { $set: { isDefault: false } },
  );
}

export async function createMusicTrackAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseMusicTrackForm(formData);
  if (!parsed.success) return errorState("Review the track values.", musicTrackFormError(parsed));
  if (parsed.data.isDefault && !parsed.data.isPublished) {
    return errorState("Publish the track before making it the default.", "Only published tracks can be the default.");
  }

  await connectDB();
  await ensureMusicLanguageKey(parsed.data.language);
  const cover = await validateVisualMedia(parsed.data.coverMediaId);
  if (!cover.ok) return errorState(cover.message, cover.message);
  const audio = await validateAudioMedia(parsed.data.audioMediaId);
  if (!audio.ok) return errorState(audio.message, audio.message);
  const lyrics = resolveLyrics({
    lyricsRaw: parsed.data.lyricsRaw,
    lyricsFileName: parsed.data.lyricsFileName,
    removeLyrics: parsed.data.removeLyrics,
    durationSeconds: audio.value.durationSeconds,
  });
  if (!lyrics.ok) return errorState(lyrics.message, lyrics.message);

  let track;
  try {
    track = await MusicTrack.create({
      title: parsed.data.title,
      artist: parsed.data.artist,
      language: parsed.data.language,
      coverMediaId: cover.value,
      audioMediaId: audio.value.mediaId,
      durationSeconds: audio.value.durationSeconds,
      lyrics: lyrics.lyrics,
      hasLyrics: lyrics.hasLyrics,
      lyricsFileName: lyrics.lyricsFileName,
      order: 9999,
      isPublished: parsed.data.isPublished,
      isDefault: false,
    });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That track already exists in this language.", "Use a unique title and artist.");
    return errorState("Could not create the track. Check the values and try again.");
  }

  if (parsed.data.isDefault) {
    await clearOtherDefaults(track._id.toString());
    await MusicTrack.updateOne({ _id: track._id }, { $set: { isDefault: true } });
  }
  await placeTrackAtPosition(track.language, track._id.toString(), parsed.data.order - 1);
  await auditAdminMutation(mutation.context, {
    action: "content.music.created",
    targetType: "MusicTrack",
    targetId: track._id.toString(),
    metadata: { title: track.title, artist: track.artist, language: track.language, isDefault: Boolean(parsed.data.isDefault) },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  revalidatePath("/admin");
  redirect(`/admin/music/${track._id.toString()}/edit`);
}

export async function updateMusicTrackAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "trackId");
  if (!isValidObjectId(id)) return errorState("Track not found.");
  const parsed = parseMusicTrackForm(formData);
  if (!parsed.success) return errorState("Review the track values.", musicTrackFormError(parsed));
  if (parsed.data.isDefault && !parsed.data.isPublished) {
    return errorState("Publish the track before making it the default.", "Only published tracks can be the default.");
  }

  await connectDB();
  const track = await MusicTrack.findById(id);
  if (!track) return errorState("Track not found.");
  await ensureMusicLanguageKey(parsed.data.language);
  const cover = await validateVisualMedia(parsed.data.coverMediaId);
  if (!cover.ok) return errorState(cover.message, cover.message);
  const audio = await validateAudioMedia(parsed.data.audioMediaId);
  if (!audio.ok) return errorState(audio.message, audio.message);
  const lyrics = resolveLyrics({
    lyricsRaw: parsed.data.lyricsRaw,
    lyricsFileName: parsed.data.lyricsFileName,
    removeLyrics: parsed.data.removeLyrics,
    durationSeconds: audio.value.durationSeconds,
    existing: {
      lyrics: track.lyrics,
      hasLyrics: track.hasLyrics,
      lyricsFileName: track.lyricsFileName,
    },
  });
  if (!lyrics.ok) return errorState(lyrics.message, lyrics.message);

  const previousLanguage = track.language;
  const shouldBeDefault = parsed.data.isDefault && parsed.data.isPublished;
  track.title = parsed.data.title;
  track.artist = parsed.data.artist;
  track.language = parsed.data.language;
  track.coverMediaId = cover.value;
  track.audioMediaId = audio.value.mediaId;
  track.durationSeconds = audio.value.durationSeconds;
  track.isPublished = parsed.data.isPublished;
  track.isDefault = false;
  track.set("lyrics", lyrics.lyrics);
  track.hasLyrics = lyrics.hasLyrics;
  track.set("lyricsFileName", lyrics.lyricsFileName);

  try {
    await track.save();
  } catch (error) {
    if (duplicateKey(error)) return errorState("That track already exists in this language.", "Use a unique title and artist.");
    return errorState("Could not save the track. Check the values and try again.");
  }

  if (shouldBeDefault) {
    await clearOtherDefaults(id);
    await MusicTrack.updateOne({ _id: id }, { $set: { isDefault: true } });
    track.isDefault = true;
  }
  if (previousLanguage !== track.language) await normalizeLanguageTrackOrder(previousLanguage);
  await placeTrackAtPosition(track.language, track._id.toString(), parsed.data.order - 1);
  await auditAdminMutation(mutation.context, {
    action: "content.music.updated",
    targetType: "MusicTrack",
    targetId: track._id.toString(),
    metadata: { title: track.title, artist: track.artist, language: track.language, isPublished: track.isPublished, isDefault: track.isDefault },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  revalidatePath("/admin");
  const warning = lyrics.omitted > 0 ? ` ${lyrics.omitted} lyric line${lyrics.omitted === 1 ? "" : "s"} outside the audio duration were omitted.` : "";
  return { status: "success", message: `Track saved.${warning}` };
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
  if (currentIndex < 0) redirect(`/admin/music?language=${encodeURIComponent(track.language)}`);
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= ordered.length) redirect(`/admin/music?language=${encodeURIComponent(track.language)}`);

  await placeTrackAtPosition(track.language, id, targetIndex);
  await auditAdminMutation(mutation.context, {
    action: "content.music.reordered",
    targetType: "MusicTrack",
    targetId: id,
    metadata: { direction, language: track.language },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  redirect(`/admin/music?language=${encodeURIComponent(track.language)}`);
}

export async function setDefaultMusicTrackAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "trackId");
  if (!isValidObjectId(id)) throw new Error("Track not found.");

  await connectDB();
  const track = await MusicTrack.findById(id);
  if (!track) throw new Error("Track not found.");
  if (!track.isPublished) redirect(`/admin/music?language=${encodeURIComponent(track.language)}&error=default-unpublished`);

  await clearOtherDefaults(id);
  track.isDefault = true;
  await track.save();
  await auditAdminMutation(mutation.context, {
    action: "content.music.default-set",
    targetType: "MusicTrack",
    targetId: id,
    metadata: { title: track.title, language: track.language },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  revalidatePath("/admin");
  redirect(`/admin/music?language=${encodeURIComponent(track.language)}`);
}

export async function createMusicLanguageAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseMusicLanguageForm(formData);
  if (!parsed.success) return errorState("Review the language values.", parsed.error.issues[0]?.message);

  await connectDB();
  const last = await MusicLanguage.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  let language;
  try {
    language = await MusicLanguage.create({
      key: parsed.data.key,
      label: parsed.data.label,
      isVisible: parsed.data.isVisible,
      order: (last?.order ?? -1) + 1,
    });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That language key already exists.", "Choose a unique language key.");
    return errorState("Could not create the language. Try again.");
  }
  await auditAdminMutation(mutation.context, {
    action: "content.music-language.created",
    targetType: "MusicLanguage",
    targetId: language._id.toString(),
    metadata: { key: language.key, label: language.label },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  revalidatePath("/admin/music/languages");
  return { status: "success", message: "Language added." };
}

export async function updateMusicLanguageAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "languageId");
  const label = readFormString(formData, "label");
  const isVisible = readFormString(formData, "isVisible") === "true" || readFormString(formData, "isVisible") === "on";
  if (label.length < 1 || label.length > 80) return errorState("Enter a playlist label between 1 and 80 characters.");
  if (!isValidObjectId(id)) return errorState("Language not found.");

  await connectDB();
  const language = await MusicLanguage.findById(id);
  if (!language) return errorState("Language not found.");
  language.label = label;
  language.isVisible = isVisible;
  await language.save();
  await auditAdminMutation(mutation.context, {
    action: "content.music-language.updated",
    targetType: "MusicLanguage",
    targetId: id,
    metadata: { key: language.key, label: language.label, isVisible: language.isVisible },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  revalidatePath("/admin/music/languages");
  return { status: "success", message: "Language saved." };
}

export async function moveMusicLanguageAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "languageId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const languages = await MusicLanguage.find().sort({ order: 1, createdAt: 1 }).select({ order: 1 }).lean();
  const currentIndex = languages.findIndex((language) => language._id.toString() === id);
  if (currentIndex < 0) redirect("/admin/music/languages");
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= languages.length) redirect("/admin/music/languages");
  const updates = planTrackPosition(
    languages.map((language) => ({ id: language._id.toString(), order: language.order })),
    id,
    targetIndex,
  );
  await MusicLanguage.bulkWrite(updates.map((update) => ({
    updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } },
  })));
  await auditAdminMutation(mutation.context, {
    action: "content.music-language.reordered",
    targetType: "MusicLanguage",
    targetId: id,
    metadata: { direction },
  });
  invalidatePortfolioContent(["music"]);
  revalidatePath("/admin/music");
  revalidatePath("/admin/music/languages");
  redirect("/admin/music/languages");
}
