import dotenv from "dotenv";
import mongoose from "mongoose";
import { AboutPage, Experience, Project, SiteSettings, SocialLink, TechStackItem } from "../src/server/db/models/index.js";
import {
  previewAbout,
  previewExperience,
  previewProfile,
  previewProjects,
  previewTechStack,
} from "../src/features/public-home/data/preview-content.js";
import type { ProjectView } from "../src/features/public-home/types.js";
import {
  DEFAULT_HERO_ROTATING_ROLES,
  DEFAULT_HERO_TAGLINE,
  DEFAULT_HIRE_LABEL,
} from "../src/config/hero.js";
import { PROJECT_SHOWCASE_DEFAULTS } from "../src/config/portfolio-showcase.js";
import { PROJECT_CASE_STUDIES } from "../src/config/project-case-studies.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function projectStatus(project: ProjectView) {
  return project.status === "Live" ? "published" : "draft";
}

async function main() {
  const apply = process.argv.includes("--apply");
  const allowProduction = process.argv.includes("--allow-production");
  const uri = requireEnv("MONGODB_URI");
  const dbName = requireEnv("MONGODB_DB_NAME");

  if (dbName === "portfolio_prod" && !allowProduction) {
    throw new Error("Refusing to seed portfolio_prod without --allow-production");
  }

  const canonicalBaseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

  const siteSettings = {
    key: "site" as const,
    ownerName: previewProfile.name,
    professionalTitle: previewProfile.role,
    location: previewProfile.location,
    availability: { label: previewProfile.availability, isAvailable: true },
    hero: {
      tagline: DEFAULT_HERO_TAGLINE,
      focus: previewProfile.focus,
      rotatingRoles: [...DEFAULT_HERO_ROTATING_ROLES],
      hireLabel: DEFAULT_HIRE_LABEL,
    },
    contact: {
      email: previewProfile.email,
      availabilityNote: previewProfile.availabilityNote,
      responseTimeNote: "I typically reply within 24 hours.",
    },
    seo: {
      title: `${previewProfile.name} | ${previewProfile.role}`,
      description: "Portfolio of Anmol Singh, a Full Stack Developer building database-backed web products.",
      canonicalBaseUrl,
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
    resume: {},
  };

  const aboutPage = {
    key: "about" as const,
    headline: previewAbout.headline,
    introduction: previewAbout.introduction,
    paragraphs: [...previewAbout.paragraphs],
    education: previewAbout.education,
    currentFocus: previewAbout.currentFocus,
    principles: previewAbout.principles.map((principle) => ({ ...principle })),
  };

  const projects = previewProjects.map((project, index) => ({
    slug: project.id,
    title: project.title,
    summary: project.description,
    category: PROJECT_SHOWCASE_DEFAULTS[project.id]?.category ?? "Project",
    caseStudy: PROJECT_CASE_STUDIES[project.id],
    features: project.features,
    technologies: project.technologies,
    liveUrl: project.liveUrl,
    githubUrl: project.githubUrl,
    status: projectStatus(project),
    launchStatus: PROJECT_SHOWCASE_DEFAULTS[project.id]?.launchStatus ?? "live",
    isFeatured: true,
    order: index,
    publishedAt: projectStatus(project) === "published" ? new Date() : undefined,
  }));

  const experienceDates = [
    { startDate: new Date("2026-07-01T00:00:00.000Z"), endDate: new Date("2026-07-15T00:00:00.000Z") },
    { startDate: new Date("2026-07-05T00:00:00.000Z"), endDate: new Date("2026-08-05T00:00:00.000Z") },
  ];

  const experiences = previewExperience.map((experience, index) => ({
    company: experience.company,
    role: experience.role,
    startDate: experienceDates[index]?.startDate ?? new Date(),
    endDate: experienceDates[index]?.endDate,
    isCurrent: false,
    location: experience.location,
    description: experience.description,
    contributions: experience.contributions,
    technologies: experience.technologies,
    isVisible: true,
    order: index,
  }));

  const socialLinks = previewProfile.socials.map((link, index) => ({
    platform: link.platform,
    url: link.href,
    isActive: true,
    order: index,
  }));

  const techStack = previewTechStack.map((item, index) => ({
    label: item.label,
    iconKey: item.iconKey,
    isVisible: true,
    order: index,
  }));

  for (const document of [new SiteSettings(siteSettings), new AboutPage(aboutPage)]) {
    await document.validate();
  }
  for (const document of projects) await new Project(document).validate();
  for (const document of experiences) await new Experience(document).validate();
  for (const document of socialLinks) await new SocialLink(document).validate();
  for (const document of techStack) await new TechStackItem(document).validate();

  if (apply) {
    await mongoose.connect(uri, { dbName, autoIndex: true });

    const existingSettings = await SiteSettings.findOne({ key: "site" }).select({ hero: 1, resume: 1 }).lean();
    await SiteSettings.findOneAndUpdate(
      { key: "site" },
      {
        $set: {
          ...siteSettings,
          hero: {
            ...siteSettings.hero,
            artworkMediaId: existingSettings?.hero.artworkMediaId,
            portraitMediaId: existingSettings?.hero.portraitMediaId,
          },
          resume: existingSettings?.resume ?? siteSettings.resume,
        },
      },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    await AboutPage.findOneAndUpdate({ key: "about" }, { $set: aboutPage }, { upsert: true, runValidators: true });

    for (const project of projects) {
      const existingProject = await Project.findOne({ slug: project.slug }).select({ "caseStudy.galleryMediaIds": 1 }).lean();
      await Project.findOneAndUpdate(
        { slug: project.slug },
        {
          $set: {
            ...project,
            caseStudy: {
              ...project.caseStudy,
              galleryMediaIds: existingProject?.caseStudy?.galleryMediaIds ?? [],
            },
          },
        },
        { upsert: true, runValidators: true },
      );
    }
    for (const experience of experiences) {
      await Experience.findOneAndUpdate(
        { company: experience.company, role: experience.role, startDate: experience.startDate },
        { $set: experience },
        { upsert: true, runValidators: true },
      );
    }
    for (const link of socialLinks) {
      await SocialLink.findOneAndUpdate({ platform: link.platform }, { $set: link }, { upsert: true, runValidators: true });
    }
    for (const item of techStack) {
      await TechStackItem.findOneAndUpdate(
        { label: item.label },
        { $setOnInsert: item },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
    }
  }

  console.log(JSON.stringify({
    mode: apply ? "applied" : "dry-run",
    database: apply ? dbName : null,
    counts: {
      siteSettings: 1,
      aboutPage: 1,
      projects: projects.length,
      experiences: experiences.length,
      socialLinks: socialLinks.length,
      techStack: techStack.length,
    },
  }, null, 2));

  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
