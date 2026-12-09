import { isHttpUrl } from "../../src/server/db/validation";

type ObjectIdLike = string | { toString(): string };

export interface LegacySettings {
  heroSubtitle?: string;
  heroTitle?: string;
  heroGpa?: string;
  aboutText?: string;
  aboutHeadline?: string;
  aboutMetadata?: Array<{ id?: string; label?: string; value?: string }>;
  contactEmail?: string;
  contactPhone?: string;
  contactLocation?: string;
  contactAvailability?: string;
  siteTitle?: string;
  metaDescription?: string;
  resumeFileName?: string;
  resumeUpdatedAt?: Date;
  updatedAt?: Date;
}

export interface LegacyProject {
  slug?: string;
  title: string;
  description: string;
  keyFeatures?: string[];
  techStack?: ObjectIdLike[];
  liveDemoLink?: string;
  githubLink?: string;
  status?: string;
  isFeatured?: boolean;
  order?: number;
  projectDate?: Date;
  updatedAt?: Date;
}

export interface LegacyExperience {
  company: string;
  role: string;
  startDate: Date;
  endDate?: Date;
  isCurrent?: boolean;
  location?: string;
  specialization?: string;
  description: string;
  technologies?: ObjectIdLike[];
  order?: number;
}

export interface LegacySocialLink {
  platform: string;
  url: string;
  icon?: string;
  isActive?: boolean;
  order?: number;
}

export interface LegacyMigrationContext {
  ownerName: string;
  professionalTitle: string;
  canonicalBaseUrl: string;
  defaultLocation: string;
  expectedGraduation: string;
  defaultPrinciples?: Array<{ title: string; description: string }>;
}

const defaultPrinciples = [
  {
    title: "Make the path clear",
    description: "A product should explain itself before it asks the visitor to do work.",
  },
  {
    title: "Build for the real state",
    description: "Empty, loading, long-content and failure states are part of the interface.",
  },
  {
    title: "Keep the system legible",
    description: "Clean boundaries and straightforward code make the product easier to improve.",
  },
];

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function text(value?: string) {
  return value?.trim() ?? "";
}

function cleanUrl(value?: string) {
  const candidate = text(value);
  return candidate && isHttpUrl(candidate) ? candidate : undefined;
}

