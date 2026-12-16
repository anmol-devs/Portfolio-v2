import type { RichText } from "@/lib/rich-text";

export type SocialPlatform = "LinkedIn" | "GitHub" | "X" | "Other";

export type SocialLinkView = {
  platform: SocialPlatform;
  label?: string;
  href: string;
};

export type ProjectView = {
  id: string;
  title: string;
  description: string;
  category: string;
  caseStudy: {
    tagline: string;
    taglineRich: RichText;
    paragraphs: readonly string[];
    paragraphsRich: readonly RichText[];
    imageCaptions: readonly string[];
    imageCaptionsRich: readonly RichText[];
    images: readonly MediaImageView[];
  };
  features: readonly string[];
  technologies: readonly string[];
  liveUrl?: string;
  githubUrl?: string;
  status: "Live" | "Building";
  cover?: MediaImageView;
};

export type TechnologyView = {
  id: string;
  label: string;
  iconKey: TechnologyIconKey;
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
  responseTimeNote: string;
  resumeUrl: string;
  socials: readonly SocialLinkView[];
};

export type MediaImageView = {
  src: string;
  width: number;
  height: number;
  alt: string;
};

export type MusicTrackView = {
  id: string;
  title: string;
  artist: string;
  language: string;
  durationSeconds?: number;
  cover?: MediaImageView;
  audioUrl?: string;
  audioMimeType?: string;
  hasLyrics: boolean;
  isDefault?: boolean;
};

export type MusicLyricLine = {
  timeSeconds: number;
  text: string;
};

export type MusicPlaylistView = {
  language: string;
  label: string;
  tracks: readonly MusicTrackView[];
};

export type HeroImageView = MediaImageView;

export type HeroView = {
  artwork?: HeroImageView;
  portrait?: HeroImageView;
  rotatingRoles: readonly string[];
  hireLabel: string;
};

export type SectionCopyView = {
  aboutTitle: string;
  techStackTitle: string;
  projectsTitle: string;
  experienceTitle: string;
  githubTitle: string;
  musicTitle: string;
  musicIntro: string;
  musicIntroRich: RichText;
  contactTitle: string;
  contactCta: string;
  footerNote: string;
};

export type SeoView = {
  title: string;
  description: string;
  canonicalBaseUrl: string;
};

export type GitHubActivityView = {
  username: string;
  profileUrl: string;
  days: Array<{ date: string; count: number }>;
  available: boolean;
};

export type SiteView = {
  profile: ProfileView;
  hero: HeroView;
  sectionCopy: SectionCopyView;
  homepageCopy: {
    aboutParagraphs: readonly RichText[];
    projectParagraphs: readonly RichText[];
  };
  seo: SeoView;
};

export type AboutView = {
  headline: string;
  introduction: string;
  paragraphs: readonly string[];
  paragraphsRich: readonly RichText[];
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
  githubActivity: GitHubActivityView;
  music: readonly MusicPlaylistView[];
};

export type AboutPageData = {
  site: SiteView;
  about: AboutView;
};

export type ResumeDocumentView = {
  url: string;
  downloadUrl: string;
  fileName: string;
  updatedAt: string | null;
  sizeLabel: string;
};

export type ResumePageData = {
  site: SiteView;
  resume: ResumeDocumentView | null;
};
import type { TechnologyIconKey } from "@/config/technology-icons";

