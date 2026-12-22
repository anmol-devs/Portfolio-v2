import { describe, expect, it } from "vitest";
import { classifyReferrer, getDeviceClassForWidth, isBotUserAgent, normalizeAnalyticsPath } from "@/lib/analytics";
import { getIndiaDateString, getIndiaTimeSlotIndex } from "@/lib/ist-date";
import { buildAnalyticsSummary, buildSiteReadiness } from "@/server/admin/analytics/aggregate";

describe("analytics primitives", () => {
  it("normalizes only public portfolio paths", () => {
    expect(normalizeAnalyticsPath("/projects/crodonian?ref=x#top")).toBe("/projects/crodonian");
    expect(normalizeAnalyticsPath("/privacy/")).toBe("/privacy");
    expect(normalizeAnalyticsPath("/about/")).toBeNull();
    expect(normalizeAnalyticsPath("/admin")).toBeNull();
    expect(normalizeAnalyticsPath("/projects/a/b")).toBeNull();
  });

  it("classifies referrers, devices and bots", () => {
    expect(classifyReferrer("", "portfolio.dev")).toBe("direct");
    expect(classifyReferrer("https://portfolio.dev/contact", "portfolio.dev")).toBe("direct");
    expect(classifyReferrer("https://www.google.com/search?q=x")).toBe("search");
    expect(classifyReferrer("https://x.com/example")).toBe("social");
    expect(classifyReferrer("https://news.ycombinator.com/item")).toBe("referral");
    expect(getDeviceClassForWidth(390)).toBe("mobile");
    expect(getDeviceClassForWidth(768)).toBe("tablet");
    expect(getDeviceClassForWidth(1440)).toBe("desktop");
    expect(isBotUserAgent("Mozilla/5.0 Googlebot/2.1")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 Chrome/130")).toBe(false);
  });

  it("uses Asia/Kolkata dates and six-hour time slots", () => {
    expect(getIndiaDateString(new Date("2026-12-16T20:00:00.000Z"))).toBe("2026-12-17");
    expect(getIndiaTimeSlotIndex(new Date("2026-12-16T20:00:00.000Z"))).toBe(0);
    expect(getIndiaTimeSlotIndex(new Date("2026-12-16T04:00:00.000Z"))).toBe(1);
  });
});

describe("analytics aggregation", () => {
  it("computes range metrics, trends, heatmap, sources and inquiry mix", () => {
    const summary = buildAnalyticsSummary({
      rangeDays: 7,
      today: "2026-12-16",
      analytics: [
        { date: "2026-12-15", path: "/", views: 10, devices: { desktop: 6, mobile: 4 }, sources: { direct: 7, search: 3 }, timeSlots: [1, 2, 0, 0] },
        { date: "2026-12-15", path: "/projects", views: 5, devices: { desktop: 2, mobile: 3 }, sources: { social: 5 }, timeSlots: [0, 0, 1, 0] },
        { date: "2026-12-08", path: "/", views: 5, devices: { desktop: 5 }, sources: { direct: 5 }, timeSlots: [1, 0, 0, 0] },
      ],
      inquiries: [
        { type: "book_call", createdAt: "2026-12-15T10:00:00.000Z", repliedAt: "2026-12-15T12:00:00.000Z" },
        { type: "direct_contact", createdAt: "2026-12-14T10:00:00.000Z" },
        { type: "direct_contact", createdAt: "2026-12-08T10:00:00.000Z", repliedAt: "2026-12-08T12:00:00.000Z" },
      ],
    });

    expect(summary.pageViews).toBe(15);
    expect(summary.pageViewsDelta).toBe(200);
    expect(summary.inquiries).toMatchObject({ total: 2, bookCall: 1, directContact: 1, replied: 1, responseRate: 50, delta: 100, responseDeltaPts: -50 });
    expect(summary.topPages[0]).toMatchObject({ path: "/", views: 10 });
    expect(summary.sources).toMatchObject({ direct: 7, search: 3, social: 5, referral: 0 });
    expect(summary.devices).toMatchObject({ desktop: 8, mobile: 7, tablet: 0 });
    expect(summary.heatmap[1][1]).toBe(2);
    expect(summary.monthly.current[11].pageViews).toBe(20);
  });

  it("computes the five equal readiness checks", () => {
    const allDone = buildSiteReadiness({ homepageProjects: 3, resumeReady: true, heroReady: true, socialsReady: true, defaultMusicReady: true });
    expect(allDone.score).toBe(100);
    expect(allDone.checks).toHaveLength(5);
    const partial = buildSiteReadiness({ homepageProjects: 1, resumeReady: true, heroReady: false, socialsReady: true, defaultMusicReady: false });
    expect(partial.score).toBe(40);
    expect(partial.message).toContain("homepage projects");
  });
});
