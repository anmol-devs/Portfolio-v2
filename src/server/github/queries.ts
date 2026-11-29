import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { GitHubActivityView } from "@/features/public-home/types";
import { parseGitHubContributionsHtml } from "@/server/github/contributions";
import { PORTFOLIO_CACHE_TAGS } from "@/server/portfolio/cache-tags";

const GITHUB_PROFILE_BASE = "https://github.com";

export async function getGitHubActivityView(username: string): Promise<GitHubActivityView> {
  "use cache";
  cacheLife("hours");
  cacheTag(PORTFOLIO_CACHE_TAGS.githubActivity);

  const profileUrl = `${GITHUB_PROFILE_BASE}/${encodeURIComponent(username)}`;
  try {
    const response = await fetch(`${GITHUB_PROFILE_BASE}/users/${encodeURIComponent(username)}/contributions`, {
      headers: {
        Accept: "text/html",
        "User-Agent": "Anmol-Portfolio/2.0 (+https://builtbyanmol.dev)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { username, profileUrl, days: [], available: false };
    const html = await response.text();
    if (html.length > 2_500_000) return { username, profileUrl, days: [], available: false };
    const days = parseGitHubContributionsHtml(html);
    return { username, profileUrl, days, available: days.length >= 300 };
  } catch {
    return { username, profileUrl, days: [], available: false };
  }
}
