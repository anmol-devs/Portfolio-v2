"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import {
  parseAboutForm,
  parseExperienceForm,
  parseProjectForm,
  parseSettingsForm,
  parseSocialLinkForm,
  parseTechStackForm,
  firstIssueMessage,
  readFormString,
} from "@/server/admin/content/form-data";
import { auditAdminMutation, beginAdminMutation } from "@/server/admin/content/mutation-context";
import { normalizeOrderUpdates, parseDateInput, planOrderMove } from "@/server/admin/content/schemas";
import type { ContentActionState } from "@/server/admin/content/types";
import { connectDB } from "@/server/db/connection";
import { AboutPage, Experience, MediaAsset, Project, SiteSettings, SocialLink, TechStackItem } from "@/server/db/models";
import { invalidatePortfolioContent } from "@/server/portfolio/invalidate";

function errorState(message: string, fieldError?: string): ContentActionState {
  return { status: "error", message, fieldError };
}

function duplicateKey(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

async function normalizeProjectOrder() {
  const entries = await Project.find().sort({ order: 1, createdAt: 1 }).select({ order: 1 }).lean();
  const updates = normalizeOrderUpdates(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await Project.bulkWrite(updates.map((update) => ({ updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } } })));
  }
}

async function normalizeExperienceOrder() {
  const entries = await Experience.find().sort({ order: 1, createdAt: 1 }).select({ order: 1 }).lean();
  const updates = normalizeOrderUpdates(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await Experience.bulkWrite(updates.map((update) => ({ updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } } })));
  }
}

async function normalizeSocialLinkOrder() {
  const entries = await SocialLink.find().sort({ order: 1, createdAt: 1 }).select({ order: 1 }).lean();
  const updates = normalizeOrderUpdates(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await SocialLink.bulkWrite(updates.map((update) => ({ updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } } })));
  }
}

async function normalizeTechStackOrder() {
  const entries = await TechStackItem.find().sort({ order: 1, createdAt: 1 }).select({ order: 1 }).lean();
  const updates = normalizeOrderUpdates(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await TechStackItem.bulkWrite(updates.map((update) => ({ updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } } })));
  }
}

async function validateProjectCover(coverMediaId: string, status: "draft" | "published" | "archived") {
  if (!coverMediaId) {
    return status === "published"
      ? { ok: false as const, message: "Choose a cover image before publishing." }
      : { ok: true as const, value: undefined };
  }
  if (!isValidObjectId(coverMediaId)) return { ok: false as const, message: "Choose a valid cover image." };
  const media = await MediaAsset.findOne({ _id: coverMediaId, kind: "image", status: "active" }).select({ _id: 1 }).lean();
  return media
    ? { ok: true as const, value: media._id }
    : { ok: false as const, message: "The selected cover image is unavailable." };
}

async function validateCaseStudyGallery(mediaIds: string[], status: "draft" | "published" | "archived") {
  const uniqueIds = [...new Set(mediaIds)];
  if (uniqueIds.length === 0) {
    return status === "published"
      ? { ok: false as const, message: "Choose two case-study images before publishing." }
      : { ok: true as const, value: [] };
  }
  if (uniqueIds.length !== 2 || uniqueIds.some((id) => !isValidObjectId(id))) {
    return { ok: false as const, message: "Choose two valid case-study images." };
  }
  const media = await MediaAsset.find({ _id: { $in: uniqueIds }, kind: "image", status: "active" }).select({ _id: 1 }).lean();
  if (media.length !== 2) return { ok: false as const, message: "One or more case-study images are unavailable." };
  return { ok: true as const, value: media.map((asset) => asset._id) };
}

