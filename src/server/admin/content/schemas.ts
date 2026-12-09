import { z } from "zod";
import { TECHNOLOGY_ICON_KEYS, type TechnologyIconKey } from "@/config/technology-icons";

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
  contactTitle: z.string().trim().min(1).max(60),
  contactCta: z.string().trim().min(1).max(80),
  footerNote: z.string().trim().min(1).max(120),
});

export const aboutContentSchema = z
  .object({
    headline: z.string().trim().min(10, "Use at least 10 characters.").max(120),
    introduction: z.string().trim().min(30, "Use at least 30 characters.").max(500),
    paragraphs: z.array(z.string().trim().min(20, "Each paragraph needs at least 20 characters.").max(900)).min(3, "Add at least three paragraphs.").max(5, "Use no more than five paragraphs."),
    educationDegree: z.string().trim().min(1).max(160),
    educationInstitution: z.string().trim().min(1).max(160),
    educationDetail: z.string().trim().min(1).max(80),
    educationPeriod: z.string().trim().min(1).max(80),
    currentFocus: z.string().trim().min(20, "Use at least 20 characters.").max(300),
    principleTitles: z.array(z.string().trim().min(1, "Enter a principle title.").max(100)).min(1).max(5),
    principleDescriptions: z.array(z.string().trim().min(10, "Enter a principle description.").max(240)).min(1).max(5),
  })
  .superRefine((value, context) => {
    if (value.principleTitles.length !== value.principleDescriptions.length) {
      context.addIssue({ code: "custom", path: ["principles"], message: "Every principle needs a title and description." });
    }
  });

export const projectContentSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens."),
  title: z.string().trim().min(1, "Enter the project title.").max(120),
  summary: z.string().trim().min(30, "Use at least 30 characters.").max(600),
  category: z.string().trim().min(1, "Enter a project category.").max(80),
  caseStudyTagline: z.string().trim().max(90, "Keep the tagline under 90 characters."),
  caseStudyParagraphs: z.array(
    z.string().trim().min(40, "Each case-study paragraph needs at least 40 characters.").max(900),
  ).max(4),
  caseStudyImageCaptions: z.array(
    z.string().trim().min(12, "Each image caption needs at least 12 characters.").max(120),
  ).max(2),
  caseStudyGalleryMediaIds: z.array(
    z.string().trim().regex(/^[a-f0-9]{24}$/i, "Choose a valid gallery image."),
  ).max(2),
  features: z.array(z.string().trim().min(1).max(120)).min(1, "Add at least one feature.").max(8),
  technologies: z.array(z.string().trim().min(1).max(60)).min(1, "Add at least one technology.").max(20),
  liveUrl: optionalHttpUrlSchema,
  githubUrl: optionalHttpUrlSchema,
  status: z.enum(["draft", "published", "archived"]),
  launchStatus: z.enum(["live", "building"]),
  coverMediaId: z
    .string()
    .trim()
    .refine((value) => value === "" || /^[a-f0-9]{24}$/i.test(value), "Choose a valid cover image."),
  isFeatured: z.boolean(),
}).superRefine((value, context) => {
  if (value.status === "published" && value.caseStudyTagline.length < 8) {
    context.addIssue({ code: "custom", path: ["caseStudyTagline"], message: "Add a short public tagline before publishing." });
  }
  if (value.status === "published" && (value.caseStudyParagraphs.length < 3 || value.caseStudyParagraphs.length > 4)) {
    context.addIssue({ code: "custom", path: ["caseStudyParagraphs"], message: "Published projects need three or four case-study paragraphs." });
  }
  if (value.status === "published" && value.caseStudyImageCaptions.length !== 2) {
    context.addIssue({ code: "custom", path: ["caseStudyImageCaptions"], message: "Published projects need two image captions." });
  }
  if (value.status === "published" && value.caseStudyGalleryMediaIds.length !== 2) {
    context.addIssue({ code: "custom", path: ["caseStudyGalleryMediaIds"], message: "Published projects need two gallery images." });
  }
});

export const techStackContentSchema = z.object({
  label: z.string().trim().min(1, "Enter a technology label.").max(60),
  iconKey: z.enum(TECHNOLOGY_ICON_KEYS as [TechnologyIconKey, ...TechnologyIconKey[]]),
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

export const socialLinkContentSchema = z.object({
  platform: z.enum(["LinkedIn", "GitHub", "X"]),
  url: httpUrlSchema,
  isActive: z.boolean(),
});

export type SettingsContentInput = z.infer<typeof settingsContentSchema>;
export type AboutContentInput = z.infer<typeof aboutContentSchema>;
export type ProjectContentInput = z.infer<typeof projectContentSchema>;
export type ExperienceContentInput = z.infer<typeof experienceContentSchema>;
export type SocialLinkContentInput = z.infer<typeof socialLinkContentSchema>;
export type TechStackContentInput = z.infer<typeof techStackContentSchema>;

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

export function normalizeOrderUpdates<T extends { id: string }>(items: readonly T[]) {
  return items.map((item, index) => ({ id: item.id, order: index }));
}
