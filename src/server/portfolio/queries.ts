import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connectDB } from "@/server/db/connection";
import { AboutPage, Experience, Project, SiteSettings, SocialLink } from "@/server/db/models";
import type {
  AboutPageData,
  AboutView,
  ExperienceView,
  HomePageData,
  ProjectView,
  SiteView,
} from "@/features/public-home/types";
import { siteConfig } from "@/config/site";
import { PORTFOLIO_CACHE_TAGS } from "@/server/portfolio/cache-tags";

const projectCovers = {
  crodonian: "agency",
  "staywise-ai": "hotel",
  "intervor-ai": "interview",
} as const;

function projectCover(slug: string, index: number): ProjectView["cover"] {
  const knownCover = projectCovers[slug as keyof typeof projectCovers];
  if (knownCover) return knownCover;

  const fallbacks: ProjectView["cover"][] = ["agency", "hotel", "interview"];
  return fallbacks[index % fallbacks.length] ?? "agency";
}

function formatMonthYear(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function formatExperiencePeriod(startDate: Date, endDate?: Date | null, isCurrent = false) {
  const start = formatMonthYear(new Date(startDate));
  if (isCurrent) return `${start} - Present`;
  if (!endDate) return start;

  const end = formatMonthYear(new Date(endDate));
  return start === end ? start : `${start} - ${end}`;
}

export async function getSiteView(): Promise<SiteView> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.siteSettings, PORTFOLIO_CACHE_TAGS.socialLinks);

  await connectDB();

  const [settings, socials] = await Promise.all([
    SiteSettings.findOne({ key: "site" }).lean(),
    SocialLink.find({ isActive: true }).sort({ order: 1 }).lean(),
  ]);

  if (!settings) {
    throw new Error("Site settings are not configured");
  }

  return {
    profile: {
      name: settings.ownerName,
      role: settings.professionalTitle,
      availability: settings.availability.label,
      location: settings.location,
      tagline: settings.hero.tagline,
      focus: settings.hero.focus,
      email: settings.contact.email,
      availabilityNote: settings.contact.availabilityNote,
      resumeUrl: "/resume",
      socials: socials.map((social) => ({ platform: social.platform, href: social.url })),
    },
    sectionCopy: {
      projectsTitle: settings.sectionCopy.projectsTitle,
      experienceTitle: settings.sectionCopy.experienceTitle,
      githubTitle: settings.sectionCopy.githubTitle,
      contactTitle: settings.sectionCopy.contactTitle,
      contactCta: settings.sectionCopy.contactCta,
      footerNote: settings.sectionCopy.footerNote,
    },
    seo: {
      title: settings.seo.title,
      description: settings.seo.description,
      canonicalBaseUrl: settings.seo.canonicalBaseUrl,
    },
  };
}

export async function getProjectsView(): Promise<ProjectView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.projects);

  await connectDB();

  const projects = await Project.find({ status: "published" }).sort({ order: 1, publishedAt: -1 }).lean();

  return projects.map((project, index) => ({
    id: project.slug,
    title: project.title,
    description: project.summary,
    features: project.features,
    technologies: project.technologies,
    liveUrl: project.liveUrl || undefined,
    githubUrl: project.githubUrl || undefined,
    status: "Live",
    cover: projectCover(project.slug, index),
  }));
}

export async function getExperiencesView(): Promise<ExperienceView[]> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.experience);

  await connectDB();

  const experiences = await Experience.find({ isVisible: true }).sort({ order: 1, startDate: -1 }).lean();

  return experiences.map((experience) => ({
    company: experience.company,
    role: experience.role,
    period: formatExperiencePeriod(experience.startDate, experience.endDate, experience.isCurrent),
    location: experience.location,
    description: experience.description,
    contributions: experience.contributions,
    technologies: experience.technologies,
  }));
}

export async function getAboutPageView(): Promise<AboutView> {
  "use cache";
  cacheLife("max");
  cacheTag(PORTFOLIO_CACHE_TAGS.aboutPage);

  await connectDB();

  const about = await AboutPage.findOne({ key: "about" }).lean();
  if (!about) {
    throw new Error("About page content is not configured");
  }

  return {
    headline: about.headline,
    introduction: about.introduction,
    paragraphs: about.paragraphs,
    education: {
      degree: about.education.degree,
      institution: about.education.institution,
      detail: about.education.detail,
      period: about.education.period,
    },
    currentFocus: about.currentFocus,
    principles: about.principles.map((principle) => ({
      title: principle.title,
      description: principle.description,
    })),
  };
}

export async function getHomePageData(): Promise<HomePageData> {
  const [site, projects, experiences] = await Promise.all([
    getSiteView(),
    getProjectsView(),
    getExperiencesView(),
  ]);

  return {
    site,
    projects,
    experiences,
    githubUsername: siteConfig.githubUsername,
  };
}

export async function getAboutPageData(): Promise<AboutPageData> {
  const [site, about] = await Promise.all([getSiteView(), getAboutPageView()]);
  return { site, about };
}