export async function updateSettingsAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);

  const parsed = parseSettingsForm(formData);
  if (!parsed.success) return errorState("Review the highlighted values.", firstIssueMessage(parsed));

  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" });
  if (!settings) return errorState("Site settings are not configured.");

  settings.ownerName = parsed.data.ownerName;
  settings.professionalTitle = parsed.data.professionalTitle;
  settings.location = parsed.data.location;
  settings.availability.label = parsed.data.availabilityLabel;
  settings.availability.isAvailable = parsed.data.isAvailable;
  settings.hero.tagline = parsed.data.heroTagline;
  settings.hero.focus = parsed.data.heroFocus;
  settings.hero.rotatingRoles = parsed.data.heroRotatingRoles;
  settings.hero.hireLabel = parsed.data.hireLabel;
  settings.contact.email = parsed.data.contactEmail;
  settings.contact.phone = parsed.data.contactPhone || undefined;
  settings.contact.availabilityNote = parsed.data.availabilityNote;
  settings.contact.responseTimeNote = parsed.data.responseTimeNote;
  settings.seo.title = parsed.data.seoTitle;
  settings.seo.description = parsed.data.seoDescription;
  settings.seo.canonicalBaseUrl = parsed.data.canonicalBaseUrl;
  settings.sectionCopy.techStackTitle = parsed.data.techStackTitle;
  settings.sectionCopy.projectsTitle = parsed.data.projectsTitle;
  settings.sectionCopy.experienceTitle = parsed.data.experienceTitle;
  settings.sectionCopy.githubTitle = parsed.data.githubTitle;
  settings.sectionCopy.musicTitle = parsed.data.musicTitle;
  settings.sectionCopy.musicIntro = parsed.data.musicIntro;
  settings.sectionCopy.contactTitle = parsed.data.contactTitle;
  settings.sectionCopy.contactCta = parsed.data.contactCta;
  settings.sectionCopy.footerNote = parsed.data.footerNote;

  try {
    await settings.save();
  } catch {
    return errorState("Could not save site settings. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.settings.updated",
    targetType: "SiteSettings",
    targetId: settings._id.toString(),
  });
  invalidatePortfolioContent(["site"]);
  return { status: "success", message: "Site settings saved. Public pages will refresh from the new tag." };
}

export async function updateAboutAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);

  const parsed = parseAboutForm(formData);
  if (!parsed.success) return errorState("Review the highlighted values.", firstIssueMessage(parsed));

  await connectDB();
  const about = await AboutPage.findOne({ key: "about" });
  if (!about) return errorState("About page content is not configured.");

  about.headline = parsed.data.headline;
  about.introduction = parsed.data.introduction;
  about.paragraphs = parsed.data.paragraphs;
  about.education.degree = parsed.data.educationDegree;
  about.education.institution = parsed.data.educationInstitution;
  about.education.detail = parsed.data.educationDetail;
  about.education.period = parsed.data.educationPeriod;
  about.currentFocus = parsed.data.currentFocus;
  about.principles = parsed.data.principleTitles.map((title, index) => ({
    title,
    description: parsed.data.principleDescriptions[index],
  }));

  try {
    await about.save();
  } catch {
    return errorState("Could not save the About page. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.about.updated",
    targetType: "AboutPage",
    targetId: about._id.toString(),
  });
  invalidatePortfolioContent(["about"]);
  return { status: "success", message: "About page saved." };
}

export async function createProjectAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseProjectForm(formData);
  if (!parsed.success) return errorState("Review the project values.", firstIssueMessage(parsed));

  await connectDB();
  const cover = await validateProjectCover(parsed.data.coverMediaId, parsed.data.status);
  if (!cover.ok) return errorState(cover.message, cover.message);
  const gallery = await validateCaseStudyGallery(parsed.data.caseStudyGalleryMediaIds, parsed.data.status);
  if (!gallery.ok) return errorState(gallery.message, gallery.message);
  const last = await Project.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  const { caseStudyTagline, caseStudyParagraphs, caseStudyImageCaptions, caseStudyGalleryMediaIds, ...projectFields } = parsed.data;
  void caseStudyGalleryMediaIds;

  let project;
  try {
    project = await Project.create({
      ...projectFields,
      caseStudy: {
        tagline: caseStudyTagline || undefined,
        paragraphs: caseStudyParagraphs,
        imageCaptions: caseStudyImageCaptions,
        galleryMediaIds: gallery.value,
      },
      coverMediaId: cover.value,
      order: (last?.order ?? -1) + 1,
      publishedAt: parsed.data.status === "published" ? new Date() : undefined,
    });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That slug is already in use.", "Choose a unique project slug.");
    return errorState("Could not create the project. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.project.created",
    targetType: "Project",
    targetId: project._id.toString(),
    metadata: { slug: project.slug },
  });
  invalidatePortfolioContent(["projects"]);
  revalidatePath("/admin/projects");
  redirect(`/admin/projects/${project._id.toString()}/edit`);
}

