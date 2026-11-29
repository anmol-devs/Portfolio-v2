import "server-only";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { AboutPage, Experience, Project, SiteSettings, SocialLink } from "@/server/db/models";
import type {
  AboutAdminData,
  ExperienceAdminData,
  ProjectAdminData,
  SettingsAdminData,
  SocialLinkAdminData,
} from "@/server/admin/content/types";

export async function getSettingsForAdmin(): Promise<SettingsAdminData> {
  await connectDB();
  const settings = await SiteSettings.findOne({ key: "site" }).lean();
  if (!settings) throw new Error("Site settings are not configured.");

  return {
    ownerName: settings.ownerName,
    professionalTitle: settings.professionalTitle,
    location: settings.location,
    availabilityLabel: settings.availability.label,
    isAvailable: settings.availability.isAvailable,
    heroTagline: settings.hero.tagline,
    heroFocus: settings.hero.focus,
    contactEmail: settings.contact.email,
    contactPhone: settings.contact.phone ?? "",
    availabilityNote: settings.contact.availabilityNote,
    responseTimeNote: settings.contact.responseTimeNote,
    seoTitle: settings.seo.title,
    seoDescription: settings.seo.description,
    canonicalBaseUrl: settings.seo.canonicalBaseUrl,
    projectsTitle: settings.sectionCopy.projectsTitle,
    experienceTitle: settings.sectionCopy.experienceTitle,
    githubTitle: settings.sectionCopy.githubTitle,
    contactTitle: settings.sectionCopy.contactTitle,
    contactCta: settings.sectionCopy.contactCta,
    footerNote: settings.sectionCopy.footerNote,
  };
}

export async function getAboutForAdmin(): Promise<AboutAdminData> {
  await connectDB();
  const about = await AboutPage.findOne({ key: "about" }).lean();
  if (!about) throw new Error("About page content is not configured.");

  return {
    headline: about.headline,
    introduction: about.introduction,
    paragraphs: [...about.paragraphs],
    educationDegree: about.education.degree,
    educationInstitution: about.education.institution,
    educationDetail: about.education.detail,
    educationPeriod: about.education.period,
    currentFocus: about.currentFocus,
    principles: about.principles.map((principle) => ({ title: principle.title, description: principle.description })),
  };
}

export async function getProjectsForAdmin(): Promise<ProjectAdminData[]> {
  await connectDB();
  const projects = await Project.find().sort({ order: 1, publishedAt: -1 }).lean();
  return projects.map((project) => ({
    id: project._id.toString(),
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    features: [...project.features],
    technologies: [...project.technologies],
    liveUrl: project.liveUrl ?? "",
    githubUrl: project.githubUrl ?? "",
    status: project.status,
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
  return {
    id: project._id.toString(),
    slug: project.slug,
    title: project.title,
    summary: project.summary,
    features: [...project.features],
    technologies: [...project.technologies],
    liveUrl: project.liveUrl ?? "",
    githubUrl: project.githubUrl ?? "",
    status: project.status,
    isFeatured: project.isFeatured,
    order: project.order,
    updatedAt: new Date(project.updatedAt).toISOString(),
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

export async function getSocialLinksForAdmin(): Promise<SocialLinkAdminData[]> {
  await connectDB();
  const socials = await SocialLink.find().sort({ order: 1 }).lean();
  return socials.map((social) => ({
    id: social._id.toString(),
    platform: social.platform,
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
    url: social.url,
    isActive: social.isActive,
    order: social.order,
    updatedAt: new Date(social.updatedAt).toISOString(),
  };
}
