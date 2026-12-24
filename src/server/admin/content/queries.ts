import "server-only";
import { isValidObjectId, type Types } from "mongoose";
import { DEFAULT_HERO_ROTATING_ROLES, DEFAULT_HIRE_LABEL } from "@/config/hero";
import { DEFAULT_ABOUT_TITLE, getDefaultHomepageCopy } from "@/config/homepage-copy";
import { DEFAULT_MUSIC_INTRO, DEFAULT_MUSIC_TITLE } from "@/config/music";
import {
  legacyMusicIntroRichText,
  legacyProjectCaptionRichText,
  legacyProjectParagraphRichText,
  normalizeRichText,
  richTextToPlain,
} from "@/lib/rich-text";
import { connectDB } from "@/server/db/connection";
import { Experience, MediaAsset, Project, SiteSettings, SocialLink, TechStackItem, Testimonial } from "@/server/db/models";
import { toRichTextParagraphs, toRichTextSpans } from "@/server/db/models/richText";
import type {
  ExperienceAdminData,
  HomepageAboutAdminData,
  ProjectAdminData,
  SettingsAdminData,
  SocialLinkAdminData,
  TechStackAdminData,
  TestimonialAdminData,
  ProjectCoverOption,
} from "@/server/admin/content/types";

export async function getSettingsForAdmin(): Promise<SettingsAdminData> {
  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" }).lean();
  if (!settings) throw new Error("Site settings are not configured.");

  const defaultHomepage = getDefaultHomepageCopy();
  const projectParagraphs = toRichTextParagraphs(settings.homepageCopy?.projectParagraphs);
  return {
    ownerName: settings.ownerName,
    professionalTitle: settings.professionalTitle,
    location: settings.location,
    availabilityLabel: settings.availability.label,
    isAvailable: settings.availability.isAvailable,
    heroTagline: settings.hero.tagline,
    heroFocus: settings.hero.focus,
    heroRotatingRoles: settings.hero.rotatingRoles?.length
      ? [...settings.hero.rotatingRoles]
      : [...DEFAULT_HERO_ROTATING_ROLES],
    hireLabel: settings.hero.hireLabel || DEFAULT_HIRE_LABEL,
    contactEmail: settings.contact.email,
    contactPhone: settings.contact.phone ?? "",
    availabilityNote: settings.contact.availabilityNote,
    responseTimeNote: settings.contact.responseTimeNote,
    seoTitle: settings.seo.title,
    seoDescription: settings.seo.description,
    canonicalBaseUrl: settings.seo.canonicalBaseUrl,
    techStackTitle: settings.sectionCopy.techStackTitle,
    projectsTitle: settings.sectionCopy.projectsTitle,
    experienceTitle: settings.sectionCopy.experienceTitle,
    githubTitle: settings.sectionCopy.githubTitle,
    musicTitle: settings.sectionCopy.musicTitle || DEFAULT_MUSIC_TITLE,
    musicIntro: settings.sectionCopy.musicIntro || DEFAULT_MUSIC_INTRO,
    musicIntroRich: normalizeRichText(
      settings.sectionCopy.musicIntroRich?.length
        ? toRichTextSpans(settings.sectionCopy.musicIntroRich)
        : legacyMusicIntroRichText(settings.sectionCopy.musicIntro || DEFAULT_MUSIC_INTRO),
    ),
    contactTitle: settings.sectionCopy.contactTitle,
    contactCta: settings.sectionCopy.contactCta,
    footerNote: settings.sectionCopy.footerNote,
    homepageProjectParagraphs: projectParagraphs.length ? projectParagraphs : defaultHomepage.projectParagraphs,
    heroArtworkMediaId: settings.hero.artworkMediaId?.toString() ?? "",
    heroPortraitMediaId: settings.hero.portraitMediaId?.toString() ?? "",
    resumeMediaId: settings.resume?.mediaId?.toString() ?? "",
    resumeFileName: settings.resume?.fileName ?? "",
  };
}

export type AdminProfileAvatar = {
  src: string;
  alt: string;
};

