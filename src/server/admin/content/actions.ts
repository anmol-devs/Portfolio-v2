"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import {
  parseExperienceForm,
  parseHomepageAboutForm,
  parseProjectForm,
  parseSettingsForm,
  parseSocialLinkForm,
  parseTestimonialForm,
  firstIssueMessage,
  readFormString,
} from "@/server/admin/content/form-data";
import { auditAdminMutation, beginAdminMutation } from "@/server/admin/content/mutation-context";
import { homepageSelectionIssue, normalizeOrderUpdates, parseDateInput, planOrderMove } from "@/server/admin/content/schemas";
import type { ContentActionState } from "@/server/admin/content/types";
import { richTextToPlain } from "@/lib/rich-text";
import { connectDB } from "@/server/db/connection";
import { Experience, MediaAsset, Project, SiteSettings, SocialLink, Testimonial } from "@/server/db/models";
import { storeRichTextParagraphs, storeRichTextSpans } from "@/server/db/models/richText";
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

async function normalizeTestimonialOrder() {
  const entries = await Testimonial.find().sort({ order: 1, createdAt: 1 }).select({ order: 1 }).lean();
  const updates = normalizeOrderUpdates(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })));
  if (updates.length > 0) {
    await Testimonial.bulkWrite(updates.map((update) => ({ updateOne: { filter: { _id: update.id }, update: { $set: { order: update.order } } } })));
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
  if (status === "published" && uniqueIds.length !== 2) {
    return { ok: false as const, message: "Choose two case-study images before publishing." };
  }
  if (uniqueIds.length === 0) return { ok: true as const, value: [] };
  if (uniqueIds.length > 2 || uniqueIds.some((id) => !isValidObjectId(id))) {
    return { ok: false as const, message: "Choose valid case-study images." };
  }
  const media = await MediaAsset.find({ _id: { $in: uniqueIds }, kind: "image", status: "active" }).select({ _id: 1 }).lean();
  if (media.length !== uniqueIds.length) return { ok: false as const, message: "One or more case-study images are unavailable." };
  const mediaById = new Map(media.map((asset) => [asset._id.toString(), asset._id]));
  return {
    ok: true as const,
    value: uniqueIds.flatMap((id) => {
      const match = mediaById.get(id);
      return match ? [match] : [];
    }),
  };
}

async function validateTestimonialAvatar(avatarMediaId: string) {
  if (!avatarMediaId) return { ok: true as const, value: undefined };
  if (!isValidObjectId(avatarMediaId)) return { ok: false as const, message: "Choose a valid avatar image." };
  const media = await MediaAsset.findOne({ _id: avatarMediaId, kind: "image", status: "active" }).select({ _id: 1 }).lean();
  return media
    ? { ok: true as const, value: media._id }
    : { ok: false as const, message: "The selected avatar image is unavailable." };
}

