import type { AnalyticsDevice, AnalyticsSource } from "@/lib/analytics";

export type AnalyticsRangeDays = 7 | 30 | 90 | 365;

export type MonthlyAnalyticsPoint = {
  month: number;
  pageViews: number;
  inquiries: number;
  bookCalls: number;
  directContacts: number;
};

export type AnalyticsSummary = {
  rangeDays: number;
  startDate: string;
  endDate: string;
  pageViews: number;
  pageViewsDelta: number | null;
  inquiries: {
    total: number;
    directContact: number;
    bookCall: number;
    replied: number;
    responseRate: number;
    delta: number | null;
    responseDeltaPts: number | null;
  };
  daily: Array<{
    date: string;
    pageViews: number;
    inquiries: number;
    bookCalls: number;
    directContacts: number;
  }>;
  monthly: {
    currentYear: number;
    previousYear: number;
    current: MonthlyAnalyticsPoint[];
    previous: MonthlyAnalyticsPoint[];
    averagePageViews: number;
    totalPageViews: number;
    totalInquiries: number;
  };
  topPages: Array<{ path: string; views: number; share: number }>;
  sources: Record<AnalyticsSource, number>;
  devices: Record<AnalyticsDevice, number>;
  heatmap: number[][];
};

export type SiteReadinessCheck = {
  id: "projects" | "resume" | "hero" | "social" | "music";
  label: string;
  done: boolean;
  points: number;
  href: string;
};

export type SiteReadiness = {
  score: number;
  checks: SiteReadinessCheck[];
  heading: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
};

export type DashboardSnapshot = {
  analytics: AnalyticsSummary;
  projects: {
    total: number;
    published: number;
    draft: number;
    archived: number;
    homepageSelected: number;
  };
  readiness: SiteReadiness;
  inbox: {
    total: number;
    unread: number;
    replied: number;
    bookCall: number;
    directContact: number;
    bookCallUnread: number;
    directContactUnread: number;
  };
};

export type AnalyticsPageSnapshot = {
  analytics: AnalyticsSummary;
  inbox: DashboardSnapshot["inbox"];
};
