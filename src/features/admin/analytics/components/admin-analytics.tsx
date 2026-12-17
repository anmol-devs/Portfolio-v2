"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { CalendarDays, Inbox, Info } from "lucide-react";
import { useState } from "react";
import { RollingNumber, SegmentedTabs } from "@/features/admin/components/admin-controls";
import { KpiCard, itemVariants } from "@/features/admin/dashboard/components/admin-dashboard";
import {
  DailyTrafficChart,
  MiniBars,
  MiniDonut,
  MonthlyActivityChart,
  Sparkline,
  TrafficHeatmap,
  TrafficSourcesDonut,
} from "@/features/admin/dashboard/components/chart-primitives";
import type { AnalyticsPageSnapshot } from "@/server/admin/analytics/types";

const EASE = [0.22, 1, 0.36, 1] as const;
const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.03 } },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00.000Z`));
}

const DEVICE_ROWS = [
  { key: "desktop", label: "Desktop" },
  { key: "mobile", label: "Mobile" },
  { key: "tablet", label: "Tablet" },
] as const;

export function AdminAnalytics({ snapshots }: { snapshots: Record<number, AnalyticsPageSnapshot> }) {
  const availableRanges = [7, 30, 90, 365].filter((range) => snapshots[range]);
  const [rangeDays, setRangeDays] = useState(availableRanges.includes(30) ? 30 : availableRanges[0] ?? 7);
  const snapshot = snapshots[rangeDays] ?? snapshots[availableRanges[0]];
  if (!snapshot) return null;
  const { analytics, inbox } = snapshot;
  const totalViews = analytics.pageViews;
  const inquiryRate = totalViews > 0 ? Math.round((analytics.inquiries.total / totalViews) * 1000) / 10 : 0;
  const deviceTotal = DEVICE_ROWS.reduce((sum, device) => sum + analytics.devices[device.key], 0);

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show">
      <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
          <SegmentedTabs
            ariaLabel="Analytics date range"
            value={rangeDays}
            onChange={setRangeDays}
            options={availableRanges.map((range) => ({ value: range, label: range === 365 ? "1 year" : `${range} days` }))}
          />
          <p className="hidden items-center gap-2 text-xs text-ink-muted sm:flex">
            <CalendarDays aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
            {formatDate(analytics.startDate)} – {formatDate(analytics.endDate)} · Asia/Kolkata
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/admin/inquiries" className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-surface px-4 text-xs font-medium text-ink transition-colors hover:border-white/20">
            <Inbox aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            Inquiries
            {inbox.unread > 0 ? <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[0.55rem]">{inbox.unread}</span> : null}
          </Link>
        </div>
      </motion.div>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard
          dark
          label="Page views"
          tooltip="Aggregate first-party page views in the selected range"
          value={analytics.pageViews}
          helper={<span>{analytics.pageViewsDelta === null ? "No prior period data" : `${analytics.pageViewsDelta >= 0 ? "+" : ""}${analytics.pageViewsDelta}% vs previous period`}</span>}
          visual={<Sparkline values={analytics.daily.map((day) => day.pageViews)} />}
          ctaLabel="View public site"
          ctaHref="/"
        />
        <KpiCard
          label="Inquiries"
          tooltip="All typed inquiries received in the selected range"
          value={analytics.inquiries.total}
          helper={<span>{analytics.inquiries.bookCall} Book a Call · {analytics.inquiries.directContact} Direct Contact</span>}
          visual={<MiniBars values={analytics.daily.slice(-7).map((day) => day.inquiries)} />}
          ctaLabel="Open inquiries"
          ctaHref="/admin/inquiries"
        />
        <KpiCard
          label="Inquiry rate"
          tooltip="Inquiries divided by recorded page views in the selected range"
          value={`${inquiryRate}%`}
          helper={<span>Inquiries per recorded page view</span>}
          visual={<Sparkline values={analytics.daily.map((day) => day.inquiries)} />}
          ctaLabel="Review funnel"
          ctaHref="/admin/inquiries"
        />
        <KpiCard
          label="Response rate"
          tooltip="Share of inquiries in this range that have been replied to"
          value={`${analytics.inquiries.responseRate}%`}
          helper={<span>{analytics.inquiries.replied} of {analytics.inquiries.total} replied</span>}
          visual={<MiniDonut value={analytics.inquiries.responseRate} />}
          ctaLabel="Reply to unread"
          ctaHref="/admin/inquiries?filter=unread"
        />
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <DailyTrafficChart daily={analytics.daily} />
        </motion.div>
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <TrafficSourcesDonut sources={analytics.sources} totalViews={totalViews} />
        </motion.div>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-2">
        <motion.section variants={itemVariants} className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
          <div className="flex items-center gap-2">
            <h2 className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">Top pages</h2>
            <span title="Most viewed normalized public routes in this range" className="text-ink-muted/70">
              <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
            </span>
          </div>
          {analytics.topPages.length === 0 ? (
            <p className="mt-8 rounded-2xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-ink-muted">No page views recorded in this range yet.</p>
          ) : (
            <ol className="mt-5 space-y-4">
              {analytics.topPages.map((page, index) => (
                <li key={page.path} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="font-mono text-[0.58rem] text-ink-muted">{String(index + 1).padStart(2, "0")}</span>
                    <span className="truncate text-sm text-ink">{page.path}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[0.62rem] text-ink-muted">
                    <span className="text-ink">{page.views.toLocaleString("en-US")}</span>
                    <span>{page.share}%</span>
                  </div>
                  <div className="col-span-2 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                    <motion.span
                      initial={false}
                      animate={{ scaleX: Math.max(0.01, page.share / 100) }}
                      transition={{ duration: 0.42, ease: EASE }}
                      style={{ originX: 0 }}
                      className="block h-full rounded-full bg-ink"
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </motion.section>

        <motion.section variants={itemVariants} className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
          <div className="flex items-center gap-2">
            <h2 className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">Devices &amp; inquiry mix</h2>
            <span title="Device class and inquiry type from recorded public activity" className="text-ink-muted/70">
              <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
            </span>
          </div>
          <div className="mt-5 space-y-4">
            {DEVICE_ROWS.map((device) => {
              const count = analytics.devices[device.key];
              const share = deviceTotal > 0 ? Math.round((count / deviceTotal) * 100) : 0;
              return (
                <div key={device.key} className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 text-xs">
                  <span className="text-ink-muted">{device.label}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-surface-raised">
                    <motion.span
                      initial={false}
                      animate={{ scaleX: Math.max(0.01, share / 100) }}
                      transition={{ duration: 0.42, ease: EASE }}
                      style={{ originX: 0 }}
                      className="block h-full rounded-full bg-ink"
                    />
                  </span>
                  <span className="w-16 text-right font-mono text-[0.62rem] text-ink-muted"><span className="text-ink">{count.toLocaleString("en-US")}</span> · {share}%</span>
                </div>
              );
            })}
          </div>
          <div className="mt-6 border-t border-white/[0.08] pt-5">
            <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">Inquiry mix</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-canvas p-4">
                <p className="text-xs text-ink-muted">Book a Call</p>
                <RollingNumber value={analytics.inquiries.bookCall} className="mt-2 block font-geist text-3xl font-semibold tracking-[-0.04em] text-ink" />
              </div>
              <div className="rounded-2xl border border-white/10 bg-canvas p-4">
                <p className="text-xs text-ink-muted">Direct Contact</p>
                <RollingNumber value={analytics.inquiries.directContact} className="mt-2 block font-geist text-3xl font-semibold tracking-[-0.04em] text-ink" />
              </div>
            </div>
            <Link href="/admin/inquiries" className="mt-4 inline-flex items-center gap-2 text-xs text-ink-muted underline underline-offset-4 transition-colors hover:text-ink">
              Open all inquiries
            </Link>
          </div>
        </motion.section>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <MonthlyActivityChart analytics={analytics} />
        </motion.div>
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <TrafficHeatmap heatmap={analytics.heatmap} />
        </motion.div>
      </div>
    </motion.div>
  );
}
