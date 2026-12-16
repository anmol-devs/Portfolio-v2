import type { AnalyticsDevice, AnalyticsSource } from "@/lib/analytics";
import {
  addDateStringDays,
  enumerateDateStrings,
  getIndiaDateString,
} from "@/lib/ist-date";
import type {
  AnalyticsSummary,
  SiteReadiness,
  SiteReadinessCheck,
} from "@/server/admin/analytics/types";

export type AnalyticsDailyInput = {
  date: string;
  path: string;
  views: number;
  devices?: { desktop?: number; mobile?: number; tablet?: number };
  sources?: { direct?: number; search?: number; social?: number; referral?: number };
  timeSlots?: number[];
};

export type InquiryInput = {
  type?: "direct_contact" | "book_call";
  createdAt: Date | string;
  repliedAt?: Date | string | null;
};

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

function percentageDelta(current: number, previous: number) {
  if (previous <= 0) return null;
  return round1(((current - previous) / previous) * 100);
}

function inquiryDate(value: Date | string) {
  return getIndiaDateString(new Date(value));
}

function monthIndex(dateString: string) {
  return Number(dateString.slice(5, 7)) - 1;
}

function emptyMonths() {
  return Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    pageViews: 0,
    inquiries: 0,
    bookCalls: 0,
    directContacts: 0,
  }));
}

export function buildAnalyticsSummary(input: {
  rangeDays: number;
  today: string;
  analytics: readonly AnalyticsDailyInput[];
  inquiries: readonly InquiryInput[];
}): AnalyticsSummary {
  const { rangeDays, today, analytics, inquiries } = input;
  const endDate = today;
  const startDate = addDateStringDays(endDate, -(rangeDays - 1));
  const previousEnd = addDateStringDays(startDate, -1);
  const previousStart = addDateStringDays(startDate, -rangeDays);
  const dates = enumerateDateStrings(startDate, endDate);
  const dateSet = new Set(dates);
  const previousSet = new Set(enumerateDateStrings(previousStart, previousEnd));

  const periodAnalytics = analytics.filter((row) => dateSet.has(row.date));
  const previousAnalytics = analytics.filter((row) => previousSet.has(row.date));
  const pageViews = periodAnalytics.reduce((sum, row) => sum + row.views, 0);
  const previousPageViews = previousAnalytics.reduce((sum, row) => sum + row.views, 0);

  const dailyMap = new Map(dates.map((date) => [date, { date, pageViews: 0, inquiries: 0, bookCalls: 0, directContacts: 0 }]));
  const topPageMap = new Map<string, number>();
  const sources: Record<AnalyticsSource, number> = { direct: 0, search: 0, social: 0, referral: 0 };
  const devices: Record<AnalyticsDevice, number> = { desktop: 0, mobile: 0, tablet: 0 };
  const heatmap = Array.from({ length: 7 }, () => [0, 0, 0, 0]);

  for (const row of periodAnalytics) {
    const day = dailyMap.get(row.date);
    if (day) day.pageViews += row.views;
    topPageMap.set(row.path, (topPageMap.get(row.path) ?? 0) + row.views);
    sources.direct += row.sources?.direct ?? 0;
    sources.search += row.sources?.search ?? 0;
    sources.social += row.sources?.social ?? 0;
    sources.referral += row.sources?.referral ?? 0;
    devices.desktop += row.devices?.desktop ?? 0;
    devices.mobile += row.devices?.mobile ?? 0;
    devices.tablet += row.devices?.tablet ?? 0;
    const weekday = (new Date(`${row.date}T00:00:00.000Z`).getUTCDay() + 6) % 7;
    for (let slot = 0; slot < 4; slot += 1) heatmap[weekday][slot] += row.timeSlots?.[slot] ?? 0;
  }

  let totalInquiries = 0;
  let directContact = 0;
  let bookCall = 0;
  let replied = 0;
  let previousTotal = 0;
  let previousReplied = 0;

  for (const inquiry of inquiries) {
    const date = inquiryDate(inquiry.createdAt);
    const isBooking = inquiry.type === "book_call";
    if (dateSet.has(date)) {
      totalInquiries += 1;
      if (isBooking) bookCall += 1;
      else directContact += 1;
      if (inquiry.repliedAt) replied += 1;
      const day = dailyMap.get(date);
      if (day) {
        day.inquiries += 1;
        if (isBooking) day.bookCalls += 1;
        else day.directContacts += 1;
      }
    } else if (previousSet.has(date)) {
      previousTotal += 1;
      if (inquiry.repliedAt) previousReplied += 1;
    }
  }

  const currentYear = Number(today.slice(0, 4));
  const previousYear = currentYear - 1;
  const currentMonths = emptyMonths();
  const previousMonths = emptyMonths();
  let totalYearPageViews = 0;
  let totalYearInquiries = 0;

  for (const row of analytics) {
    const year = Number(row.date.slice(0, 4));
    const month = monthIndex(row.date);
    if (year === currentYear) {
      currentMonths[month].pageViews += row.views;
      totalYearPageViews += row.views;
    } else if (year === previousYear) {
      previousMonths[month].pageViews += row.views;
    }
  }
  for (const inquiry of inquiries) {
    const date = inquiryDate(inquiry.createdAt);
    const year = Number(date.slice(0, 4));
    const month = monthIndex(date);
    const isBooking = inquiry.type === "book_call";
    if (year === currentYear) {
      currentMonths[month].inquiries += 1;
      if (isBooking) currentMonths[month].bookCalls += 1;
      else currentMonths[month].directContacts += 1;
      totalYearInquiries += 1;
    } else if (year === previousYear) {
      previousMonths[month].inquiries += 1;
      if (isBooking) previousMonths[month].bookCalls += 1;
      else previousMonths[month].directContacts += 1;
    }
  }

  const currentResponseRate = totalInquiries > 0 ? round1((replied / totalInquiries) * 100) : 0;
  const priorResponseRate = previousTotal > 0 ? round1((previousReplied / previousTotal) * 100) : 0;

  const topPages = [...topPageMap.entries()]
    .map(([path, views]) => ({ path, views, share: pageViews > 0 ? round1((views / pageViews) * 100) : 0 }))
    .sort((left, right) => right.views - left.views || left.path.localeCompare(right.path))
    .slice(0, 8);

  return {
    rangeDays,
    startDate,
    endDate,
    pageViews,
    pageViewsDelta: percentageDelta(pageViews, previousPageViews),
    inquiries: {
      total: totalInquiries,
      directContact,
      bookCall,
      replied,
      responseRate: currentResponseRate,
      delta: percentageDelta(totalInquiries, previousTotal),
      responseDeltaPts: previousTotal > 0 ? round1(currentResponseRate - priorResponseRate) : null,
    },
    daily: dates.map((date) => dailyMap.get(date)!),
    monthly: {
      currentYear,
      previousYear,
      current: currentMonths,
      previous: previousMonths,
      averagePageViews: Math.round(totalYearPageViews / 12),
      totalPageViews: totalYearPageViews,
      totalInquiries: totalYearInquiries,
    },
    topPages,
    sources,
    devices,
    heatmap,
  };
}