export async function updateSettingsAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);

  const parsed = parseSettingsForm(formData);
  if (!parsed.success) return errorState("Review the highlighted values.", firstIssueMessage(parsed));

  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" });
  if (!settings) return errorState("Site settings are not configured.");

  const [artwork, portrait, resume] = await Promise.all([
    parsed.data.heroArtworkMediaId
      ? MediaAsset.findOne({ _id: parsed.data.heroArtworkMediaId, kind: "image", status: "active" }).select({ _id: 1 }).lean()
      : null,
    parsed.data.heroPortraitMediaId
      ? MediaAsset.findOne({ _id: parsed.data.heroPortraitMediaId, kind: "image", status: "active" }).select({ _id: 1 }).lean()
      : null,
    parsed.data.resumeMediaId
      ? MediaAsset.findOne({ _id: parsed.data.resumeMediaId, kind: "document", mimeType: "application/pdf", status: "active" })
          .select({ _id: 1, fileName: 1 })
          .lean()
      : null,
  ]);
  if (parsed.data.heroArtworkMediaId && !artwork) return errorState("The selected hero artwork is unavailable.");
  if (parsed.data.heroPortraitMediaId && !portrait) return errorState("The selected hero portrait is unavailable.");
  if (parsed.data.resumeMediaId && !resume) return errorState("The selected resume PDF is unavailable.");

  const previousResumeId = settings.resume.mediaId?.toString() ?? "";

  settings.ownerName = parsed.data.ownerName;
  settings.professionalTitle = parsed.data.professionalTitle;
  settings.location = parsed.data.location;
  settings.availability.label = parsed.data.availabilityLabel;
  settings.availability.isAvailable = parsed.data.isAvailable;
  settings.hero.tagline = parsed.data.heroTagline;
  settings.hero.focus = parsed.data.heroFocus;
  settings.hero.rotatingRoles = parsed.data.heroRotatingRoles;
  settings.hero.hireLabel = parsed.data.hireLabel;
  settings.hero.artworkMediaId = artwork?._id;
  settings.hero.portraitMediaId = portrait?._id;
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
  settings.sectionCopy.musicIntro = richTextToPlain(parsed.data.musicIntroRich);
  settings.sectionCopy.musicIntroRich = storeRichTextSpans(parsed.data.musicIntroRich);
  settings.sectionCopy.contactTitle = parsed.data.contactTitle;
  settings.sectionCopy.contactCta = parsed.data.contactCta;
  settings.sectionCopy.footerNote = parsed.data.footerNote;
  settings.set("homepageCopy.projectParagraphs", storeRichTextParagraphs(parsed.data.homepageProjectParagraphs));
  settings.resume.mediaId = resume?._id;
  settings.resume.fileName = resume?.fileName;
  if (!resume) {
    settings.resume.lastUpdatedAt = undefined;
  } else if (previousResumeId !== resume._id.toString() || !settings.resume.lastUpdatedAt) {
    settings.resume.lastUpdatedAt = new Date();
  }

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
  invalidatePortfolioContent(["site", "media"]);
  revalidatePath("/admin/settings");
  revalidatePath("/admin", "layout");
  return { status: "success", message: "Site settings saved. Public pages will refresh from the new tag." };
}

