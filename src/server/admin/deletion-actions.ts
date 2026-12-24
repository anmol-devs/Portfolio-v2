"use server";

import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import { auditAdminMutation, beginAdminMutation } from "@/server/admin/content/mutation-context";
import { readFormString } from "@/server/admin/content/form-data";
import {
  createDeleteApprovalPayload,
  createDeleteApprovalToken,
  DELETE_ENTITY_TYPES,
  verifyDeleteApprovalToken,
  type DeleteEntityType,
} from "@/server/admin/deletion-token";
import { connectDB } from "@/server/db/connection";
import {
  ContactMessage,
  Experience,
  MediaAsset,
  MusicLanguage,
  MusicTrack,
  Project,
  SocialLink,
  Testimonial,
} from "@/server/db/models";
import { getMediaReferences } from "@/server/media/references";
import { invalidatePortfolioContent } from "@/server/portfolio/invalidate";

export type DeleteApprovalState = {
  status: "idle" | "error" | "success";
  message?: string;
  token?: string;
  entityTitle?: string;
  expiresAt?: number;
};

type DeleteTarget = {
  title: string;
  version: string;
};

function isEntityType(value: string): value is DeleteEntityType {
  return (DELETE_ENTITY_TYPES as readonly string[]).includes(value);
}

function versionOf(value: unknown) {
  return new Date(value as Date | string).toISOString();
}

async function loadTarget(type: DeleteEntityType, id: string): Promise<DeleteTarget | null> {
  if (!isValidObjectId(id)) return null;
  switch (type) {
    case "project": {
      const item = await Project.findById(id).select({ title: 1, updatedAt: 1 }).lean();
      return item ? { title: item.title, version: versionOf(item.updatedAt) } : null;
    }
    case "experience": {
      const item = await Experience.findById(id).select({ role: 1, updatedAt: 1 }).lean();
      return item ? { title: item.role, version: versionOf(item.updatedAt) } : null;
    }
    case "music-track": {
      const item = await MusicTrack.findById(id).select({ title: 1, updatedAt: 1 }).lean();
      return item ? { title: item.title, version: versionOf(item.updatedAt) } : null;
    }
    case "music-language": {
      const item = await MusicLanguage.findById(id).select({ label: 1, updatedAt: 1 }).lean();
      return item ? { title: item.label, version: versionOf(item.updatedAt) } : null;
    }
    case "social-link": {
      const item = await SocialLink.findById(id).select({ platform: 1, label: 1, updatedAt: 1 }).lean();
      return item ? { title: item.label || item.platform, version: versionOf(item.updatedAt) } : null;
    }
    case "inquiry": {
      const item = await ContactMessage.findById(id).select({ name: 1, updatedAt: 1 }).lean();
      return item ? { title: item.name, version: versionOf(item.updatedAt) } : null;
    }
    case "media": {
      const item = await MediaAsset.findById(id).select({ fileName: 1, updatedAt: 1 }).lean();
      return item ? { title: item.fileName, version: versionOf(item.updatedAt) } : null;
    }
    case "testimonial": {
      const item = await Testimonial.findById(id).select({ authorName: 1, updatedAt: 1 }).lean();
      return item ? { title: item.authorName, version: versionOf(item.updatedAt) } : null;
    }
  }
}

async function normalizeProjects() {
  const items = await Project.find().sort({ order: 1, publishedAt: -1 }).select({ _id: 1 }).lean();
  if (items.length === 0) return;
  await Project.bulkWrite(items.map((item, index) => ({
    updateOne: { filter: { _id: item._id }, update: { $set: { order: index } } },
  })));
}

async function normalizeExperiences() {
  const items = await Experience.find().sort({ order: 1, startDate: -1 }).select({ _id: 1 }).lean();
  if (items.length === 0) return;
  await Experience.bulkWrite(items.map((item, index) => ({
    updateOne: { filter: { _id: item._id }, update: { $set: { order: index } } },
  })));
}

async function normalizeSocialLinks() {
  const items = await SocialLink.find().sort({ order: 1 }).select({ _id: 1 }).lean();
  if (items.length === 0) return;
  await SocialLink.bulkWrite(items.map((item, index) => ({
    updateOne: { filter: { _id: item._id }, update: { $set: { order: index } } },
  })));
}

async function normalizeMusicLanguages() {
  const items = await MusicLanguage.find().sort({ order: 1 }).select({ _id: 1 }).lean();
  if (items.length === 0) return;
  await MusicLanguage.bulkWrite(items.map((item, index) => ({
    updateOne: { filter: { _id: item._id }, update: { $set: { order: index } } },
  })));
}

async function normalizeMusicTracks(language: string) {
  const items = await MusicTrack.find({ language }).sort({ order: 1, createdAt: 1 }).select({ _id: 1 }).lean();
  if (items.length === 0) return;
  await MusicTrack.bulkWrite(items.map((item, index) => ({
    updateOne: { filter: { _id: item._id }, update: { $set: { order: index } } },
  })));
}

async function normalizeTestimonials() {
  const items = await Testimonial.find().sort({ order: 1, createdAt: 1 }).select({ _id: 1 }).lean();
  if (items.length === 0) return;
  await Testimonial.bulkWrite(items.map((item, index) => ({
    updateOne: { filter: { _id: item._id }, update: { $set: { order: index } } },
  })));
}

