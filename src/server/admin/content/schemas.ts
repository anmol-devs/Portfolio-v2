import { z } from "zod";
import { TECHNOLOGY_ICON_KEYS, type TechnologyIconKey } from "@/config/technology-icons";
import { normalizeRichText, RICH_TEXT_MARKS, richTextToPlain } from "@/lib/rich-text";

const httpUrlSchema = z
  .string()
  .trim()
  .url("Enter a complete URL.")
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  }, "Only HTTP(S) URLs are allowed.");

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || httpUrlSchema.safeParse(value).success, "Only HTTP(S) URLs are allowed.")
  .transform((value) => value || undefined);

const optionalMediaIdSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || /^[a-f0-9]{24}$/i.test(value), "Choose a valid media asset.");

const richTextSpanInputSchema = z.object({
  text: z.string().max(2000),
  marks: z.array(z.enum(RICH_TEXT_MARKS)).default([]),
});

const richTextValueSchema = z
  .array(richTextSpanInputSchema)
  .max(300)
  .transform((value) => normalizeRichText(value));

const testimonialQuoteRichSchema = z
  .array(richTextSpanInputSchema)
  .max(240, "Use no more than 240 text spans.")
  .transform((value) => normalizeRichText(value))
  .refine((value) => {
    const length = richTextToPlain(value).length;
    return length >= 10 && length <= 600;
  }, "Quote must be between 10 and 600 characters.");

function richTextBounds(min: number, max: number, label: string) {
  return richTextValueSchema.refine((value) => {
    const length = richTextToPlain(value).length;
    return length >= min && length <= max;
  }, `${label} must be between ${min} and ${max} characters.`);
}

export function cleanStringList(values: readonly string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

export function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export const settingsContentSchema = z.object({
  ownerName: z.string().trim().min(1, "Enter the owner name.").max(120),
  professionalTitle: z.string().trim().min(1, "Enter the professional title.").max(120),
  location: z.string().trim().min(1, "Enter the location.").max(120),
  availabilityLabel: z.string().trim().min(1, "Enter the availability label.").max(80),
  isAvailable: z.boolean(),
  heroTagline: z.string().trim().min(20, "Use at least 20 characters.").max(320),
  heroFocus: z.string().trim().min(10, "Use at least 10 characters.").max(180),
  heroRotatingRoles: z
    .array(z.string().trim().min(1, "Enter a role.").max(40))
    .min(1, "Add at least one rotating role.")
    .max(6, "Use no more than six rotating roles."),
  hireLabel: z.string().trim().min(1, "Enter the hire link label.").max(24),
  contactEmail: z.string().trim().email("Enter a valid contact email.").max(254),
  contactPhone: z.string().trim().max(40),
  availabilityNote: z.string().trim().min(10, "Use at least 10 characters.").max(240),
  responseTimeNote: z.string().trim().min(5, "Use at least 5 characters.").max(160),
  seoTitle: z.string().trim().min(10, "Use at least 10 characters.").max(70),
  seoDescription: z.string().trim().min(30, "Use at least 30 characters.").max(170),
  canonicalBaseUrl: httpUrlSchema,
  techStackTitle: z.string().trim().min(1).max(60),
  projectsTitle: z.string().trim().min(1).max(60),
  experienceTitle: z.string().trim().min(1).max(60),
  githubTitle: z.string().trim().min(1).max(60),
  musicTitle: z.string().trim().min(1).max(80),
  musicIntro: z.string().trim().min(10).max(180),
  musicIntroRich: richTextBounds(10, 180, "Music intro"),
  contactTitle: z.string().trim().min(1).max(60),
  contactCta: z.string().trim().min(1).max(80),
  footerNote: z.string().trim().min(1).max(120),
  homepageProjectParagraphs: z.array(richTextBounds(20, 900, "Homepage Projects paragraph")).length(2, "Homepage Projects needs exactly two paragraphs."),
  heroArtworkMediaId: optionalMediaIdSchema,
  heroPortraitMediaId: optionalMediaIdSchema,
  resumeMediaId: optionalMediaIdSchema,
});

export const homepageAboutContentSchema = z.object({
  aboutTitle: z.string().trim().min(1, "Enter the section heading.").max(60),
  paragraphsRich: z
    .array(richTextBounds(20, 900, "Homepage About paragraph"))
    .length(2, "Homepage About needs exactly two paragraphs."),
});

export const projectContentSchema = z
  .object({
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens."),
    title: z.string().trim().min(1, "Enter the project title.").max(120),
    summary: z.string().trim().min(30, "Use at least 30 characters.").max(600),
    category: z.string().trim().min(1, "Enter a project category.").max(80),
    caseStudyTaglineRich: richTextBounds(0, 90, "Hero tagline"),
    caseStudyParagraphsRich: z.array(richTextBounds(40, 900, "Case-study paragraph")).max(4, "Use no more than four paragraphs."),
    caseStudyImageCaptionsRich: z.array(richTextBounds(12, 120, "Image caption")).max(3, "Use no more than three captions."),
    caseStudyGalleryMediaIds: z.array(
      z.string().trim().regex(/^[a-f0-9]{24}$/i, "Choose a valid gallery image."),
    ).max(3, "Use no more than three gallery images."),
    features: z.array(z.string().trim().min(1).max(120)).min(1, "Add at least one feature.").max(8),
    technologies: z.array(z.string().trim().min(1).max(60)).max(20),
    liveUrl: optionalHttpUrlSchema,
    githubUrl: optionalHttpUrlSchema,
    status: z.enum(["draft", "published", "archived"]),
    launchStatus: z.enum(["live", "building"]),
    coverMediaId: optionalMediaIdSchema,
    isFeatured: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.isFeatured && value.status !== "published") {
      context.addIssue({ code: "custom", path: ["isFeatured"], message: "Only published projects can appear on the homepage." });
    }
    if (value.status === "published") {
      if (richTextToPlain(value.caseStudyTaglineRich).length < 8) {
        context.addIssue({ code: "custom", path: ["caseStudyTaglineRich"], message: "Add a short hero tagline before publishing." });
      }
      if (value.caseStudyParagraphsRich.length < 3 || value.caseStudyParagraphsRich.length > 4) {
        context.addIssue({ code: "custom", path: ["caseStudyParagraphsRich"], message: "Published projects need three or four case-study paragraphs." });
      }
      if (value.caseStudyImageCaptionsRich.length < 2 || value.caseStudyImageCaptionsRich.length > 3) {
        context.addIssue({ code: "custom", path: ["caseStudyImageCaptionsRich"], message: "Published projects need two or three image captions." });
      }
      if (value.caseStudyGalleryMediaIds.length < 2 || value.caseStudyGalleryMediaIds.length > 3) {
        context.addIssue({ code: "custom", path: ["caseStudyGalleryMediaIds"], message: "Published projects need two or three gallery images." });
      }
      if (value.caseStudyGalleryMediaIds.length !== value.caseStudyImageCaptionsRich.length) {
        context.addIssue({ code: "custom", path: ["caseStudyImageCaptionsRich"], message: "Published projects need one caption for each gallery image." });
      }
      if (value.technologies.length < 3 || value.technologies.length > 4) {
        context.addIssue({ code: "custom", path: ["technologies"], message: "Published projects need three or four tools or languages." });
      }
    }
  });

