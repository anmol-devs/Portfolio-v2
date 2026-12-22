export type RateLimitPolicy = {
  id: string;
  limit: number;
  windowSeconds: number;
};

export const RATE_LIMIT_POLICIES = Object.freeze({
  login: { id: "login", limit: 5, windowSeconds: 15 * 60 },
  totp: { id: "totp", limit: 5, windowSeconds: 15 * 60 },
  passwordReset: { id: "password-reset", limit: 3, windowSeconds: 60 * 60 },
  contactBurst: { id: "contact-burst", limit: 3, windowSeconds: 10 * 60 },
  contactDaily: { id: "contact-daily", limit: 20, windowSeconds: 24 * 60 * 60 },
  contactGlobalDaily: { id: "contact-global-daily", limit: 100, windowSeconds: 24 * 60 * 60 },
  adminUpload: { id: "admin-upload", limit: 20, windowSeconds: 60 * 60 },
  adminMutation: { id: "admin-mutation", limit: 60, windowSeconds: 60 },
  cspReport: { id: "csp-report", limit: 30, windowSeconds: 60 },
  analyticsPageview: { id: "analytics-pageview", limit: 120, windowSeconds: 60 },
  musicLyrics: { id: "music-lyrics", limit: 120, windowSeconds: 60 },
} satisfies Record<string, RateLimitPolicy>);

export type RateLimitPolicyName = keyof typeof RATE_LIMIT_POLICIES;