export function buildSiteReadiness(flags: {
  homepageProjects: number;
  resumeReady: boolean;
  heroReady: boolean;
  socialsReady: boolean;
  defaultMusicReady: boolean;
}): SiteReadiness {
  const checks: SiteReadinessCheck[] = [
    { id: "projects", label: "Three homepage projects selected", done: flags.homepageProjects >= 3, points: 20, href: "/admin/projects" },
    { id: "resume", label: "Resume PDF attached", done: flags.resumeReady, points: 20, href: "/admin/settings?tab=media" },
    { id: "hero", label: "Hero artwork and portrait attached", done: flags.heroReady, points: 20, href: "/admin/settings?tab=media" },
    { id: "social", label: "Core social links active", done: flags.socialsReady, points: 20, href: "/admin/settings?tab=social" },
    { id: "music", label: "Default track has playable audio", done: flags.defaultMusicReady, points: 20, href: "/admin/music" },
  ];
  const score = checks.reduce((sum, check) => sum + (check.done ? check.points : 0), 0);
  const next = checks.find((check) => !check.done);
  return {
    score,
    checks,
    heading: score === 100 ? "Ready to share" : score >= 60 ? "Almost there" : "Needs attention",
    message: next ? `Next: ${next.label.toLowerCase()}.` : "Every portfolio check is complete.",
    ctaLabel: next ? "Fix next item" : "Review settings",
    ctaHref: next?.href ?? "/admin/settings",
  };
}