export const techStackContentSchema = z.object({
  label: z.string().trim().min(1, "Enter a technology label.").max(60),
  iconKey: z.enum(TECHNOLOGY_ICON_KEYS as [TechnologyIconKey, ...TechnologyIconKey[]]),
  isVisible: z.boolean(),
});

export const testimonialContentSchema = z.object({
  authorName: z.string().trim().min(1, "Enter the author name.").max(100),
  authorRole: z.string().trim().max(120).optional().default(""),
  authorCompany: z.string().trim().max(120).optional().default(""),
  quoteRich: testimonialQuoteRichSchema,
  avatarMediaId: optionalMediaIdSchema,
  isVisible: z.boolean(),
});

const dateInputSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a complete date.")
  .refine((value) => !Number.isNaN(new Date(`${value}T00:00:00.000Z`).getTime()), "Enter a valid date.");

const optionalDateInputSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || dateInputSchema.safeParse(value).success, "Enter a valid date.");

export function parseDateInput(value: string) {
  if (!dateInputSchema.safeParse(value).success) return undefined;
  return new Date(`${value}T00:00:00.000Z`);
}

export const experienceContentSchema = z
  .object({
    company: z.string().trim().min(1, "Enter the company.").max(120),
    role: z.string().trim().min(1, "Enter the role.").max(120),
    startDate: dateInputSchema,
    endDate: optionalDateInputSchema,
    isCurrent: z.boolean(),
    location: z.string().trim().min(1, "Enter the location.").max(120),
    description: z.string().trim().min(10, "Use at least 10 characters.").max(240),
    contributions: z.array(z.string().trim().min(10, "Each contribution needs at least 10 characters.").max(280)).min(1, "Add at least one contribution.").max(5),
    technologies: z.array(z.string().trim().min(1).max(60)).min(1, "Add at least one technology.").max(20),
    isVisible: z.boolean(),
  })
  .superRefine((value, context) => {
    if (!value.isCurrent && value.endDate && value.endDate < value.startDate) {
      context.addIssue({ code: "custom", path: ["endDate"], message: "End date cannot be before the start date." });
    }
  });

export const socialLinkContentSchema = z
  .object({
    platform: z.enum(["LinkedIn", "GitHub", "X", "Other"]),
    label: z.string().trim().max(60).optional().default(""),
    url: httpUrlSchema,
    isActive: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.platform === "Other" && !value.label) {
      context.addIssue({ code: "custom", path: ["label"], message: "Custom links require a label." });
    }
  });

export type SettingsContentInput = z.infer<typeof settingsContentSchema>;
export type HomepageAboutContentInput = z.infer<typeof homepageAboutContentSchema>;
export type ProjectContentInput = z.infer<typeof projectContentSchema>;
export type ExperienceContentInput = z.infer<typeof experienceContentSchema>;
export type SocialLinkContentInput = z.infer<typeof socialLinkContentSchema>;
export type TechStackContentInput = z.infer<typeof techStackContentSchema>;
export type TestimonialContentInput = z.infer<typeof testimonialContentSchema>;

export function planOrderMove<T extends { id: string; order: number }>(items: readonly T[], id: string, direction: "up" | "down") {
  const ordered = [...items].sort((left, right) => left.order - right.order);
  const index = ordered.findIndex((item) => item.id === id);
  if (index < 0) return [];

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  const item = ordered[index];
  const target = ordered[targetIndex];
  if (!item || !target) return [];

  return [
    { id: item.id, order: target.order },
    { id: target.id, order: item.order },
  ];
}

export function homepageSelectionIssue(input: {
  status: "draft" | "published" | "archived";
  isFeatured: boolean;
  otherFeaturedCount: number;
}) {
  if (!input.isFeatured) return null;
  if (input.status !== "published") return "Only published projects can appear on the homepage.";
  if (input.otherFeaturedCount >= 3) return "The homepage folder already has three projects selected.";
  return null;
}

export function normalizeOrderUpdates<T extends { id: string }>(items: readonly T[]) {
  return items.map((item, index) => ({ id: item.id, order: index }));
}