export async function requestDeletionApprovalAction(formData: FormData): Promise<DeleteApprovalState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return { status: "error", message: mutation.message };

  const type = readFormString(formData, "entityType");
  const id = readFormString(formData, "entityId");
  if (!isEntityType(type) || !isValidObjectId(id)) return { status: "error", message: "Record not found." };

  await connectDB();
  const target = await loadTarget(type, id);
  if (!target) return { status: "error", message: "This record no longer exists." };

  const payload = createDeleteApprovalPayload({
    type,
    id,
    version: target.version,
    title: target.title,
    actorId: mutation.context.session.user.id,
  });
  return {
    status: "success",
    token: createDeleteApprovalToken(payload),
    entityTitle: target.title,
    expiresAt: payload.exp,
  };
}

export async function confirmDeletionAction(formData: FormData): Promise<DeleteApprovalState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return { status: "error", message: mutation.message };

  const type = readFormString(formData, "entityType");
  const id = readFormString(formData, "entityId");
  const token = readFormString(formData, "approvalToken");
  const confirmation = readFormString(formData, "confirmation");
  if (!isEntityType(type) || !isValidObjectId(id) || !token) {
    return { status: "error", message: "Deletion approval is missing or invalid." };
  }

  await connectDB();
  const target = await loadTarget(type, id);
  if (!target) return { status: "error", message: "This record no longer exists." };
  if (confirmation !== target.title) {
    return { status: "error", message: "Type the exact record title to confirm deletion." };
  }

  const verified = verifyDeleteApprovalToken(token, {
    type,
    id,
    version: target.version,
    title: target.title,
    actorId: mutation.context.session.user.id,
  });
  if (!verified.ok) {
    return {
      status: "error",
      message: verified.reason === "expired"
        ? "This deletion approval expired. Start the review again."
        : "This deletion approval is invalid or the record changed. Start the review again.",
    };
  }

  let action = "content.deleted";
  const targetTypeMap: Record<DeleteEntityType, string> = {
    project: "Project",
    experience: "Experience",
    "music-track": "MusicTrack",
    "music-language": "MusicLanguage",
    "social-link": "SocialLink",
    inquiry: "ContactMessage",
    media: "MediaAsset",
    testimonial: "Testimonial",
  };

  switch (type) {
    case "project": {
      const deleted = await Project.findByIdAndDelete(id).lean();
      if (!deleted) return { status: "error", message: "This project no longer exists." };
      await normalizeProjects();
      action = "content.project.deleted";
      invalidatePortfolioContent(["projects"]);
      revalidatePath("/admin/projects");
      revalidatePath("/admin");
      break;
    }
    case "experience": {
      const deleted = await Experience.findByIdAndDelete(id).lean();
      if (!deleted) return { status: "error", message: "This experience entry no longer exists." };
      await normalizeExperiences();
      action = "content.experience.deleted";
      invalidatePortfolioContent(["experience"]);
      revalidatePath("/admin/experience");
      revalidatePath("/admin");
      break;
    }
    case "music-track": {
      const deleted = await MusicTrack.findByIdAndDelete(id).lean();
      if (!deleted) return { status: "error", message: "This track no longer exists." };
      await normalizeMusicTracks(deleted.language);
      action = "content.music.deleted";
      invalidatePortfolioContent(["music"]);
      revalidatePath("/admin/music");
      revalidatePath("/admin");
      break;
    }
    case "music-language": {
      const language = await MusicLanguage.findById(id).lean();
      if (!language) return { status: "error", message: "This language no longer exists." };
      const trackCount = await MusicTrack.countDocuments({ language: language.key });
      if (trackCount > 0) {
        return { status: "error", message: "Move or delete this language's tracks before deleting it." };
      }
      await MusicLanguage.findByIdAndDelete(id);
      await normalizeMusicLanguages();
      action = "content.music-language.deleted";
      invalidatePortfolioContent(["music"]);
      revalidatePath("/admin/music");
      break;
    }
    case "social-link": {
      const deleted = await SocialLink.findByIdAndDelete(id).lean();
      if (!deleted) return { status: "error", message: "This link no longer exists." };
      await normalizeSocialLinks();
      action = "content.social-link.deleted";
      invalidatePortfolioContent(["social"]);
      revalidatePath("/admin/settings");
      break;
    }
    case "inquiry": {
      const deleted = await ContactMessage.findByIdAndDelete(id).lean();
      if (!deleted) return { status: "error", message: "This inquiry no longer exists." };
      action = "content.inquiry.deleted";
      revalidatePath("/admin/inquiries");
      revalidatePath("/admin");
      revalidatePath("/admin/analytics");
      break;
    }
    case "media": {
      const references = await getMediaReferences(id);
      if (references.length > 0) {
        return { status: "error", message: `This media is still referenced by: ${references.join(", ")}.` };
      }
      const media = await MediaAsset.findById(id);
      if (!media) return { status: "error", message: "This media asset no longer exists." };
      media.status = "trash";
      media.deletedAt = new Date();
      await media.save();
      action = "content.media.trashed";
      invalidatePortfolioContent(["media"]);
      revalidatePath("/admin/media");
      break;
    }
    case "testimonial": {
      const deleted = await Testimonial.findByIdAndDelete(id).lean();
      if (!deleted) return { status: "error", message: "This testimonial no longer exists." };
      await normalizeTestimonials();
      action = "content.testimonial.deleted";
      invalidatePortfolioContent(["testimonials"]);
      revalidatePath("/admin/testimonials");
      revalidatePath("/admin");
      break;
    }
  }

  await auditAdminMutation(mutation.context, {
    action,
    targetType: targetTypeMap[type],
    targetId: id,
    metadata: { title: target.title },
  });

  return { status: "success", message: type === "media" ? "Media moved to trash." : "Deleted permanently." };
}
