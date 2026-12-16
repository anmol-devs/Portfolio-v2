export const ANALYTICS_DEVICES = ["desktop", "mobile", "tablet"] as const;
export type AnalyticsDevice = (typeof ANALYTICS_DEVICES)[number];

export const ANALYTICS_SOURCES = ["direct", "search", "social", "referral"] as const;
export type AnalyticsSource = (typeof ANALYTICS_SOURCES)[number];

const PUBLIC_PATHS = new Set(["/", "/about", "/projects", "/contact", "/resume", "/privacy"]);

export function normalizeAnalyticsPath(input: string) {
  const raw = input.trim().split(/[?#]/)[0];
  if (!raw.startsWith("/") || raw.length > 160) return null;
  const path = raw.length > 1 ? raw.replace(/\/+$/, "") : "/";
  if (PUBLIC_PATHS.has(path)) return path;
  const projectMatch = path.match(/^\/projects\/([a-z0-9]+(?:-[a-z0-9]+)*)$/i);
  if (projectMatch && projectMatch[1].length <= 80) return `/projects/${projectMatch[1].toLowerCase()}`;
  return null;
}

export function getDeviceClassForWidth(width: number): AnalyticsDevice {
  if (width < 640) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

const SEARCH_HOSTS = ["google.", "bing.", "duckduckgo.", "yahoo.", "search.yahoo.", "ecosia.", "brave.com"];
const SOCIAL_HOSTS = ["x.com", "twitter.com", "t.co", "linkedin.com", "facebook.com", "instagram.com", "reddit.com", "tiktok.com", "youtube.com", "threads.net", "discord."];

export function classifyReferrer(referrer: string | undefined | null, currentHost?: string): AnalyticsSource {
  const value = referrer?.trim();
  if (!value) return "direct";
  let host = "";
  try {
    host = new URL(value.includes("://") ? value : `https://${value}`).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (!host) return "direct";
  const ownHost = currentHost?.toLowerCase().replace(/^www\./, "");
  if (ownHost && host === ownHost) return "direct";
  if (SEARCH_HOSTS.some((entry) => host.includes(entry))) return "search";
  if (SOCIAL_HOSTS.some((entry) => host === entry || host.endsWith(`.${entry}`) || host.includes(entry))) return "social";
  return "referral";
}

export function isBotUserAgent(userAgent: string | null | undefined) {
  if (!userAgent) return false;
  return /\b(bot|crawler|spider|slurp)\b|googlebot|bingbot|yandexbot|duckduckbot|headlesschrome|puppeteer|playwright|facebookexternalhit|slackbot|discordbot|whatsapp/i.test(userAgent);
}
