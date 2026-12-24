import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import { PORTFOLIO_CACHE_TAGS } from "@/server/portfolio/cache-tags";

export type PortfolioContentKind = "site" | "projects" | "tech-stack" | "experience" | "music" | "testimonials" | "social" | "media" | "github";

const invalidationMap: Record<PortfolioContentKind, string[]> = {
  site: [PORTFOLIO_CACHE_TAGS.siteSettings],
  projects: [PORTFOLIO_CACHE_TAGS.projects],
  "tech-stack": [PORTFOLIO_CACHE_TAGS.techStack],
  experience: [PORTFOLIO_CACHE_TAGS.experience],
  music: [PORTFOLIO_CACHE_TAGS.music],
  testimonials: [PORTFOLIO_CACHE_TAGS.testimonials],
  social: [PORTFOLIO_CACHE_TAGS.socialLinks, PORTFOLIO_CACHE_TAGS.siteSettings],
  media: [PORTFOLIO_CACHE_TAGS.media, PORTFOLIO_CACHE_TAGS.projects, PORTFOLIO_CACHE_TAGS.siteSettings, PORTFOLIO_CACHE_TAGS.music, PORTFOLIO_CACHE_TAGS.testimonials],
  github: [PORTFOLIO_CACHE_TAGS.githubActivity],
};

const pathMap: Record<PortfolioContentKind, string[]> = {
  site: ["/", "/resume"],
  projects: ["/"],
  "tech-stack": ["/"],
  experience: ["/"],
  music: ["/"],
  testimonials: ["/"],
  social: ["/"],
  media: ["/", "/resume"],
  github: ["/"],
};

export function invalidatePortfolioContent(kinds: PortfolioContentKind[]) {
  const tags = new Set(kinds.flatMap((kind) => invalidationMap[kind]));
  const paths = new Set(kinds.flatMap((kind) => pathMap[kind]));
  for (const tag of tags) updateTag(tag);
  for (const path of paths) revalidatePath(path);
  if (kinds.includes("site") || kinds.includes("media")) revalidatePath("/", "layout");
}