function splitParagraphs(value?: string) {
  return text(value)
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

function normalizePlatform(value: string): "LinkedIn" | "GitHub" | "X" | null {
  const platform = value.toLowerCase();
  if (platform.includes("linkedin")) return "LinkedIn";
  if (platform.includes("github")) return "GitHub";
  if (platform.includes("twitter") || platform === "x") return "X";
  return null;
}

function metadataValue(settings: LegacySettings, id: string, fallback: string) {
  return settings.aboutMetadata?.find((item) => item.id === id || item.label?.toLowerCase() === id)?.value?.trim() || fallback;
}

export function mapLegacySiteSettings(source: LegacySettings, context: LegacyMigrationContext) {
  const focus = metadataValue(source, "focus", "Building AI-powered MERN applications.");

  return {
    key: "site" as const,
    ownerName: context.ownerName,
    professionalTitle: context.professionalTitle,
    location: text(source.contactLocation) || context.defaultLocation,
    availability: {
      label: "Open to work",
      isAvailable: true,
    },
    hero: {
      tagline: text(source.heroSubtitle) || "I build fast, maintainable web applications across the MERN stack.",
      focus,
    },
    contact: {
      email: text(source.contactEmail).toLowerCase(),
      phone: text(source.contactPhone) || undefined,
      availabilityNote:
        text(source.contactAvailability) || "Open to internships, entry-level roles\nand freelance product work with care.",
      responseTimeNote: "I typically reply within 24 hours.",
    },
    seo: {
      title: text(source.siteTitle) || `${context.ownerName} | ${context.professionalTitle}`,
      description:
        text(source.metaDescription) ||
        `Portfolio of ${context.ownerName}, a ${context.professionalTitle} building database-backed web products.`,
      canonicalBaseUrl: context.canonicalBaseUrl,
    },
    sectionCopy: {
      techStackTitle: "Tech Stack",
      projectsTitle: "Projects",
      experienceTitle: "Experience",
      githubTitle: "GitHub Activity",
      musicTitle: "Good work needs rhythm.",
      musicIntro: "Music keeps me in flow; Jaipur time keeps me grounded.",
      contactTitle: "Contact",
      contactCta: "Let's talk",
      footerNote: "Designed & built with intent",
    },
    resume: {
      fileName: text(source.resumeFileName) || undefined,
      lastUpdatedAt: source.resumeUpdatedAt ?? source.updatedAt ?? undefined,
    },
  };
}

export function mapLegacyAbout(source: LegacySettings, context: LegacyMigrationContext) {
  const paragraphs = splitParagraphs(source.aboutText);
  const introduction = paragraphs[0] || "I'm a full-stack developer based in Jaipur, India.";
  const remaining = paragraphs.slice(1);
  const educationValue = metadataValue(source, "education", "B.Tech in Computer Science");
  const [degree, ...detailParts] = educationValue.split("•").map((part) => part.trim());

  return {
    key: "about" as const,
    headline: text(source.aboutHeadline) || "Full-stack work, without the noise.",
    introduction,
    paragraphs: remaining.length > 0 ? remaining : [introduction],
    education: {
      degree: degree || "B.Tech in Computer Science",
      institution: "JECRC University, Jaipur",
      detail: detailParts.join(" • ") || "Full Stack",
      period: context.expectedGraduation,
    },
    currentFocus: metadataValue(source, "focus", "AI-powered MERN applications and backend engineering."),
    principles: context.defaultPrinciples ?? defaultPrinciples,
  };
}

export function mapLegacyProjects(source: LegacyProject[], skillNames: Map<string, string>) {
  return source.map((project, index) => {
    const status = project.status === "Live" ? "published" : project.status === "Archived" ? "archived" : "draft";

    return {
      slug: text(project.slug) || slugify(project.title),
      title: text(project.title),
      summary: text(project.description),
      features: project.keyFeatures?.map(text).filter(Boolean) ?? [],
      technologies:
        project.techStack
          ?.map((technology) => skillNames.get(technology.toString()) ?? technology.toString())
          .filter(Boolean) ?? [],
      liveUrl: cleanUrl(project.liveDemoLink),
      githubUrl: cleanUrl(project.githubLink),
      status,
      isFeatured: project.isFeatured ?? false,
      order: project.order ?? index,
      publishedAt: status === "published" ? project.projectDate ?? project.updatedAt : undefined,
    };
  });
}

export function mapLegacyExperience(source: LegacyExperience[], skillNames: Map<string, string>) {
  return source.map((experience, index) => {
    const paragraphs = splitParagraphs(experience.description);
    const firstParagraph = paragraphs[0] || "";
    const description = /ignored by frontend/i.test(firstParagraph)
      ? experience.specialization?.trim() || "Engineering internship"
      : firstParagraph || experience.specialization?.trim() || "Engineering internship";

    const contributions = paragraphs
      .slice(1)
      .flatMap((paragraph) => paragraph.split("\n"))
      .map((line) => line.replace(/^\s*[-*]\s*/, "").trim())
      .filter(Boolean);

    return {
      company: text(experience.company),
      role: text(experience.role),
      startDate: experience.startDate,
      endDate: experience.endDate,
      isCurrent: experience.isCurrent ?? false,
      location: text(experience.location) || "Remote",
      description,
      contributions: contributions.length > 0 ? contributions : [description],
      technologies:
        experience.technologies
          ?.map((technology) => skillNames.get(technology.toString()) ?? technology.toString())
          .filter(Boolean) ?? [],
      isVisible: true,
      order: experience.order ?? index,
    };
  });
}

export function mapLegacySocialLinks(source: LegacySocialLink[]) {
  return source.flatMap((link, index) => {
    const platform = normalizePlatform(link.platform);
    const url = cleanUrl(link.url);
    if (!platform || !url) return [];

    return [{
      platform,
      url,
      iconKey: text(link.icon) || undefined,
      isActive: link.isActive ?? true,
      order: link.order ?? index,
    }];
  });
}

export function buildLegacyMigration(input: {
  settings: LegacySettings;
  projects: LegacyProject[];
  experiences: LegacyExperience[];
  socialLinks: LegacySocialLink[];
  skills: Array<{ _id: ObjectIdLike; name: string }>;
  context: LegacyMigrationContext;
}) {
  const skillNames = new Map(input.skills.map((skill) => [skill._id.toString(), skill.name]));

  return {
    siteSettings: mapLegacySiteSettings(input.settings, input.context),
    aboutPage: mapLegacyAbout(input.settings, input.context),
    projects: mapLegacyProjects(input.projects, skillNames),
    experiences: mapLegacyExperience(input.experiences, skillNames),
    socialLinks: mapLegacySocialLinks(input.socialLinks),
  };
}
