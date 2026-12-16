import "server-only";
import type { Types } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { AnalyticsDaily, ContactMessage, MediaAsset, MusicTrack, Project, SiteSettings, SocialLink } from "@/server/db/models";
import { getMessageCounts } from "@/server/contact/queries";
import { addDateStringDays, getIndiaDateString, istStartOfDayUtc } from "@/lib/ist-date";
import { buildAnalyticsSummary, buildSiteReadiness, type AnalyticsDailyInput, type InquiryInput } from "@/server/admin/analytics/aggregate";
import type {
  AnalyticsPageSnapshot,
  AnalyticsRangeDays,
  DashboardSnapshot,
} from "@/server/admin/analytics/types";

async function loadRawAnalyticsData(ranges: readonly AnalyticsRangeDays[]) {
  await connectDB();
  const today = getIndiaDateString();
  const currentYear = Number(today.slice(0, 4));
  const previousYearStart = `${currentYear - 1}-01-01`;
  const maxRange = Math.max(...ranges);
  const rangeEarliest = addDateStringDays(today, -(maxRange * 2 - 1));
  const earliest = rangeEarliest < previousYearStart ? rangeEarliest : previousYearStart;

  const [analyticsRows, inquiryRows] = await Promise.all([
    AnalyticsDaily.find({ date: { $gte: earliest } }).select({
      date: 1,
      path: 1,
      views: 1,
      devices: 1,
      sources: 1,
      timeSlots: 1,
    }).lean(),
    ContactMessage.find({ createdAt: { $gte: istStartOfDayUtc(earliest) } })
      .select({ type: 1, createdAt: 1, repliedAt: 1 })
      .lean(),
  ]);

  const analytics: AnalyticsDailyInput[] = analyticsRows.map((row) => ({
    date: row.date,
    path: row.path,
    views: row.views ?? 0,
    devices: row.devices,
    sources: row.sources,
    timeSlots: row.timeSlots,
  }));
  const inquiries: InquiryInput[] = inquiryRows.map((row) => ({
    type: row.type ?? "direct_contact",
    createdAt: row.createdAt,
    repliedAt: row.repliedAt,
  }));
  return { today, analytics, inquiries };
}

async function loadProjectsAndReadiness() {
  await connectDB();
  const [projects, settings, socials, defaultTrack] = await Promise.all([
    Project.find().select({ status: 1, isFeatured: 1 }).lean(),
    SiteSettings.findOne({ key: "site" }).select({ hero: 1, resume: 1 }).lean(),
    SocialLink.find({ isActive: true, platform: { $in: ["LinkedIn", "GitHub", "X"] } }).select({ platform: 1 }).lean(),
    MusicTrack.findOne({ isDefault: true, isPublished: true }).select({ audioMediaId: 1 }).lean(),
  ]);

  const projectsSummary = {
    total: projects.length,
    published: projects.filter((project) => project.status === "published").length,
    draft: projects.filter((project) => project.status === "draft").length,
    archived: projects.filter((project) => project.status === "archived").length,
    homepageSelected: projects.filter((project) => project.status === "published" && project.isFeatured).length,
  };

  const mediaIds = [
    settings?.hero?.artworkMediaId,
    settings?.hero?.portraitMediaId,
    settings?.resume?.mediaId,
    defaultTrack?.audioMediaId,
  ].filter((id): id is Types.ObjectId => Boolean(id));
  const media = mediaIds.length
    ? await MediaAsset.find({ _id: { $in: mediaIds }, status: "active" }).select({ _id: 1, kind: 1, mimeType: 1 }).lean()
    : [];
  const activeMedia = new Map(media.map((asset) => [asset._id.toString(), asset]));
  const isActiveKind = (id: Types.ObjectId | undefined | null, kind: "image" | "document" | "audio") =>
    Boolean(id && activeMedia.get(id.toString())?.kind === kind);

  const activePlatforms = new Set(socials.map((social) => social.platform));
  const readiness = buildSiteReadiness({
    homepageProjects: projectsSummary.homepageSelected,
    resumeReady: isActiveKind(settings?.resume?.mediaId, "document"),
    heroReady: isActiveKind(settings?.hero?.artworkMediaId, "image") && isActiveKind(settings?.hero?.portraitMediaId, "image"),
    socialsReady: ["LinkedIn", "GitHub", "X"].every((platform) => activePlatforms.has(platform as "LinkedIn" | "GitHub" | "X")),
    defaultMusicReady: isActiveKind(defaultTrack?.audioMediaId, "audio"),
  });

  return { projects: projectsSummary, readiness };
}

export async function getDashboardSnapshots(ranges: readonly AnalyticsRangeDays[] = [7, 30, 90]) {
  const [{ today, analytics, inquiries }, projectsAndReadiness, inbox] = await Promise.all([
    loadRawAnalyticsData(ranges),
    loadProjectsAndReadiness(),
    getMessageCounts(),
  ]);
  const snapshots: Record<number, DashboardSnapshot> = {};
  for (const rangeDays of ranges) {
    snapshots[rangeDays] = {
      analytics: buildAnalyticsSummary({ rangeDays, today, analytics, inquiries }),
      projects: projectsAndReadiness.projects,
      readiness: projectsAndReadiness.readiness,
      inbox,
    };
  }
  return { snapshots, inbox };
}

export async function getAnalyticsSnapshots(ranges: readonly AnalyticsRangeDays[] = [7, 30, 90, 365]) {
  const [{ today, analytics, inquiries }, inbox] = await Promise.all([
    loadRawAnalyticsData(ranges),
    getMessageCounts(),
  ]);
  const snapshots: Record<number, AnalyticsPageSnapshot> = {};
  for (const rangeDays of ranges) {
    snapshots[rangeDays] = {
      analytics: buildAnalyticsSummary({ rangeDays, today, analytics, inquiries }),
      inbox,
    };
  }
  return { snapshots, inbox };
}