export async function updateAboutAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);

  const parsed = parseHomepageAboutForm(formData);
  if (!parsed.success) return errorState("Review the highlighted values.", firstIssueMessage(parsed));

  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" });
  if (!settings) return errorState("Site settings are not configured.");
  settings.sectionCopy.aboutTitle = parsed.data.aboutTitle;
  settings.set("homepageCopy.aboutParagraphs", storeRichTextParagraphs(parsed.data.paragraphsRich));

  try {
    await settings.save();
  } catch {
    return errorState("Could not save the About section. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.homepage-about.updated",
    targetType: "SiteSettings",
    targetId: settings._id.toString(),
  });
  invalidatePortfolioContent(["site"]);
  revalidatePath("/admin/about");
  return { status: "success", message: "Homepage About section saved." };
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
  const featuredCount = parsed.data.isFeatured
    ? await Project.countDocuments({ status: "published", isFeatured: true })
    : 0;
  const selectionIssue = homepageSelectionIssue({
    status: parsed.data.status,
    isFeatured: parsed.data.isFeatured,
    otherFeaturedCount: featuredCount,
  });
  if (selectionIssue) return errorState(selectionIssue, selectionIssue);
  const last = await Project.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  const {
    caseStudyTaglineRich,
    caseStudyParagraphsRich,
    caseStudyImageCaptionsRich,
    caseStudyGalleryMediaIds,
    ...projectFields
  } = parsed.data;
  void caseStudyGalleryMediaIds;
  const tagline = richTextToPlain(caseStudyTaglineRich);
  const paragraphs = caseStudyParagraphsRich.map((paragraph) => richTextToPlain(paragraph));
  const imageCaptions = caseStudyImageCaptionsRich.map((caption) => richTextToPlain(caption));

  let project;
  try {
    project = await Project.create({
      ...projectFields,
      caseStudy: {
        tagline: tagline || undefined,
        taglineRich: storeRichTextSpans(caseStudyTaglineRich),
        paragraphs,
        paragraphsRich: storeRichTextParagraphs(caseStudyParagraphsRich),
        imageCaptions,
        imageCaptionsRich: storeRichTextParagraphs(caseStudyImageCaptionsRich),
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
  const featuredCount = parsed.data.isFeatured
    ? await Project.countDocuments({ status: "published", isFeatured: true, _id: { $ne: id } })
    : 0;
  const selectionIssue = homepageSelectionIssue({
    status: parsed.data.status,
    isFeatured: parsed.data.isFeatured,
    otherFeaturedCount: featuredCount,
  });
  if (selectionIssue) return errorState(selectionIssue, selectionIssue);

  const tagline = richTextToPlain(parsed.data.caseStudyTaglineRich);
  const paragraphs = parsed.data.caseStudyParagraphsRich.map((paragraph) => richTextToPlain(paragraph));
  const imageCaptions = parsed.data.caseStudyImageCaptionsRich.map((caption) => richTextToPlain(caption));

  project.slug = parsed.data.slug;
  project.title = parsed.data.title;
  project.summary = parsed.data.summary;
  project.category = parsed.data.category;
  project.caseStudy = {
    tagline: tagline || undefined,
    taglineRich: storeRichTextSpans(parsed.data.caseStudyTaglineRich),
    paragraphs,
    paragraphsRich: storeRichTextParagraphs(parsed.data.caseStudyParagraphsRich),
    imageCaptions,
    imageCaptionsRich: storeRichTextParagraphs(parsed.data.caseStudyImageCaptionsRich),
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
  revalidatePath("/admin");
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

export async function setProjectHomepageAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "projectId");
  const selected = readFormString(formData, "selected") === "true";
  if (!isValidObjectId(id)) throw new Error("Project not found.");

  await connectDB();
  const project = await Project.findById(id);
  if (!project) throw new Error("Project not found.");
  if (selected) {
    const featuredCount = await Project.countDocuments({ status: "published", isFeatured: true, _id: { $ne: id } });
    const selectionIssue = homepageSelectionIssue({
      status: project.status,
      isFeatured: true,
      otherFeaturedCount: featuredCount,
    });
    if (selectionIssue) {
      redirect(project.status !== "published" ? "/admin/projects?error=homepage-unpublished" : "/admin/projects?error=homepage-full");
    }
  }
  project.isFeatured = selected && project.status === "published";
  await project.save();
  await auditAdminMutation(mutation.context, {
    action: "content.project.homepage-updated",
    targetType: "Project",
    targetId: id,
    metadata: { isFeatured: project.isFeatured },
  });
  invalidatePortfolioContent(["projects"]);
  revalidatePath("/admin/projects");
  revalidatePath("/admin");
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

export async function createTestimonialAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const parsed = parseTestimonialForm(formData);
  if (!parsed.success) return errorState("Review the testimonial values.", firstIssueMessage(parsed));

  await connectDB();
  const avatar = await validateTestimonialAvatar(parsed.data.avatarMediaId);
  if (!avatar.ok) return errorState(avatar.message, avatar.message);
  const last = await Testimonial.findOne().sort({ order: -1 }).select({ order: 1 }).lean();

  let testimonial;
  try {
    testimonial = await Testimonial.create({
      authorName: parsed.data.authorName,
      authorRole: parsed.data.authorRole || undefined,
      authorCompany: parsed.data.authorCompany || undefined,
      quote: richTextToPlain(parsed.data.quoteRich),
      quoteRich: storeRichTextSpans(parsed.data.quoteRich),
      avatarMediaId: avatar.value,
      isVisible: parsed.data.isVisible,
      order: (last?.order ?? -1) + 1,
    });
  } catch {
    return errorState("Could not create the testimonial. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.testimonial.created",
    targetType: "Testimonial",
    targetId: testimonial._id.toString(),
    metadata: { authorName: testimonial.authorName },
  });
  invalidatePortfolioContent(["testimonials"]);
  revalidatePath("/admin/testimonials");
  redirect(`/admin/testimonials/${testimonial._id.toString()}/edit`);
}

export async function updateTestimonialAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return errorState(mutation.message);
  const id = readFormString(formData, "testimonialId");
  if (!isValidObjectId(id)) return errorState("Testimonial not found.");
  const parsed = parseTestimonialForm(formData);
  if (!parsed.success) return errorState("Review the testimonial values.", firstIssueMessage(parsed));

  await connectDB();
  const testimonial = await Testimonial.findById(id);
  if (!testimonial) return errorState("Testimonial not found.");
  const avatar = await validateTestimonialAvatar(parsed.data.avatarMediaId);
  if (!avatar.ok) return errorState(avatar.message, avatar.message);

  testimonial.authorName = parsed.data.authorName;
  testimonial.authorRole = parsed.data.authorRole || undefined;
  testimonial.authorCompany = parsed.data.authorCompany || undefined;
  testimonial.quote = richTextToPlain(parsed.data.quoteRich);
  testimonial.quoteRich = storeRichTextSpans(parsed.data.quoteRich);
  testimonial.avatarMediaId = avatar.value;
  testimonial.isVisible = parsed.data.isVisible;

  try {
    await testimonial.save();
  } catch {
    return errorState("Could not save the testimonial. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.testimonial.updated",
    targetType: "Testimonial",
    targetId: testimonial._id.toString(),
    metadata: { authorName: testimonial.authorName, isVisible: testimonial.isVisible },
  });
  invalidatePortfolioContent(["testimonials"]);
  revalidatePath("/admin/testimonials");
  revalidatePath("/admin");
  return { status: "success", message: "Testimonial saved." };
}

export async function moveTestimonialAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "testimonialId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const entries = await Testimonial.find().select({ order: 1 }).lean();
  const changes = planOrderMove(entries.map((entry) => ({ id: entry._id.toString(), order: entry.order })), id, direction);
  if (changes.length === 0) redirect("/admin/testimonials");

  await Testimonial.bulkWrite(
    changes.map((change) => ({ updateOne: { filter: { _id: change.id }, update: { $set: { order: change.order } } } })),
  );
  await normalizeTestimonialOrder();
  await auditAdminMutation(mutation.context, {
    action: "content.testimonial.reordered",
    targetType: "Testimonial",
    targetId: id,
    metadata: { direction },
  });
  invalidatePortfolioContent(["testimonials"]);
  revalidatePath("/admin/testimonials");
  redirect("/admin/testimonials");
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
    social = await SocialLink.create({
      platform: parsed.data.platform,
      label: parsed.data.platform === "Other" ? parsed.data.label : undefined,
      url: parsed.data.url,
      isActive: parsed.data.isActive,
      order: (last?.order ?? -1) + 1,
    });
  } catch (error) {
    if (duplicateKey(error)) return errorState("That social link already exists.", "Choose a different platform or label.");
    return errorState("Could not create the social link. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.social-link.created",
    targetType: "SocialLink",
    targetId: social._id.toString(),
    metadata: { platform: social.platform, label: social.label },
  });
  invalidatePortfolioContent(["social"]);
  revalidatePath("/admin/settings");
  redirect("/admin/settings?tab=social");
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
  social.label = parsed.data.platform === "Other" ? parsed.data.label : undefined;
  social.url = parsed.data.url;
  social.isActive = parsed.data.isActive;

  try {
    await social.save();
  } catch (error) {
    if (duplicateKey(error)) return errorState("That social link already exists.", "Choose a different platform or label.");
    return errorState("Could not save the social link. Check the values and try again.");
  }

  await auditAdminMutation(mutation.context, {
    action: "content.social-link.updated",
    targetType: "SocialLink",
    targetId: social._id.toString(),
    metadata: { platform: social.platform, label: social.label, isActive: social.isActive },
  });
  invalidatePortfolioContent(["social"]);
  revalidatePath("/admin/settings");
  return { status: "success", message: "Social link saved." };
}

export async function moveSocialLinkAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "socialLinkId");
  const direction = readFormString(formData, "direction");
  if (!isValidObjectId(id) || (direction !== "up" && direction !== "down")) throw new Error("Invalid reorder request.");

  await connectDB();
  const target = await SocialLink.findById(id).select({ platform: 1 }).lean();
  if (!target) redirect("/admin/settings?tab=social");
  const links = await SocialLink.find({ platform: target.platform }).select({ order: 1 }).lean();
  const changes = planOrderMove(links.map((link) => ({ id: link._id.toString(), order: link.order })), id, direction);
  if (changes.length === 0) redirect("/admin/settings?tab=social");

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
  revalidatePath("/admin/settings");
  redirect("/admin/settings?tab=social");
}