export async function getAdminProfileAvatar(): Promise<AdminProfileAvatar | null> {
  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" })
    .select({ "hero.portraitMediaId": 1 })
    .lean();
  const portraitId = settings?.hero?.portraitMediaId;
  if (!portraitId) return null;
  const portrait = await MediaAsset.findOne({ _id: portraitId, kind: "image", status: "active" })
    .select({ url: 1, altText: 1 })
    .lean();
  if (!portrait?.url) return null;
  return {
    src: portrait.url,
    alt: portrait.altText?.trim() || "Profile photo",
  };
}

export async function getHomepageAboutForAdmin(): Promise<HomepageAboutAdminData> {
  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" }).lean();
  if (!settings) throw new Error("Site settings are not configured.");
  const defaultHomepage = getDefaultHomepageCopy();
  const paragraphs = toRichTextParagraphs(settings.homepageCopy?.aboutParagraphs);

  return {
    aboutTitle: settings.sectionCopy.aboutTitle || DEFAULT_ABOUT_TITLE,
    paragraphsRich: paragraphs.length ? paragraphs : defaultHomepage.aboutParagraphs,
  };
}

function mapProjectRich(caseStudy: {
  tagline?: string;
  taglineRich?: unknown;
  paragraphs?: string[];
  paragraphsRich?: unknown;
  imageCaptions?: string[];
  imageCaptionsRich?: unknown;
} | undefined) {
  const storedTagline = toRichTextSpans(caseStudy?.taglineRich);
  const storedParagraphs = toRichTextParagraphs(caseStudy?.paragraphsRich);
  const storedCaptions = toRichTextParagraphs(caseStudy?.imageCaptionsRich);
  const paragraphs = caseStudy?.paragraphs?.length
    ? caseStudy.paragraphs
    : storedParagraphs.map((paragraph) => richTextToPlain(paragraph));
  const captions = caseStudy?.imageCaptions?.length
    ? caseStudy.imageCaptions
    : storedCaptions.map((caption) => richTextToPlain(caption));
  const tagline = caseStudy?.tagline ?? (storedTagline.length ? richTextToPlain(storedTagline) : "");
  return {
    caseStudyTaglineRich: storedTagline.length ? storedTagline : normalizeRichText(tagline),
    caseStudyParagraphsRich: paragraphs.map((paragraph, index) => (
      storedParagraphs[index]?.length ? normalizeRichText(storedParagraphs[index]) : legacyProjectParagraphRichText(paragraph)
    )),
    caseStudyImageCaptionsRich: captions.map((caption, index) => (
      storedCaptions[index]?.length ? normalizeRichText(storedCaptions[index]) : legacyProjectCaptionRichText(caption)
    )),
  };
}

export async function getProjectsForAdmin(): Promise<ProjectAdminData[]> {
  await connectDB();
  const projects = await Project.find().sort({ order: 1, publishedAt: -1 }).lean();
  const coverIds = projects.map((project) => project.coverMediaId).filter((id): id is Types.ObjectId => Boolean(id));
  const covers = coverIds.length
    ? await MediaAsset.find({ _id: { $in: coverIds }, status: "active", kind: "image" }).select({ url: 1 }).lean()
    : [];
  const coverMap = new Map(covers.map((asset) => [asset._id.toString(), asset.url]));
  return projects.map((project) => ({
    id: project._id.toString(),
    coverUrl: project.coverMediaId ? coverMap.get(project.coverMediaId.toString()) : undefined,
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    category: project.category,
    caseStudyTagline: project.caseStudy?.tagline ?? "",
    ...mapProjectRich(project.caseStudy),
    caseStudyParagraphs: [...(project.caseStudy?.paragraphs ?? [])],
    caseStudyImageCaptions: [...(project.caseStudy?.imageCaptions ?? [])],
    caseStudyGalleryMediaIds: (project.caseStudy?.galleryMediaIds ?? []).map((id) => id.toString()),
    features: [...project.features],
    technologies: [...project.technologies],
    liveUrl: project.liveUrl ?? "",
    githubUrl: project.githubUrl ?? "",
    status: project.status,
    launchStatus: project.launchStatus,
    coverMediaId: project.coverMediaId?.toString() ?? "",
    isFeatured: project.isFeatured,
    order: project.order,
    updatedAt: new Date(project.updatedAt).toISOString(),
  }));
}

