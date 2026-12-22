"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Info } from "lucide-react";
import { useState } from "react";
import { RollingNumber, SegmentedTabs } from "@/features/admin/components/admin-controls";
import type { AnalyticsSummary, SiteReadiness } from "@/server/admin/analytics/types";
import { cn } from "@/lib/cn";

const EASE = [0.22, 1, 0.36, 1] as const;

function smoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const midX = (current.x + next.x) / 2;
    const midY = (current.y + next.y) / 2;
    path += ` Q ${current.x} ${current.y} ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  path += ` T ${last.x} ${last.y}`;
  return path;
}

export function Sparkline({ values, className }: { values: readonly number[]; className?: string }) {
  const width = 112;
  const height = 42;
  const safe = values.length > 0 ? values : [0, 0];
  const max = Math.max(...safe, 1);
  const points = safe.map((value, index) => ({
    x: safe.length === 1 ? width / 2 : (index / (safe.length - 1)) * (width - 6) + 3,
    y: height - 5 - (value / max) * (height - 12),
  }));
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className={cn("h-11 w-28 overflow-visible", className)}>
      <path d={`M 3 ${height - 4} H ${width - 3}`} fill="none" stroke="currentColor" className="text-ink-muted/15" strokeWidth="1" />
      <motion.path
        d={smoothPath(points)}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: EASE }}
      />
      <circle cx={points.at(-1)?.x ?? width - 3} cy={points.at(-1)?.y ?? height / 2} r="2.5" fill="currentColor" />
    </svg>
  );
}

export function MiniBars({ values, className, inverted = false }: { values: readonly number[]; className?: string; inverted?: boolean }) {
  const max = Math.max(...values, 1);
  const safe = values.length > 0 ? values : [0, 0, 0];
  return (
    <div aria-hidden="true" className={cn("flex h-11 items-end gap-1.5", className)}>
      {safe.map((value, index) => (
        <span key={index} className="flex h-full w-2 items-end">
          <motion.span
            initial={false}
            animate={{ scaleY: Math.max(0.12, value / max) }}
            transition={{ duration: 0.42, ease: EASE }}
            style={{ height: "100%", originY: 1 }}
            className={cn("block w-full rounded-full", inverted ? "bg-ink" : index === safe.length - 1 ? "bg-ink" : "bg-ink-muted/35")}
          />
        </span>
      ))}
    </div>
  );
}

export function MiniDonut({ value, max = 100, className }: { value: number; max?: number; className?: string }) {
  const percent = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className={cn("relative grid size-12 place-items-center", className)}>
      <svg aria-hidden="true" viewBox="0 0 48 48" className="size-12 -rotate-90">
        <circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" className="text-ink-muted/15" strokeWidth="4.5" />
        <motion.circle
          cx="24"
          cy="24"
          r="18"
          fill="none"
          stroke="currentColor"
          className="text-ink"
          strokeWidth="4.5"
          strokeLinecap="round"
          pathLength={100}
          initial={false}
          animate={{ strokeDasharray: `${percent} ${100 - percent}` }}
          transition={{ duration: 0.45, ease: EASE }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-geist text-[0.62rem] font-semibold leading-none tabular-nums text-ink">{percent}%</span>
    </div>
  );
}

export function ReadinessGauge({ readiness }: { readiness: SiteReadiness }) {
  const score = Math.max(0, Math.min(100, readiness.score));
  const cx = 140;
  const cy = 140;
  const ticks = Array.from({ length: 25 }, (_, index) => {
    const progress = index / 24;
    const angle = Math.PI + progress * Math.PI;
    const major = index % 6 === 0;
    const inner = major ? 104 : 108;
    const outer = major ? 116 : 113;
    return {
      x1: Math.round((cx + Math.cos(angle) * inner) * 1000) / 1000,
      y1: Math.round((cy + Math.sin(angle) * inner) * 1000) / 1000,
      x2: Math.round((cx + Math.cos(angle) * outer) * 1000) / 1000,
      y2: Math.round((cy + Math.sin(angle) * outer) * 1000) / 1000,
      active: progress <= score / 100,
      key: index,
    };
  });

  return (
    <section className="flex h-full min-w-0 flex-col rounded-[24px] border border-white/10 bg-[#101010] p-5 text-ink shadow-[0_20px_50px_-32px_rgba(0,0,0,0.95)] sm:p-6">
      <div className="flex items-center justify-center gap-2">
        <h2 className="font-geist text-base font-semibold tracking-[-0.02em]">Site readiness</h2>
        <span title="Five checks worth 20 points each" className="text-ink-muted/70">
          <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
        </span>
      </div>

      <div className="relative mx-auto mt-2 w-full max-w-[17rem]">
        <svg viewBox="0 0 280 158" role="img" aria-label={`Site readiness score: ${score} out of 100`} className="block w-full">
          {ticks.map((tick) => (
            <line
              key={tick.key}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke="currentColor"
              strokeWidth={tick.key % 6 === 0 ? 1.5 : 1}
              strokeLinecap="round"
              className={tick.active ? "text-ink/80" : "text-ink/20"}
            />
          ))}
          <path d="M 48 140 A 92 92 0 0 1 232 140" fill="none" stroke="currentColor" className="text-white/10" strokeWidth="11" strokeLinecap="round" />
          <motion.path
            d="M 48 140 A 92 92 0 0 1 232 140"
            fill="none"
            stroke="currentColor"
            className="text-ink"
            strokeWidth="11"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            initial={false}
            animate={{ strokeDashoffset: 100 - score }}
            transition={{ duration: 0.65, ease: EASE }}
          />
          <circle cx="232" cy="140" r="4.5" fill="currentColor" className="text-ink" />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center">
          <RollingNumber value={score} className="font-geist text-[2.75rem] font-semibold leading-none tracking-[-0.055em] text-ink" />
          <span className="mt-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-ink-muted">of 100 points</span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-1.5" aria-label={`${readiness.checks.filter((check) => check.done).length} of 5 readiness checks complete`}>
        {readiness.checks.map((check) => (
          <span
            key={check.id}
            title={`${check.label}: ${check.done ? "Complete" : "Needs attention"}`}
            className={cn(
              "grid size-5 place-items-center rounded-full border",
              check.done ? "border-success/40 bg-success/10 text-success" : "border-white/15 bg-white/[0.03] text-ink-muted/40",
            )}
          >
            <Check aria-hidden="true" className="size-2.5" strokeWidth={2.2} />
          </span>
        ))}
      </div>

      <p className="mt-3 text-center font-geist text-base font-semibold tracking-[-0.02em] text-ink">{readiness.heading}</p>
      <p className="mx-auto mt-1 max-w-[26ch] text-center text-xs leading-5 text-ink-muted">{readiness.message}</p>
      <Link
        href={readiness.ctaHref}
        className="mt-4 inline-flex items-center justify-center gap-1.5 self-center border-b border-ink/40 pb-0.5 text-xs font-medium text-ink transition-colors hover:border-ink"
      >
        {readiness.ctaLabel}
        <ArrowRight aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
      </Link>
    </section>
  );
}

function formatAxisTick(value: number) {
  if (value >= 1_000_000) return `${Math.round(value / 100_000) / 10}m`;
  if (value >= 1_000) return `${Math.round(value / 100) / 10}k`;
  return String(Math.round(value));
}

function niceMaximum(value: number) {
  if (value <= 0) return 4;
  const exponent = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exponent;
  const rounded = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return rounded * exponent;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function MonthlyActivityChart({ analytics }: { analytics: AnalyticsSummary }) {
  const currentMonthIndex = Math.max(0, Math.min(11, Number(analytics.endDate.slice(5, 7)) - 1));
  const [year, setYear] = useState(analytics.monthly.currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthIndex);
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const [focusedMonth, setFocusedMonth] = useState<number | null>(null);
  const isCurrentYear = year === analytics.monthly.currentYear;
  const points = isCurrentYear ? analytics.monthly.current : analytics.monthly.previous;
  const otherPoints = isCurrentYear ? analytics.monthly.previous : analytics.monthly.current;
  const values = points.map((point) => point.pageViews);
  const maximumValue = Math.max(...values, 0);
  const axisMax = niceMaximum(maximumValue);
  const average = isCurrentYear ? analytics.monthly.averagePageViews : Math.round(points.reduce((sum, point) => sum + point.pageViews, 0) / 12);
  const total = points.reduce((sum, point) => sum + point.pageViews, 0);
  const selected = points[selectedMonth] ?? points[0];
  const activeMonth = hoveredMonth ?? focusedMonth;
  const previewMonth = activeMonth;
  const previewIndex = previewMonth ?? selectedMonth;
  const preview = points[previewIndex] ?? selected;
  const previewPreviousPoint = otherPoints[previewIndex];
  const previewYearDelta = previewPreviousPoint?.pageViews ? Math.round(((preview.pageViews - previewPreviousPoint.pageViews) / previewPreviousPoint.pageViews) * 1000) / 10 : null;
  const hasActivity = values.some((value) => value > 0);
  const averagePercent = Math.max(0, Math.min(100, (Math.min(average, axisMax) / axisMax) * 100));
  const selectMonth = (nextIndex: number) => setSelectedMonth(Math.max(0, Math.min(11, nextIndex)));

  return (
    <section className="flex h-full min-w-0 flex-col rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">Page views</h2>
            <span title="Monthly public page views with inquiry context" className="text-ink-muted/70">
              <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">{total.toLocaleString("en-US")} in {year}</p>
        </div>
        <SegmentedTabs
          ariaLabel="Chart year"
          size="sm"
          value={year}
          onChange={(nextYear) => {
            setYear(nextYear);
            setHoveredMonth(null);
            setFocusedMonth(null);
          }}
          options={[
            { value: analytics.monthly.previousYear, label: String(analytics.monthly.previousYear) },
            { value: analytics.monthly.currentYear, label: String(analytics.monthly.currentYear) },
          ]}
        />
      </div>

      <div className="relative mt-5 grid min-h-[260px] grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
        <div className="flex h-[205px] flex-col justify-between pr-1 text-right font-mono text-[0.58rem] text-ink-muted" aria-hidden="true">
          {[1, 2 / 3, 1 / 3, 0].map((ratio, index) => <span key={index}>{formatAxisTick(axisMax * ratio)}</span>)}
        </div>

        <div className="relative min-w-0">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[205px]" aria-hidden="true">
            {[0, 1 / 3, 2 / 3, 1].map((ratio) => (
              <span key={ratio} className="absolute inset-x-0 border-t border-dashed border-white/[0.08]" style={{ top: `${ratio * 100}%` }} />
            ))}
            {hasActivity ? (
              <span className="absolute inset-x-0 border-t border-dashed border-accent/40" style={{ top: `${100 - averagePercent}%` }}>
                <span className="absolute -top-4 right-1 rounded-full bg-surface px-1.5 py-0.5 font-mono text-[0.55rem] text-ink-muted">avg {formatAxisTick(average)}</span>
              </span>
            ) : null}
          </div>

          <AnimatePresence initial={false}>
            {previewMonth !== null ? (
              <motion.div
                data-month-tooltip
                key={`${year}-${previewMonth}`}
                initial={{ opacity: 0, y: 5, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: EASE }}
                className="pointer-events-none absolute top-2 z-20 w-[11.5rem] -translate-x-1/2 rounded-2xl border border-white/10 bg-[#101010] p-3.5 text-left shadow-[0_22px_50px_-20px_rgba(0,0,0,0.95)]"
                style={{ left: `clamp(6.5rem, ${((previewIndex + 0.5) / 12) * 100}%, calc(100% - 6.5rem))` }}
              >
                <p className="font-geist text-xs font-semibold text-ink">{LONG_MONTHS[previewIndex]} {year}</p>
                <dl className="mt-2.5 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-4"><dt className="text-ink-muted">Page views</dt><dd className="font-medium text-ink tabular-nums">{preview.pageViews.toLocaleString("en-US")}</dd></div>
                  <div className="flex items-center justify-between gap-4"><dt className="text-ink-muted">Inquiries</dt><dd className="font-medium text-ink tabular-nums">{preview.inquiries.toLocaleString("en-US")}</dd></div>
                  <div className="flex items-center justify-between gap-4"><dt className="text-ink-muted">Book a Call</dt><dd className="font-medium text-ink tabular-nums">{preview.bookCalls.toLocaleString("en-US")}</dd></div>
                  <div className="flex items-center justify-between gap-4"><dt className="text-ink-muted">Direct Contact</dt><dd className="font-medium text-ink tabular-nums">{preview.directContacts.toLocaleString("en-US")}</dd></div>
                  <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-1.5"><dt className="text-ink-muted">vs last year</dt><dd className={cn("font-medium tabular-nums", previewYearDelta === null ? "text-ink-muted" : previewYearDelta >= 0 ? "text-success" : "text-red-300")}>{previewYearDelta === null ? "—" : `${previewYearDelta >= 0 ? "+" : ""}${previewYearDelta}%`}</dd></div>
                </dl>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {!hasActivity ? (
            <div className="pointer-events-none absolute inset-x-0 top-[76px] z-10 px-4 text-center">
              <p className="text-sm font-medium text-ink-muted">No page views recorded for {year}.</p>
              <p className="mt-1 text-xs text-ink-muted">Traffic appears here after production visits are collected.</p>
            </div>
          ) : null}

          <div
            className="relative grid h-[205px] grid-cols-12 items-stretch gap-1.5 sm:gap-2"
            role="group"
            aria-label={`Monthly page views for ${year}`}
            onMouseLeave={() => {
              setHoveredMonth(null);
              setFocusedMonth(null);
            }}
          >
            {points.map((point, index) => {
              const selectedBar = index === selectedMonth;
              const activeBar = index === activeMonth;
              return (
                <button
                  key={point.month}
                  type="button"
                  data-month-bar
                  data-month-active={activeBar ? "true" : "false"}
                  aria-label={`${LONG_MONTHS[index]} ${year}: ${point.pageViews.toLocaleString("en-US")} page views`}
                  aria-pressed={selectedBar}
                  tabIndex={selectedBar ? 0 : -1}
                  onMouseEnter={() => setHoveredMonth(index)}
                  onFocus={() => {
                    selectMonth(index);
                    setFocusedMonth(index);
                  }}
                  onBlur={() => setFocusedMonth((current) => current === index ? null : current)}
                  onClick={() => {
                    selectMonth(index);
                    setFocusedMonth(index);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                    event.preventDefault();
                    const nextIndex = event.key === "ArrowLeft" ? Math.max(0, index - 1) : Math.min(11, index + 1);
                    setHoveredMonth(null);
                    selectMonth(nextIndex);
                    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[data-month-bar]")[nextIndex]?.focus();
                  }}
                  className="group relative flex h-full min-w-0 items-end rounded-t-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <motion.span
                    initial={false}
                    animate={{ scaleY: Math.max(0.015, point.pageViews / axisMax) }}
                    transition={{ duration: 0.42, ease: EASE }}
                    style={{ height: "100%", originY: 1 }}
                    className={cn("block w-full rounded-[8px] transition-colors duration-200", activeBar ? "bg-ink" : "bg-ink-muted/20 group-hover:bg-ink-muted/35")}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-2 grid grid-cols-12 gap-1.5 sm:gap-2" aria-hidden="true">
            {SHORT_MONTHS.map((month, index) => (
              <span
                key={month}
                data-month-label-active={index === activeMonth ? "true" : "false"}
                className={cn(
                  "text-center font-mono text-[0.58rem] transition-colors",
                  index === activeMonth ? "text-ink" : "text-ink-muted",
                )}
              >
                {month}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{LONG_MONTHS[selectedMonth]} {year}: {selected.pageViews.toLocaleString("en-US")} page views, {selected.inquiries.toLocaleString("en-US")} inquiries.</p>
    </section>
  );
}

const HEATMAP_ROWS = ["00–06", "06–12", "12–18", "18–24"] as const;
const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function TrafficHeatmap({ heatmap }: { heatmap: number[][] }) {
  const max = Math.max(0, ...heatmap.flat());
  const [selected, setSelected] = useState<{ day: number; slot: number } | null>(null);
  const selectedValue = selected ? heatmap[selected.day]?.[selected.slot] ?? 0 : 0;
  const cellColor = (value: number) => {
    if (value <= 0 || max <= 0) return "var(--surface-raised)";
    const intensity = 18 + Math.round((value / max) * 76);
    return `color-mix(in oklab, var(--ink) ${intensity}%, var(--surface))`;
  };

  return (
    <section className="flex h-full min-w-0 flex-col rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">Page views by time</h2>
            <span title="Aggregate page views in Asia/Kolkata time blocks" className="text-ink-muted/70">
              <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-muted">Asia/Kolkata · six-hour blocks</p>
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[0.55rem] text-ink-muted" aria-hidden="true">
          <span>0</span>
          {[0.15, 0.35, 0.55, 0.75, 0.95].map((intensity) => (
            <span key={intensity} className="size-2.5 rounded-[3px]" style={{ backgroundColor: `color-mix(in oklab, var(--ink) ${Math.round(intensity * 100)}%, var(--surface))` }} />
          ))}
          <span>{formatAxisTick(max)}</span>
        </div>
      </div>

      <div className="mt-5 grid min-w-0 grid-cols-[2.4rem_repeat(7,minmax(0,1fr))] gap-1.5">
        <span aria-hidden="true" />
        {WEEKDAY_LABELS.map((day) => <span key={day} className="pb-1 text-center font-mono text-[0.56rem] text-ink-muted">{day}</span>)}
        {HEATMAP_ROWS.map((rowLabel, slot) => (
          <div key={rowLabel} className="contents">
            <span className="flex items-center font-mono text-[0.54rem] leading-tight text-ink-muted">{rowLabel}</span>
            {WEEKDAY_LABELS.map((day, dayIndex) => {
              const value = heatmap[dayIndex]?.[slot] ?? 0;
              const active = selected?.day === dayIndex && selected.slot === slot;
              return (
                <button
                  key={`${day}-${rowLabel}`}
                  type="button"
                  aria-label={`${day}, ${rowLabel} IST: ${value} page views`}
                  title={`${day}, ${rowLabel}: ${value.toLocaleString("en-US")} views`}
                  onMouseEnter={() => setSelected({ day: dayIndex, slot })}
                  onMouseLeave={() => setSelected(null)}
                  onFocus={() => setSelected({ day: dayIndex, slot })}
                  onBlur={() => setSelected(null)}
                  className={cn(
                    "h-8 min-w-0 rounded-[8px] outline-none transition-[transform,background-color,box-shadow] duration-150 hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus",
                    active && "ring-2 ring-paper/70",
                  )}
                  style={{ backgroundColor: cellColor(value) }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 min-h-5 text-xs text-ink-muted" aria-live="polite">
        {selected ? `${WEEKDAY_LABELS[selected.day]} · ${HEATMAP_ROWS[selected.slot]} IST · ${selectedValue.toLocaleString("en-US")} page views` : ""}
      </p>
    </section>
  );
}

const SOURCE_META = [
  { key: "direct", label: "Direct", color: "var(--ink)" },
  { key: "search", label: "Search", color: "var(--accent)" },
  { key: "social", label: "Social", color: "var(--focus-highlight)" },
  { key: "referral", label: "Referral", color: "var(--success)" },
] as const;

export function TrafficSourcesDonut({ sources, totalViews }: { sources: AnalyticsSummary["sources"]; totalViews: number }) {
  const [activeSource, setActiveSource] = useState<string | null>(null);
  const total = Math.max(0, SOURCE_META.reduce((sum, source) => sum + sources[source.key], 0));
  const rows = SOURCE_META.map((source) => {
    const value = sources[source.key];
    return { ...source, value, share: total > 0 ? (value / total) * 100 : 0 };
  });
  const segments = rows.map((row, index) => ({
    ...row,
    offset: rows.slice(0, index).reduce((sum, item) => sum + item.share, 0),
  }));
  const leader = [...rows].sort((left, right) => right.value - left.value)[0];
  const centerShare = leader && total > 0 ? Math.round((leader.value / total) * 100) : 0;

  return (
    <section className="flex h-full min-w-0 flex-col rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">Traffic sources</h2>
          <span title="Referrer class from recorded public page views" className="text-ink-muted/70">
            <Info aria-hidden="true" className="size-3.5" strokeWidth={1.7} />
          </span>
        </div>
        <p className="mt-1 text-xs text-ink-muted">{totalViews.toLocaleString("en-US")} page views in this range</p>
      </div>

      <div className="mt-5 flex flex-1 flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative grid size-40 shrink-0 place-items-center">
          <svg viewBox="0 0 120 120" role="img" aria-label={`Traffic source mix; leading source ${leader?.label ?? "none"} at ${centerShare}%`} className="size-40 -rotate-90">
            <circle cx="60" cy="60" r="43" fill="none" stroke="currentColor" className="text-surface-raised" strokeWidth="15" />
            {segments.map((segment) => (
              <motion.circle
                key={segment.key}
                cx="60"
                cy="60"
                r="43"
                fill="none"
                stroke={segment.color}
                strokeWidth="15"
                pathLength={100}
                initial={false}
                animate={{
                  strokeDasharray: `${Math.max(0, segment.share)} ${Math.max(0, 100 - segment.share)}`,
                  strokeDashoffset: -segment.offset,
                  opacity: activeSource && activeSource !== segment.key ? 0.25 : 1,
                }}
                transition={{ duration: 0.45, ease: EASE }}
              />
            ))}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <RollingNumber value={`${centerShare}%`} className="font-geist text-3xl font-semibold leading-none tracking-[-0.04em] text-ink" />
            <p className="mt-1.5 text-xs leading-none text-ink-muted">{leader?.label ?? "No traffic"}</p>
          </div>
        </div>

        <div className="w-full min-w-0 space-y-1.5">
          {rows.map((row) => (
            <button
              key={row.key}
              type="button"
              onMouseEnter={() => setActiveSource(row.key)}
              onMouseLeave={() => setActiveSource(null)}
              onFocus={() => setActiveSource(row.key)}
              onBlur={() => setActiveSource(null)}
              className="flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-2.5 text-left text-xs outline-none transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.color }} />
                <span className="truncate text-ink-muted">{row.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 font-medium text-ink tabular-nums">
                {row.value.toLocaleString("en-US")}
                <span className="w-9 text-right font-mono text-[0.58rem] text-ink-muted">{Math.round(row.share)}%</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function DailyTrafficChart({ daily }: { daily: AnalyticsSummary["daily"] }) {
  const values = daily.map((day) => day.pageViews);
  const max = Math.max(...values, 1);
  const width = 680;
  const height = 220;
  const padX = 10;
  const padY = 16;
  const points = daily.map((day, index) => ({
    x: daily.length <= 1 ? width / 2 : padX + (index / (daily.length - 1)) * (width - padX * 2),
    y: height - padY - (day.pageViews / max) * (height - padY * 2),
  }));
  const [activeIndex, setActiveIndex] = useState(Math.max(0, daily.length - 1));
  const safeIndex = Math.min(activeIndex, Math.max(0, daily.length - 1));
  const active = daily[safeIndex];
  const activePoint = points[safeIndex];

  return (
    <section className="flex h-full min-w-0 flex-col rounded-[24px] border border-white/[0.08] bg-surface p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-geist text-base font-semibold tracking-[-0.02em] text-ink">Daily traffic</h2>
          <p className="mt-1 text-xs text-ink-muted">Page views across the selected range</p>
        </div>
        {active ? (
          <div className="rounded-full border border-white/10 bg-[#101010] px-3 py-1.5 font-mono text-[0.62rem] text-ink-muted">
            {active.date} · <span className="text-ink">{active.pageViews.toLocaleString("en-US")} views</span>
          </div>
        ) : null}
      </div>
      <div className="relative mt-5 w-full overflow-hidden rounded-2xl border border-white/[0.06] bg-canvas p-2">
        <div aria-hidden="true" className="pointer-events-none absolute inset-2">
          {[0, 25, 50, 75, 100].map((top) => <span key={top} className="absolute inset-x-0 border-t border-white/[0.05]" style={{ top: `${top}%` }} />)}
        </div>
        <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily page views chart" className="relative block h-[220px] w-full overflow-visible">
          <path d={`M ${padX} ${height - padY} H ${width - padX}`} fill="none" stroke="currentColor" className="text-ink-muted/20" />
          {points.length > 0 ? (
            <motion.path
              d={`${smoothPath(points)} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`}
              fill="currentColor"
              className="text-ink/[0.07]"
              initial={false}
              animate={{ opacity: 1 }}
            />
          ) : null}
          {points.length > 0 ? (
            <motion.path
              d={smoothPath(points)}
              fill="none"
              stroke="currentColor"
              className="text-ink"
              strokeWidth="2.5"
              strokeLinecap="round"
              initial={false}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.55, ease: EASE }}
            />
          ) : null}
          {activePoint ? (
            <g>
              <line x1={activePoint.x} y1={padY} x2={activePoint.x} y2={height - padY} stroke="currentColor" className="text-ink/20" strokeDasharray="3 4" />
              <circle cx={activePoint.x} cy={activePoint.y} r="4.5" fill="currentColor" className="text-ink" />
            </g>
          ) : null}
          {daily.map((day, index) => {
            const point = points[index];
            if (!point) return null;
            const columnWidth = Math.max(12, width / Math.max(1, daily.length));
            return (
              <rect
                key={day.date}
                x={Math.max(0, point.x - columnWidth / 2)}
                y="0"
                width={columnWidth}
                height={height}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${day.date}: ${day.pageViews} page views`}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                className="cursor-pointer outline-none"
              />
            );
          })}
        </svg>
      </div>
    </section>
  );
}
