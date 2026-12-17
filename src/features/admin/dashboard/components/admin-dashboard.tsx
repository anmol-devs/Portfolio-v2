"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight, CalendarDays, Inbox, Info, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { RollingNumber, SegmentedTabs } from "@/features/admin/components/admin-controls";
import {
  MiniBars,
  MiniDonut,
  MonthlyActivityChart,
  ReadinessGauge,
  Sparkline,
  TrafficHeatmap,
  TrafficSourcesDonut,
} from "@/features/admin/dashboard/components/chart-primitives";
import type { DashboardSnapshot } from "@/server/admin/analytics/types";
import { cn } from "@/lib/cn";

const EASE = [0.22, 1, 0.36, 1] as const;
const containerVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.03 } },
};
export const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: EASE } },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

function DeltaLabel({ delta, suffix = "%", emptyLabel = "No prior data" }: { delta: number | null; suffix?: string; emptyLabel?: string }) {
  if (delta === null) return <span className="text-ink-muted">{emptyLabel}</span>;
  const positive = delta >= 0;
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium tabular-nums", positive ? "text-success" : "text-red-300")}>
      {positive ? "↗" : "↘"} {positive ? "+" : ""}{delta}{suffix}
    </span>
  );
}

export function KpiCard({
  label,
  tooltip,
  value,
  helper,
  visual,
  ctaLabel,
  ctaHref,
  dark = false,
}: {
  label: string;
  tooltip: string;
  value: number | string;
  helper: ReactNode;
  visual: ReactNode;
  ctaLabel: string;
  ctaHref: string;
  dark?: boolean;
}) {
  return (
    <motion.div variants={itemVariants} className="min-w-0">
      <article
        className={cn(
          "admin-tile-lift group flex h-full min-h-[148px] min-w-0 flex-col rounded-[24px] border p-4 sm:min-h-[174px] sm:p-5",
          dark
            ? "border-white/10 bg-[#121210] text-ink shadow-[0_18px_38px_-26px_rgba(0,0,0,0.95)]"
            : "border-white/[0.08] bg-surface shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] hover:border-white/15",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 font-mono text-[0.54rem] uppercase leading-4 tracking-[0.12em] text-ink-muted sm:text-[0.58rem] sm:tracking-[0.14em]">{label}</p>
          <span title={tooltip} className="shrink-0 text-ink-muted">
            <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
          </span>
        </div>
        <div className="mt-2.5 flex flex-1 items-center justify-between gap-3 sm:mt-3.5 sm:gap-4">
          <div className="min-w-0">
            <RollingNumber value={value} className="font-geist text-[1.85rem] font-semibold leading-none tracking-[-0.05em] text-ink sm:text-[2.15rem]" />
            <p className="mt-1.5 text-[11px] leading-4 text-ink-muted sm:mt-2 sm:leading-5">{helper}</p>
          </div>
          <div className="hidden shrink-0 text-ink-muted sm:block">{visual}</div>
        </div>
        <Link
          href={ctaHref}
          className="mt-3 inline-flex min-w-0 items-center justify-between gap-2 border-t border-white/[0.08] pt-2.5 text-[11px] font-medium text-ink-muted transition-colors hover:text-ink sm:mt-4 sm:pt-3"
        >
          <span className="truncate">{ctaLabel}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.8} />
        </Link>
      </article>
    </motion.div>
  );
}

export function AdminDashboard({ snapshots }: { snapshots: Record<number, DashboardSnapshot> }) {
  const availableRanges = [7, 30, 90].filter((range) => snapshots[range]);
  const [rangeDays, setRangeDays] = useState(availableRanges.includes(30) ? 30 : availableRanges[0] ?? 7);
  const snapshot = snapshots[rangeDays] ?? snapshots[availableRanges[0]];
  if (!snapshot) return null;
  const { analytics, projects, readiness, inbox } = snapshot;

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="show">
      <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-3">
          <SegmentedTabs
            ariaLabel="Dashboard date range"
            value={rangeDays}
            onChange={setRangeDays}
            options={availableRanges.map((range) => ({ value: range, label: `${range} days` }))}
          />
          <p className="hidden items-center gap-2 text-xs text-ink-muted sm:flex">
            <CalendarDays aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
            {formatDate(analytics.startDate)} – {formatDate(analytics.endDate)} · Asia/Kolkata
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/inquiries"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-surface px-4 text-xs font-medium text-ink transition-colors hover:border-white/20"
          >
            <Inbox aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
            Review inquiries
            {inbox.unread > 0 ? <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[0.55rem]">{inbox.unread}</span> : null}
          </Link>
          <Link
            href="/admin/projects/new"
            className="inline-flex h-9 items-center gap-2 rounded-full bg-paper px-4 text-xs font-semibold text-paper-ink transition-opacity hover:opacity-90"
          >
            <Plus aria-hidden="true" className="size-3.5" strokeWidth={2} />
            New project
          </Link>
        </div>
      </motion.div>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard
          dark
          label="Published projects"
          tooltip="Published projects currently available on the public site"
          value={projects.published}
          helper={<>{projects.draft} drafts · {projects.archived} archived</>}
          visual={<MiniBars values={[projects.published, projects.draft, projects.archived]} inverted />}
          ctaLabel="Manage projects"
          ctaHref="/admin/projects"
        />
        <KpiCard
          label="Page views"
          tooltip="Aggregate public page views in the selected range from first-party counters"
          value={analytics.pageViews}
          helper={<DeltaLabel delta={analytics.pageViewsDelta} />}
          visual={<Sparkline values={analytics.daily.map((day) => day.pageViews)} />}
          ctaLabel="Open analytics"
          ctaHref="/admin/analytics"
        />
        <KpiCard
          label="Inquiries"
          tooltip="Book a Call and Direct Contact inquiries received in the selected range"
          value={analytics.inquiries.total}
          helper={<><DeltaLabel delta={analytics.inquiries.delta} /> <span className="text-ink-muted">· {analytics.inquiries.replied} replied</span></>}
          visual={<MiniDonut value={analytics.inquiries.responseRate} />}
          ctaLabel="Open inquiries"
          ctaHref="/admin/inquiries"
        />
        <KpiCard
          label="Response rate"
          tooltip="Share of inquiries in the selected range that have received a reply"
          value={`${analytics.inquiries.responseRate}%`}
          helper={<><DeltaLabel delta={analytics.inquiries.responseDeltaPts} suffix=" pts" /> <span className="text-ink-muted">vs previous period</span></>}
          visual={<MiniBars values={analytics.daily.slice(-7).map((day) => day.inquiries)} />}
          ctaLabel="Reply to unread"
          ctaHref="/admin/inquiries?filter=unread"
        />
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(23rem,0.9fr)_minmax(0,2.1fr)]">
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <ReadinessGauge readiness={readiness} />
        </motion.div>
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <MonthlyActivityChart analytics={analytics} />
        </motion.div>
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <TrafficHeatmap heatmap={analytics.heatmap} />
        </motion.div>
        <motion.div variants={itemVariants} className="h-full min-w-0">
          <TrafficSourcesDonut sources={analytics.sources} totalViews={analytics.pageViews} />
        </motion.div>
      </div>
    </motion.div>
  );
}
