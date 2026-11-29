"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import type { ContentActionState } from "@/server/admin/content/types";
import { readFormString } from "@/server/admin/content/form-data";
import { auditAdminMutation, beginAdminMutation } from "@/server/admin/content/mutation-context";
import { connectDB } from "@/server/db/connection";
import { MediaAsset } from "@/server/db/models";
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
