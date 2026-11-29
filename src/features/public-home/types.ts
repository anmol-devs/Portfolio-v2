export type SocialPlatform = "LinkedIn" | "GitHub" | "X";

export type SocialLinkView = {
  platform: SocialPlatform;
  href: string;
};

export type ProjectView = {
  id: string;
  title: string;
  description: string;
  features: readonly string[];
  technologies: readonly string[];
  liveUrl?: string;
  githubUrl?: string;
  status: "Live" | "Building";
  cover: "agency" | "hotel" | "interview";
};

export type ExperienceView = {
  company: string;
  role: string;
  period: string;
  location: string;
  description: string;
  contributions: readonly string[];
  technologies: readonly string[];
};

export type ProfileView = {
  name: string;
  role: string;
  availability: string;
  location: string;
  tagline: string;
  focus: string;
  email: string;
  availabilityNote: string;
  resumeUrl: string;
  socials: readonly SocialLinkView[];
};

export type SectionCopyView = {
  projectsTitle: string;
  experienceTitle: string;
  githubTitle: string;
  contactTitle: string;
  contactCta: string;
  footerNote: string;
};

export type SeoView = {
  title: string;
  description: string;
  canonicalBaseUrl: string;
};

export type SiteView = {
  profile: ProfileView;
  sectionCopy: SectionCopyView;
  seo: SeoView;
};

export type AboutView = {
  headline: string;
  introduction: string;
  paragraphs: readonly string[];
  education: {
    degree: string;
    institution: string;
    detail: string;
    period: string;
  };
  currentFocus: string;
  principles: ReadonlyArray<{
    title: string;
    description: string;
  }>;
};

export type HomePageData = {
  site: SiteView;
  projects: readonly ProjectView[];
  experiences: readonly ExperienceView[];
  githubUsername: string;
};

export type AboutPageData = {
  site: SiteView;
  about: AboutView;
};