export async function updateProjectAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "projectId");
  if (!isValidObjectId(id)) return errorState("Project not found.");
  const parsed = parseProjectForm(formData);
  if (!parsed.success) return errorState("Review the project values.", firstIssueMessage(parsed));

  await connectDB();
  const project = await Project.findById(id);
  if (!project) return errorState("Project not found.");
  const cover = await validateProjectCover(parsed.data.coverMediaId, parsed.data.status);
  if (!cover.ok) return errorState(cover.message, cover.message);
  const gallery = await validateCaseStudyGallery(parsed.data.caseStudyGalleryMediaIds, parsed.data.status);
  if (!gallery.ok) return errorState(gallery.message, gallery.message);

  project.slug = parsed.data.slug;
  project.title = parsed.data.title;
  project.summary = parsed.data.summary;
  project.category = parsed.data.category;
  project.caseStudy = {
    tagline: parsed.data.caseStudyTagline || undefined,
    paragraphs: parsed.data.caseStudyParagraphs,
    imageCaptions: parsed.data.caseStudyImageCaptions,
    galleryMediaIds: gallery.value,
  };
  project.features = parsed.data.features;
  project.technologies = parsed.data.technologies;
  project.liveUrl = parsed.data.liveUrl;
  project.githubUrl = parsed.data.githubUrl;
  project.status = parsed.data.status;
  project.launchStatus = parsed.data.launchStatus;
  project.coverMediaId = cover.value;
  project.isFeatured = parsed.data.isFeatured;
  if (project.status === "published" && !project.publishedAt) project.publishedAt = new Date();

  try {
    await project.save();
  } catch (error) {
    if (duplicateKey(error)) return errorState("That slug is already in use.", "Choose a unique project slug.");
    return errorState("Could not save the project. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.project.updated",
    targetType: "Project",
    targetId: project._id.toString(),
    metadata: { slug: project.slug, status: project.status },
  });
  invalidatePortfolioContent(["projects"]);
  revalidatePath("/admin/projects");
  return { status: "success", message: "Project saved." };
}

export async function moveProjectAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "projectId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const projects = await Project.find().select({ order: 1 }).lean();
  const ordered = projects.map((project) => ({ id: project._id.toString(), order: project.order }));
  const changes = planOrderMove(ordered, id, direction);
  if (changes.length === 0) redirect("/admin/projects");

  await Project.bulkWrite(
    changes.map((change) => ({
      updateOne: { filter: { _id: change.id }, update: { $set: { order: change.order } } },
    })),
  );
  await normalizeProjectOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.project.reordered",
    targetType: "Project",
    targetId: id,
    metadata: { direction },
  });
  invalidatePortfolioContent(["projects"]);
  revalidatePath("/admin/projects");
  redirect("/admin/projects");
}

export async function deleteProjectAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "projectId");
  if (!isValidObjectId(id)) throw new Error("Project not found.");

  await connectDB();
  const project = await Project.findByIdAndDelete(id);
  if (!project) throw new Error("Project not found.");
  await normalizeProjectOrder();

  await auditAdminMutation(mutation.context, {
    action: "content.project.deleted",
    targetType: "Project",
    targetId: id,
    metadata: { slug: project.slug },
  });
  invalidatePortfolioContent(["projects"]);
  revalidatePath("/admin/projects");
  redirect("/admin/projects");
}

export async function createExperienceAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseExperienceForm(formData);
  if (!parsed.success) return errorState("Review the experience values.", firstIssueMessage(parsed));

  await connectDB();
  const last = await Experience.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  let experience;
  try {
    experience = await Experience.create({
      ...parsed.data,
      startDate: parseDateInput(parsed.data.startDate),
      endDate: parsed.data.isCurrent ? undefined : parseDateInput(parsed.data.endDate),
      order: (last?.order ?? -1) + 1,
    });
  } catch {
    return errorState("Could not create the experience entry. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.experience.created",
    targetType: "Experience",
    targetId: experience._id.toString(),
    metadata: { company: experience.company, role: experience.role },
  });
  invalidatePortfolioContent(["experience"]);
  revalidatePath("/admin/experience");
  redirect(`/admin/experience/${experience._id.toString()}/edit`);
}