export async function getProjectForAdmin(id: string): Promise<ProjectAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const project = await Project.findById(id).lean();
  if (!project) return null;
  const cover = project.coverMediaId
    ? await MediaAsset.findOne({ _id: project.coverMediaId, status: "active", kind: "image" }).select({ url: 1 }).lean()
    : null;
  return {
    id: project._id.toString(),
    coverUrl: cover?.url,
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    category: project.category,
    caseStudyTagline: project.caseStudy?.tagline ?? "",
    ...mapProjectRich(project.caseStudy),
    caseStudyParagraphs: [...(project.caseStudy?.paragraphs ?? [])],
    caseStudyImageCaptions: [...(project.caseStudy?.imageCaptions ?? [])],
    caseStudyGalleryMediaIds: (project.caseStudy?.galleryMediaIds ?? []).map((id) => id.toString()),
    features: [...project.features],
    technologies: [...project.technologies],
    liveUrl: project.liveUrl ?? "",
    githubUrl: project.githubUrl ?? "",
    status: project.status,
    launchStatus: project.launchStatus,
    coverMediaId: project.coverMediaId?.toString() ?? "",
    isFeatured: project.isFeatured,
    order: project.order,
    updatedAt: new Date(project.updatedAt).toISOString(),
  };
}

export async function getProjectCoverOptions(): Promise<ProjectCoverOption[]> {
  await connectDB();
  const media = await MediaAsset.find({ status: "active", kind: "image" })
    .sort({ createdAt: -1 })
    .select({ fileName: 1, altText: 1, url: 1 })
    .lean();
  return media.map((asset) => ({
    id: asset._id.toString(),
    label: asset.altText ? `${asset.fileName} — ${asset.altText}` : asset.fileName,
    url: asset.url,
  }));
}

export async function getSettingsMediaOptions() {
  await connectDB();
  const [images, documents] = await Promise.all([
    MediaAsset.find({ status: "active", kind: "image" })
      .sort({ createdAt: -1 })
      .select({ fileName: 1, altText: 1, url: 1 })
      .lean(),
    MediaAsset.find({ status: "active", kind: "document", mimeType: "application/pdf" })
      .sort({ createdAt: -1 })
      .select({ fileName: 1, url: 1 })
      .lean(),
  ]);
  return {
    imageOptions: images.map<ProjectCoverOption>((asset) => ({
      id: asset._id.toString(),
      label: asset.altText ? `${asset.fileName} — ${asset.altText}` : asset.fileName,
      url: asset.url,
    })),
    resumeOptions: documents.map<ProjectCoverOption>((asset) => ({
      id: asset._id.toString(),
      label: asset.fileName,
      url: asset.url,
    })),
  };
}

export async function getTechStackForAdmin(): Promise<TechStackAdminData[]> {
  await connectDB();
  const items = await TechStackItem.find().sort({ order: 1, createdAt: 1 }).lean();
  return items.map((item) => ({
    id: item._id.toString(),
    label: item.label,
    iconKey: item.iconKey,
    isVisible: item.isVisible,
    order: item.order,
    updatedAt: new Date(item.updatedAt).toISOString(),
  }));
}

export async function getTechStackItemForAdmin(id: string): Promise<TechStackAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const item = await TechStackItem.findById(id).lean();
  if (!item) return null;
  return {
    id: item._id.toString(),
    label: item.label,
    iconKey: item.iconKey,
    isVisible: item.isVisible,
    order: item.order,
    updatedAt: new Date(item.updatedAt).toISOString(),
  };
}

export async function getExperiencesForAdmin(): Promise<ExperienceAdminData[]> {
  await connectDB();
  const experiences = await Experience.find().sort({ order: 1, startDate: -1 }).lean();
  return experiences.map((experience) => ({
    id: experience._id.toString(),
    company: experience.company,
    role: experience.role,
    startDate: experience.startDate.toISOString().slice(0, 10),
    endDate: experience.endDate?.toISOString().slice(0, 10) ?? "",
    isCurrent: experience.isCurrent,
    location: experience.location,
    description: experience.description,
    contributions: [...experience.contributions],
    technologies: [...experience.technologies],
    isVisible: experience.isVisible,
    order: experience.order,
    updatedAt: new Date(experience.updatedAt).toISOString(),
  }));
}

