import type { RichText } from "@/lib/rich-text";

export type ProjectAdminStatus = "draft" | "published" | "archived";

export type SettingsAdminData = {
  ownerName: string;
  professionalTitle: string;
  location: string;
  availabilityLabel: string;
  isAvailable: boolean;
  heroTagline: string;
  heroFocus: string;
  heroRotatingRoles: string[];
  hireLabel: string;
  contactEmail: string;
  contactPhone: string;
  availabilityNote: string;
  responseTimeNote: string;
  seoTitle: string;
  seoDescription: string;
  canonicalBaseUrl: string;
  techStackTitle: string;
  projectsTitle: string;
  experienceTitle: string;
  githubTitle: string;
  musicTitle: string;
  musicIntro: string;
  contactTitle: string;
  contactCta: string;
  footerNote: string;
  musicIntroRich: RichText;
  homepageProjectParagraphs: RichText[];
  heroArtworkMediaId: string;
  heroPortraitMediaId: string;
  resumeMediaId: string;
  resumeFileName: string;
};

export type HomepageAboutAdminData = {
  aboutTitle: string;
  paragraphsRich: RichText[];
};

export type ProjectAdminData = {
  id: string;
  coverUrl?: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  caseStudyTagline: string;
  caseStudyTaglineRich: RichText;
  caseStudyParagraphs: string[];
  caseStudyParagraphsRich: RichText[];
  caseStudyImageCaptions: string[];
  caseStudyImageCaptionsRich: RichText[];
  caseStudyGalleryMediaIds: string[];
  features: string[];
  technologies: string[];
  liveUrl: string;
  githubUrl: string;
  status: ProjectAdminStatus;
  launchStatus: "live" | "building";
  coverMediaId: string;
  isFeatured: boolean;
  order: number;
  updatedAt: string;
};

export type TechStackAdminData = {
  id: string;
  label: string;
  iconKey: string;
  isVisible: boolean;
  order: number;
  updatedAt: string;
};

export type ProjectCoverOption = {
  id: string;
  label: string;
  url: string;
};

export type ExperienceAdminData = {
  id: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  location: string;
  description: string;
  contributions: string[];
  technologies: string[];
  isVisible: boolean;
  order: number;
  updatedAt: string;
};

export type TestimonialAdminData = {
  id: string;
  authorName: string;
  authorRole: string;
  authorCompany: string;
  quote: string;
  quoteRich: RichText;
  avatarMediaId: string;
  avatarUrl?: string;
  isVisible: boolean;
  order: number;
  updatedAt: string;
};

export type SocialLinkAdminData = {
  id: string;
  platform: "LinkedIn" | "GitHub" | "X" | "Other";
  label: string;
  url: string;
  isActive: boolean;
  order: number;
  updatedAt: string;
};

export type ContentActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldError?: string;
};

export const INITIAL_CONTENT_ACTION_STATE: ContentActionState = { status: "idle" };