export async function updateExperienceAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "experienceId");
  if (!isValidObjectId(id)) return errorState("Experience entry not found.");
  const parsed = parseExperienceForm(formData);
  if (!parsed.success) return errorState("Review the experience values.", firstIssueMessage(parsed));

  await connectDB();
  const experience = await Experience.findById(id);
  if (!experience) return errorState("Experience entry not found.");

  experience.company = parsed.data.company;
  experience.role = parsed.data.role;
  experience.startDate = parseDateInput(parsed.data.startDate)!;
  experience.isCurrent = parsed.data.isCurrent;
  experience.endDate = parsed.data.isCurrent ? undefined : parseDateInput(parsed.data.endDate);
  experience.location = parsed.data.location;
  experience.description = parsed.data.description;
  experience.contributions = parsed.data.contributions;
  experience.technologies = parsed.data.technologies;
  experience.isVisible = parsed.data.isVisible;

  try {
    await experience.save();
  } catch {
    return errorState("Could not save the experience entry. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.experience.updated",
    targetType: "Experience",
    targetId: experience._id.toString(),
    metadata: { company: experience.company, role: experience.role, isVisible: experience.isVisible },
  });
  invalidatePortfolioContent(["experience"]);
  revalidatePath("/admin/experience");
  return { status: "success", message: "Experience entry saved." };
}

export async function moveExperienceAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "experienceId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const entries = await Experience.find().select({ order: 1 }).lean();
  const changes = planOrderMove(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })), id, direction);
  if (changes.length === 0) redirect("/admin/experience");

  await Experience.bulkWrite(
    changes.map((change) => ({ updateOne: { filter: { _id: change.id }, update: { $set: { order: change.order } } } })),
  );
  await normalizeExperienceOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.experience.reordered",
    targetType: "Experience",
    targetId: id,
    metadata: { direction },
  });
  invalidatePortfolioContent(["experience"]);
  revalidatePath("/admin/experience");
  redirect("/admin/experience");
}

export async function deleteExperienceAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "experienceId");
  if (!isValidObjectId(id)) throw new Error("Experience entry not found.");

  await connectDB();
  const experience = await Experience.findByIdAndDelete(id);
  if (!experience) throw new Error("Experience entry not found.");
  await normalizeExperienceOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.experience.deleted",
    targetType: "Experience",
    targetId: id,
    metadata: { company: experience.company, role: experience.role },
  });
  invalidatePortfolioContent(["experience"]);
  revalidatePath("/admin/experience");
  redirect("/admin/experience");
}

export async function createSocialLinkAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseSocialLinkForm(formData);
  if (!parsed.success) return errorState("Review the social link values.", firstIssueMessage(parsed));

  await connectDB();
  const last = await SocialLink.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  let social;
  try {
    social = await SocialLink.create({ ...parsed.data, order: (last?.order ?? -1) + 1 });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That social platform already exists.", "Choose a different platform.");
    return errorState("Could not create the social link. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.social-link.created",
    targetType: "SocialLink",
    targetId: social._id.toString(),
    metadata: { platform: social.platform },
  });
  invalidatePortfolioContent(["social"]);
  revalidatePath("/admin/social-links");
  redirect(`/admin/social-links/${social._id.toString()}/edit`);
}

export async function updateSocialLinkAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "socialLinkId");
  if (!isValidObjectId(id)) return errorState("Social link not found.");
  const parsed = parseSocialLinkForm(formData);
  if (!parsed.success) return errorState("Review the social link values.", firstIssueMessage(parsed));

  await connectDB();
  const social = await SocialLink.findById(id);
  if (!social) return errorState("Social link not found.");
  social.platform = parsed.data.platform;
  social.url = parsed.data.url;
  social.isActive = parsed.data.isActive;

  try {
    await social.save();
  } catch (error) {
    if (duplicateKey(error)) return errorState("That social platform already exists.", "Choose a different platform.");
    return errorState("Could not save the social link. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.social-link.updated",
    targetType: "SocialLink",
    targetId: social._id.toString(),
    metadata: { platform: social.platform, isActive: social.isActive },
  });
  invalidatePortfolioContent(["social"]);
  revalidatePath("/admin/social-links");
  return { status: "success", message: "Social link saved." };
}

