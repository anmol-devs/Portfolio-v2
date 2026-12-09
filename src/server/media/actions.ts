"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { del, head } from "@vercel/blob";
import { getBlobToken, getServerEnv, isBlobConfigured } from "@/lib/env.server";
import type { ContentActionState } from "@/server/admin/content/types";
import { readFormString } from "@/server/admin/content/form-data";
import { auditAdminMutation, beginAdminMutation } from "@/server/admin/content/mutation-context";
import { connectDB } from "@/server/db/connection";
import { MediaAsset } from "@/server/db/models";
import { isAllowedAudioStorageKey } from "@/server/media/audio";
import { inspectAudioFile, isAllowedAudioMimeType, MAX_AUDIO_BYTES } from "@/server/media/audio-file";
import { getMediaReferences } from "@/server/media/references";
import { invalidatePortfolioContent } from "@/server/portfolio/invalidate";

function errorState(message: string): ContentActionState {
  return { status: "error", message };
}

export async function updateMediaAltAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "mediaId");
  const altText = readFormString(formData, "altText");
  if (!isValidObjectId(id)) return errorState("Media asset not found.");
  if (altText.length > 300) return errorState("Alt text must be 300 characters or fewer.");

  await connectDB();
  const media = await MediaAsset.findById(id);
  if (!media) return errorState("Media asset not found.");
  if (media.kind === "image" && !altText) return errorState("Image media requires descriptive alt text.");

  media.altText = altText || undefined;
  try {
    await media.save();
  } catch {
    return errorState("Could not save the media details.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.media.alt-text-updated",
    targetType: "MediaAsset",
    targetId: id,
  });
  invalidatePortfolioContent(["media"]);
  revalidatePath("/admin/media");
  return { status: "success", message: "Alt text saved." };
}

export async function registerAudioMediaAction(input: {
  storageKey: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
}): Promise<{ status: "success" | "error"; message: string; media?: { id: string; url: string } }> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return { status: "error", message: mutation.message };
  if (!isBlobConfigured()) return { status: "error", message: "Media storage is not configured yet." };

  const env = getServerEnv();
  const token = getBlobToken()!;
  const storageKey = input.storageKey.trim();
  if (!isAllowedAudioStorageKey(storageKey, env.MONGODB_DB_NAME)) {
    return { status: "error", message: "The uploaded audio path is invalid." };
  }
  if (!isAllowedAudioMimeType(input.mimeType)) {
    return { status: "error", message: "Only MP3 and M4A audio files are allowed." };
  }
  if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes < 1 || input.sizeBytes > MAX_AUDIO_BYTES) {
    return { status: "error", message: "Audio files must be 25 MB or smaller." };
  }

  let blob;
  try {
    blob = await head(storageKey, { token });
  } catch {
    return { status: "error", message: "The uploaded audio could not be verified." };
  }
  if (blob.pathname !== storageKey || blob.size !== input.sizeBytes || blob.size > MAX_AUDIO_BYTES) {
    return { status: "error", message: "The uploaded audio metadata did not match the file." };
  }
  if (!isAllowedAudioMimeType(blob.contentType)) {
    return { status: "error", message: "The uploaded file is not a supported audio format." };
  }

  let buffer: Buffer;
  try {
    const response = await fetch(blob.url, { cache: "no-store" });
    if (!response.ok) throw new Error("Audio download failed");
    buffer = Buffer.from(await response.arrayBuffer());
  } catch {
    return { status: "error", message: "The uploaded audio could not be read for validation." };
  }

  let inspection;
  try {
    inspection = await inspectAudioFile({ buffer, fileName: input.fileName });
  } catch (error) {
    await del(blob.url, { token }).catch(() => undefined);
    return { status: "error", message: error instanceof Error ? error.message : "The audio file is invalid." };
  }

  await connectDB();
  const duplicate = await MediaAsset.findOne({ kind: "audio", status: "active", checksum: inspection.checksum })
    .select({ _id: 1, url: 1 })
    .lean();
  if (duplicate?.url) {
    await del(blob.url, { token }).catch(() => undefined);
    return {
      status: "success",
      message: "That audio already exists in the library. The duplicate upload was discarded.",
      media: { id: duplicate._id.toString(), url: duplicate.url },
    };
  }

  let media;
  try {
    media = await MediaAsset.create({
      kind: "audio",
      provider: "vercel-blob",
      storageKey: blob.pathname,
      url: blob.url,
      fileName: inspection.fileName,
      mimeType: inspection.mimeType,
      sizeBytes: inspection.sizeBytes,
      durationSeconds: inspection.durationSeconds,
      checksum: inspection.checksum,
      status: "active",
      createdBy: mutation.context.session.user.id,
    });
  } catch {
    await del(blob.url, { token }).catch(() => undefined);
    return { status: "error", message: "The audio metadata could not be saved." };
  }

  await auditAdminMutation(mutation.context, {
    action: "content.media.uploaded",
    targetType: "MediaAsset",
    targetId: media._id.toString(),
    metadata: { kind: "audio", mimeType: media.mimeType, sizeBytes: media.sizeBytes, source: "direct-upload" },
  });
  invalidatePortfolioContent(["media"]);
  revalidatePath("/admin/media");
  return {
    status: "success",
    message: inspection.durationSeconds
      ? "Audio uploaded, validated and indexed with its duration."
      : "Audio uploaded and indexed. Duration could not be read automatically.",
    media: { id: media._id.toString(), url: media.url },
  };
}

export async function trashMediaAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "mediaId");
  if (!isValidObjectId(id)) throw new Error("Media asset not found.");

  await connectDB();
  const references = await getMediaReferences(id);
  if (references.length > 0) redirect("/admin/media?error=in-use");

  const media = await MediaAsset.findById(id);
  if (!media) throw new Error("Media asset not found.");
  media.status = "trash";
  media.deletedAt = new Date();
  await media.save();
  await auditAdminMutation(mutation.context, {
    action: "content.media.trashed",
    targetType: "MediaAsset",
    targetId: id,
    metadata: { fileName: media.fileName },
  });
  invalidatePortfolioContent(["media"]);
  revalidatePath("/admin/media");
  redirect("/admin/media?status=trash");
}

export async function restoreMediaAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "mediaId");
  if (!isValidObjectId(id)) throw new Error("Media asset not found.");

  await connectDB();
  const media = await MediaAsset.findById(id);
  if (!media) throw new Error("Media asset not found.");
  media.status = "active";
  media.deletedAt = undefined;
  await media.save();
  await auditAdminMutation(mutation.context, {
    action: "content.media.restored",
    targetType: "MediaAsset",
    targetId: id,
    metadata: { fileName: media.fileName },
  });
  invalidatePortfolioContent(["media"]);
  revalidatePath("/admin/media");
  redirect("/admin/media");
}