export async function getExperienceForAdmin(id: string): Promise<ExperienceAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const experience = await Experience.findById(id).lean();
  if (!experience) return null;
  return {
    id: experience._id.toString(),
    company: experience.company,
    role: experience.role,
    startDate: experience.startDate.toISOString().slice(0, 10),
    endDate: experience.endDate?.toISOString().slice(0, 10) ?? "",
    isCurrent: experience.isCurrent,
    location: experience.location,
    description: experience.description,
    contributions: [...experience.contributions],
    technologies: [...experience.technologies],
    isVisible: experience.isVisible,
    order: experience.order,
    updatedAt: new Date(experience.updatedAt).toISOString(),
  };
}

export async function getTestimonialsForAdmin(): Promise<TestimonialAdminData[]> {
  await connectDB();
  const testimonials = await Testimonial.find().sort({ order: 1, createdAt: 1 }).lean();
  const avatarIds = testimonials
    .map((testimonial) => testimonial.avatarMediaId)
    .filter((id): id is Types.ObjectId => Boolean(id));
  const avatars = avatarIds.length
    ? await MediaAsset.find({ _id: { $in: avatarIds }, status: "active", kind: "image" })
        .select({ url: 1 })
        .lean()
    : [];
  const avatarUrlById = new Map(avatars.map((asset) => [asset._id.toString(), asset.url]));

  return testimonials.map((testimonial) => ({
    id: testimonial._id.toString(),
    authorName: testimonial.authorName,
    authorRole: testimonial.authorRole ?? "",
    authorCompany: testimonial.authorCompany ?? "",
    quote: testimonial.quote,
    quoteRich: normalizeRichText(toRichTextSpans(testimonial.quoteRich)),
    avatarMediaId: testimonial.avatarMediaId?.toString() ?? "",
    avatarUrl: testimonial.avatarMediaId ? avatarUrlById.get(testimonial.avatarMediaId.toString()) : undefined,
    isVisible: testimonial.isVisible,
    order: testimonial.order,
    updatedAt: new Date(testimonial.updatedAt).toISOString(),
  }));
}

export async function getTestimonialForAdmin(id: string): Promise<TestimonialAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const testimonial = await Testimonial.findById(id).lean();
  if (!testimonial) return null;
  const avatar = testimonial.avatarMediaId
    ? await MediaAsset.findOne({ _id: testimonial.avatarMediaId, status: "active", kind: "image" })
        .select({ url: 1 })
        .lean()
    : null;
  return {
    id: testimonial._id.toString(),
    authorName: testimonial.authorName,
    authorRole: testimonial.authorRole ?? "",
    authorCompany: testimonial.authorCompany ?? "",
    quote: testimonial.quote,
    quoteRich: normalizeRichText(toRichTextSpans(testimonial.quoteRich)),
    avatarMediaId: testimonial.avatarMediaId?.toString() ?? "",
    avatarUrl: avatar?.url,
    isVisible: testimonial.isVisible,
    order: testimonial.order,
    updatedAt: new Date(testimonial.updatedAt).toISOString(),
  };
}

export async function getSocialLinksForAdmin(): Promise<SocialLinkAdminData[]> {
  await connectDB();
  const socials = await SocialLink.find().sort({ order: 1 }).lean();
  return socials.map((social) => ({
    id: social._id.toString(),
    platform: social.platform,
    label: social.label ?? "",
    url: social.url,
    isActive: social.isActive,
    order: social.order,
    updatedAt: new Date(social.updatedAt).toISOString(),
  }));
}

export async function getSocialLinkForAdmin(id: string): Promise<SocialLinkAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const social = await SocialLink.findById(id).lean();
  if (!social) return null;
  return {
    id: social._id.toString(),
    platform: social.platform,
    label: social.label ?? "",
    url: social.url,
    isActive: social.isActive,
    order: social.order,
    updatedAt: new Date(social.updatedAt).toISOString(),
  };
}
