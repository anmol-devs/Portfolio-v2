import {
  aboutContentSchema,
  cleanStringList,
  experienceContentSchema,
  projectContentSchema,
  settingsContentSchema,
  socialLinkContentSchema,
  slugify,
  techStackContentSchema,
} from "@/server/admin/content/schemas";
import { normalizeRichText, type RichText } from "@/lib/rich-text";

export function readFormString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export function readFormBoolean(formData: FormData, key: string) {
  const value = formData.get(key);
  return value === "on" || value === "true" || value === "1";
}

export function readFormList(formData: FormData, key: string) {
  return cleanStringList(formData.getAll(key).map((value) => String(value)));
}

export function readFormLines(formData: FormData, key: string) {
  return cleanStringList(readFormString(formData, key).split(/\r?\n|,/));
}

export function readFormParagraphs(formData: FormData, key: string) {
  return readFormString(formData, key)
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function parseRichTextJson(value: string): RichText {
  if (!value) return [];
  try {
    return normalizeRichText(JSON.parse(value) as RichText, { collapseWhitespace: false });
  } catch {
    return [];
  }
}

export function readFormRichText(formData: FormData, key: string) {
  return parseRichTextJson(readFormString(formData, key));
}

export function readFormRichTextList(formData: FormData, key: string) {
  return formData.getAll(key).map((value) => parseRichTextJson(String(value)));
}

export function parseSettingsForm(formData: FormData) {
  return settingsContentSchema.safeParse({
    ownerName: readFormString(formData, "ownerName"),
    professionalTitle: readFormString(formData, "professionalTitle"),
    location: readFormString(formData, "location"),
    availabilityLabel: readFormString(formData, "availabilityLabel"),
    isAvailable: readFormBoolean(formData, "isAvailable"),
    heroTagline: readFormString(formData, "heroTagline"),
    heroFocus: readFormString(formData, "heroFocus"),
    heroRotatingRoles: readFormLines(formData, "heroRotatingRoles"),
    hireLabel: readFormString(formData, "hireLabel"),
    contactEmail: readFormString(formData, "contactEmail"),
    contactPhone: readFormString(formData, "contactPhone"),
    availabilityNote: readFormString(formData, "availabilityNote"),
    responseTimeNote: readFormString(formData, "responseTimeNote"),
    seoTitle: readFormString(formData, "seoTitle"),
    seoDescription: readFormString(formData, "seoDescription"),
    canonicalBaseUrl: readFormString(formData, "canonicalBaseUrl"),
    techStackTitle: readFormString(formData, "techStackTitle"),
    projectsTitle: readFormString(formData, "projectsTitle"),
    experienceTitle: readFormString(formData, "experienceTitle"),
    githubTitle: readFormString(formData, "githubTitle"),
    musicTitle: readFormString(formData, "musicTitle"),
    musicIntro: readFormString(formData, "musicIntro"),
    musicIntroRich: readFormRichText(formData, "musicIntroRich"),
    contactTitle: readFormString(formData, "contactTitle"),
    contactCta: readFormString(formData, "contactCta"),
    footerNote: readFormString(formData, "footerNote"),
    aboutTitle: readFormString(formData, "aboutTitle"),
    homepageAboutParagraphs: readFormRichTextList(formData, "homepageAboutParagraphs"),
    homepageProjectParagraphs: readFormRichTextList(formData, "homepageProjectParagraphs"),
    heroArtworkMediaId: readFormString(formData, "heroArtworkMediaId"),
    heroPortraitMediaId: readFormString(formData, "heroPortraitMediaId"),
    resumeMediaId: readFormString(formData, "resumeMediaId"),
  });
}

export function parseAboutForm(formData: FormData) {
  return aboutContentSchema.safeParse({
    headline: readFormString(formData, "headline"),
    introduction: readFormString(formData, "introduction"),
    paragraphsRich: readFormRichTextList(formData, "paragraphsRich"),
    educationDegree: readFormString(formData, "educationDegree"),
    educationInstitution: readFormString(formData, "educationInstitution"),
    educationDetail: readFormString(formData, "educationDetail"),
    educationPeriod: readFormString(formData, "educationPeriod"),
    currentFocus: readFormString(formData, "currentFocus"),
    principleTitles: formData.getAll("principleTitle").map((value) => String(value).trim()).filter(Boolean),
    principleDescriptions: formData.getAll("principleDescription").map((value) => String(value).trim()).filter(Boolean),
  });
}

export function parseProjectForm(formData: FormData) {
  const title = readFormString(formData, "title");
  const suppliedSlug = readFormString(formData, "slug");
  return projectContentSchema.safeParse({
    slug: suppliedSlug || slugify(title),
    title,
    summary: readFormString(formData, "summary"),
    category: readFormString(formData, "category"),
    caseStudyTaglineRich: readFormRichText(formData, "caseStudyTaglineRich"),
    caseStudyParagraphsRich: readFormRichTextList(formData, "caseStudyParagraphsRich").filter((item) => item.some((span) => span.text.trim().length > 0)),
    caseStudyImageCaptionsRich: readFormRichTextList(formData, "caseStudyImageCaptionsRich").filter((item) => item.some((span) => span.text.trim().length > 0)),
    caseStudyGalleryMediaIds: readFormList(formData, "caseStudyGalleryMediaIds"),
    features: readFormList(formData, "features"),
    technologies: readFormList(formData, "technologies"),
    liveUrl: readFormString(formData, "liveUrl"),
    githubUrl: readFormString(formData, "githubUrl"),
    status: readFormString(formData, "status"),
    launchStatus: readFormString(formData, "launchStatus"),
    coverMediaId: readFormString(formData, "coverMediaId"),
    isFeatured: readFormBoolean(formData, "isFeatured"),
  });
}

export function parseExperienceForm(formData: FormData) {
  return experienceContentSchema.safeParse({
    company: readFormString(formData, "company"),
    role: readFormString(formData, "role"),
    startDate: readFormString(formData, "startDate"),
    endDate: readFormString(formData, "endDate"),
    isCurrent: readFormBoolean(formData, "isCurrent"),
    location: readFormString(formData, "location"),
    description: readFormString(formData, "description"),
    contributions: readFormList(formData, "contributions"),
    technologies: readFormList(formData, "technologies"),
    isVisible: readFormBoolean(formData, "isVisible"),
  });
}

export function parseSocialLinkForm(formData: FormData) {
  return socialLinkContentSchema.safeParse({
    platform: readFormString(formData, "platform"),
    label: readFormString(formData, "label"),
    url: readFormString(formData, "url"),
    isActive: readFormBoolean(formData, "isActive"),
  });
}

export function parseTechStackForm(formData: FormData) {
  return techStackContentSchema.safeParse({
    label: readFormString(formData, "label"),
    iconKey: readFormString(formData, "iconKey"),
    isVisible: readFormBoolean(formData, "isVisible"),
  });
}

export function firstIssueMessage(result: { success: true } | { success: false; error: { issues: Array<{ message: string }> } }) {
  return result.success ? undefined : result.error.issues[0]?.message ?? "Check the submitted values.";
}