export async function moveSocialLinkAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "socialLinkId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const links = await SocialLink.find().select({ order: 1 }).lean();
  const changes = planOrderMove(links.map((link) => ({ id: link._id.toString(), order: link.order })), id, direction);
  if (changes.length === 0) redirect("/admin/social-links");

  await SocialLink.bulkWrite(
    changes.map((change) => ({ updateOne: { filter: { _id: change.id }, update: { $set: { order: change.order } } } })),
  );
  await normalizeSocialLinkOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.social-link.reordered",
    targetType: "SocialLink",
    targetId: id,
    metadata: { direction },
  });
  invalidatePortfolioContent(["social"]);
  revalidatePath("/admin/social-links");
  redirect("/admin/social-links");
}

export async function deleteSocialLinkAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "socialLinkId");
  if (!isValidObjectId(id)) throw new Error("Social link not found.");

  await connectDB();
  const social = await SocialLink.findByIdAndDelete(id);
  if (!social) throw new Error("Social link not found.");
  await normalizeSocialLinkOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.social-link.deleted",
    targetType: "SocialLink",
    targetId: id,
    metadata: { platform: social.platform },
  });
  invalidatePortfolioContent(["social"]);
  revalidatePath("/admin/social-links");
  redirect("/admin/social-links");
}

export async function createTechStackAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseTechStackForm(formData);
  if (!parsed.success) return errorState("Review the technology values.", firstIssueMessage(parsed));

  await connectDB();
  const last = await TechStackItem.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  let item;
  try {
    item = await TechStackItem.create({ ...parsed.data, order: (last?.order ?? -1) + 1 });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That technology already exists.", "Choose a unique label.");
    return errorState("Could not create the technology. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.tech-stack.created",
    targetType: "TechStackItem",
    targetId: item._id.toString(),
    metadata: { label: item.label, iconKey: item.iconKey },
  });
  invalidatePortfolioContent(["tech-stack"]);
  revalidatePath("/admin/tech-stack");
  redirect(`/admin/tech-stack/${item._id.toString()}/edit`);
}

export async function updateTechStackAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "techStackId");
  if (!isValidObjectId(id)) return errorState("Technology not found.");
  const parsed = parseTechStackForm(formData);
  if (!parsed.success) return errorState("Review the technology values.", firstIssueMessage(parsed));

  await connectDB();
  const item = await TechStackItem.findById(id);
  if (!item) return errorState("Technology not found.");
  item.label = parsed.data.label;
  item.iconKey = parsed.data.iconKey;
  item.isVisible = parsed.data.isVisible;

  try {
    await item.save();
  } catch (error) {
    if (duplicateKey(error)) return errorState("That technology already exists.", "Choose a unique label.");
    return errorState("Could not save the technology. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.tech-stack.updated",
    targetType: "TechStackItem",
    targetId: item._id.toString(),
    metadata: { label: item.label, iconKey: item.iconKey, isVisible: item.isVisible },
  });
  invalidatePortfolioContent(["tech-stack"]);
  revalidatePath("/admin/tech-stack");
  return { status: "success", message: "Technology saved." };
}

export async function moveTechStackAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "techStackId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const entries = await TechStackItem.find().select({ order: 1 }).lean();
  const changes = planOrderMove(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })), id, direction);
  if (changes.length === 0) redirect("/admin/tech-stack");

  await TechStackItem.bulkWrite(
    changes.map((change) => ({ updateOne: { filter: { _id: change.id }, update: { $set: { order: change.order } } } })),
  );
  await normalizeTechStackOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.tech-stack.reordered",
    targetType: "TechStackItem",
    targetId: id,
    metadata: { direction },
  });
  invalidatePortfolioContent(["tech-stack"]);
  revalidatePath("/admin/tech-stack");
  redirect("/admin/tech-stack");
}

export async function deleteTechStackAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "techStackId");
  if (!isValidObjectId(id)) throw new Error("Technology not found.");

  await connectDB();
  const item = await TechStackItem.findByIdAndDelete(id);
  if (!item) throw new Error("Technology not found.");
  await normalizeTechStackOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.tech-stack.deleted",
    targetType: "TechStackItem",
    targetId: id,
    metadata: { label: item.label },
  });
  invalidatePortfolioContent(["tech-stack"]);
  revalidatePath("/admin/tech-stack");
  redirect("/admin/tech-stack");
}
