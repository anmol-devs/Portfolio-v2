"use client";

import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { cn } from "@/lib/cn";

const TRIGGER_HEIGHT = 48;
const MENU_SPRING = { type: "spring", damping: 34, stiffness: 380, mass: 0.8 } as const;
const INDICATOR_SPRING = { type: "spring", damping: 30, stiffness: 520, mass: 0.8 } as const;
const ITEM_EASE = [0.23, 1, 0.32, 1] as const;

const WEEKDAYS = [
  { short: "Mon", label: "Monday" },
  { short: "Tue", label: "Tuesday" },
  { short: "Wed", label: "Wednesday" },
  { short: "Thu", label: "Thursday" },
  { short: "Fri", label: "Friday" },
  { short: "Sat", label: "Saturday" },
  { short: "Sun", label: "Sunday" },
] as const;

const DATE_LABEL_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});
const MONTH_LABEL_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
});

export type CalendarDay = {
  iso: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
};

export function parseIsoDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  const date = new Date(year, month, day, 12);
  if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
  return date;
}

export function toIsoDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDateLabel(value: string) {
  const date = parseIsoDate(value);
  return date ? DATE_LABEL_FORMATTER.format(date) : "";
}

export function buildCalendarDays(year: number, month: number, today = new Date()): CalendarDay[] {
  const firstOfMonth = new Date(year, month, 1, 12);
  const mondayOffset = (firstOfMonth.getDay() + 6) % 7;
  const todayIso = toIsoDate(today);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, 1 - mondayOffset + index, 12);
    const iso = toIsoDate(date);
    return {
      iso,
      day: date.getDate(),
      inMonth: date.getFullYear() === year && date.getMonth() === month,
      isToday: iso === todayIso,
    };
  });
}

function clampDate(year: number, month: number, day: number) {
  const lastDay = new Date(year, month + 1, 0, 12).getDate();
  return new Date(year, month, Math.min(day, lastDay), 12);
}

export function SmoothDatePicker({
  id,
  name,
  value,
  onChange,
  placeholder = "Select a date",
  disabled = false,
  required = false,
  ariaLabelledBy,
  ariaDescribedBy,
  className,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  className?: string;
}) {
  const initialDate = parseIsoDate(value) ?? new Date();
  const [open, setOpen] = useState(false);
  const [hoveredIso, setHoveredIso] = useState<string | null>(null);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [focusedIso, setFocusedIso] = useState(() => toIsoDate(parseIsoDate(value) ?? new Date()));
  const [panelHeight, setPanelHeight] = useState(TRIGGER_HEIGHT);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const panelId = `${id}-date-panel-${uid}`;
  const gridId = `${id}-date-grid-${uid}`;
  const monthLabelId = `${id}-month-${uid}`;
  const valueLabelId = `${id}-value-${uid}`;
  const reduceMotion = useReducedMotion() ?? false;

  const selectedDate = parseIsoDate(value);
  const selectedIso = selectedDate ? toIsoDate(selectedDate) : "";
  const selectedLabel = selectedDate ? DATE_LABEL_FORMATTER.format(selectedDate) : "";
  const days = buildCalendarDays(viewYear, viewMonth);
  const weeks = Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7));
  const activeIso = hoveredIso ?? focusedIso;
  const monthLabel = MONTH_LABEL_FORMATTER.format(new Date(viewYear, viewMonth, 1, 12));
  const todayIso = toIsoDate(new Date());

  useLayoutEffect(() => {
    const node = measureRef.current;
    if (!node) return;
    const measure = () => {
      const next = Math.max(TRIGGER_HEIGHT, Math.ceil(node.getBoundingClientRect().height));
      setPanelHeight((current) => (current === next ? current : next));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => gridRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || rootRef.current?.contains(event.target)) return;
      setOpen(false);
      setHoveredIso(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      setHoveredIso(null);
      requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
    };
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  const focusDate = (date: Date) => {
    setFocusedIso(toIsoDate(date));
    setViewYear(date.getFullYear());
    setViewMonth(date.getMonth());
  };

  const close = (focusTrigger: boolean) => {
    setOpen(false);
    setHoveredIso(null);
    if (focusTrigger) requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
  };

  const choose = (iso: string) => {
    if (disabled) return;
    onChange(iso);
    close(true);
  };

  const openCalendar = () => {
    if (disabled) return;
    const base = parseIsoDate(value) ?? new Date();
    focusDate(base);
    setHoveredIso(null);
    setOpen(true);
  };

  const currentFocusedDate = () => parseIsoDate(focusedIso) ?? parseIsoDate(value) ?? new Date();

  const moveByDays = (delta: number) => {
    const current = currentFocusedDate();
    focusDate(new Date(current.getFullYear(), current.getMonth(), current.getDate() + delta, 12));
  };

  const moveByMonths = (deltaMonths: number) => {
    const current = currentFocusedDate();
    const targetMonth = new Date(current.getFullYear(), current.getMonth() + deltaMonths, 1, 12);
    focusDate(clampDate(targetMonth.getFullYear(), targetMonth.getMonth(), current.getDate()));
  };

  const changeView = (deltaMonths: number) => {
    const current = parseIsoDate(focusedIso) ?? new Date(viewYear, viewMonth, 1, 12);
    const targetMonth = new Date(viewYear, viewMonth + deltaMonths, 1, 12);
    focusDate(clampDate(targetMonth.getFullYear(), targetMonth.getMonth(), current.getDate()));
    setHoveredIso(null);
  };

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const current = currentFocusedDate();
    const weekday = (current.getDay() + 6) % 7;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setHoveredIso(null);
      moveByDays(-1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setHoveredIso(null);
      moveByDays(1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHoveredIso(null);
      moveByDays(-7);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHoveredIso(null);
      moveByDays(7);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setHoveredIso(null);
      moveByDays(-weekday);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setHoveredIso(null);
      moveByDays(6 - weekday);
      return;
    }
    if (event.key === "PageUp") {
      event.preventDefault();
      setHoveredIso(null);
      moveByMonths(event.shiftKey ? -12 : -1);
      return;
    }
    if (event.key === "PageDown") {
      event.preventDefault();
      setHoveredIso(null);
      moveByMonths(event.shiftKey ? 12 : 1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(focusedIso);
      return;
    }
    if (event.key === "t" || event.key === "T") {
      event.preventDefault();
      choose(todayIso);
      return;
    }
    if ((event.key === "Backspace" || event.key === "Delete") && !required) {
      event.preventDefault();
      choose("");
      return;
    }
    if (event.key === "Tab") {
      close(false);
    }
  };

  return (
    <div ref={rootRef} className={cn("relative mt-2 h-12 w-full", open ? "z-50" : "z-10", className)} data-date-picker>
      {name ? <input type="hidden" name={name} value={selectedIso} disabled={disabled} required={required} /> : null}
      <motion.div
        layout
        initial={false}
        animate={{ height: open ? panelHeight : TRIGGER_HEIGHT, borderRadius: open ? 16 : 12 }}
        transition={reduceMotion ? { duration: 0.12, ease: ITEM_EASE } : MENU_SPRING}
        className={cn(
          "absolute inset-x-0 top-0 origin-top overflow-hidden border border-white/10 transition-colors duration-150",
          open ? "bg-surface-raised shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9)]" : "bg-canvas",
        )}
      >
        <motion.button
          ref={triggerRef}
          id={id}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={panelId}
          aria-labelledby={ariaLabelledBy ? `${ariaLabelledBy} ${valueLabelId}` : undefined}
          aria-describedby={ariaDescribedBy}
          disabled={disabled}
          tabIndex={open ? -1 : 0}
          initial={false}
          animate={{ opacity: open ? 0 : 1, scale: open ? 0.95 : 1 }}
          transition={{ duration: 0.15 }}
          style={{ pointerEvents: open ? "none" : "auto", willChange: "transform" }}
          onClick={openCalendar}
          onKeyDown={(event) => {
            if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              openCalendar();
            }
          }}
          className="absolute inset-x-0 top-0 flex h-12 w-full items-center justify-between gap-2 px-3.5 text-left text-base text-ink outline-none transition-colors focus-visible:border-focus/60 disabled:cursor-not-allowed disabled:opacity-60"
          data-date-picker-trigger
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.8} />
            <span id={valueLabelId} className={cn("min-w-0 truncate", !selectedLabel && "text-ink-muted")}>{selectedLabel || placeholder}</span>
          </span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.8} />
        </motion.button>

        <div ref={measureRef} className="p-2">
          <motion.div
            aria-hidden={!open}
            inert={!open}
            initial={false}
            animate={{ opacity: open ? 1 : 0 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.2, delay: open && !reduceMotion ? 0.08 : 0 }}
            style={{ pointerEvents: open ? "auto" : "none", willChange: "transform" }}
          >
            <div id={panelId} role="dialog" aria-label="Choose date" data-date-picker-panel>
              <div className="flex items-center justify-between gap-1">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Previous year"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => changeView(-12)}
                    className="grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <ChevronsLeft aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Previous month"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => changeView(-1)}
                    className="grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </button>
                </div>
                <p id={monthLabelId} aria-live="polite" className="min-w-0 truncate text-center text-sm font-semibold text-ink">
                  {monthLabel}
                </p>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Next month"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => changeView(1)}
                    className="grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Next year"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => changeView(12)}
                    className="grid size-7 place-items-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <ChevronsRight aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              <div
                ref={gridRef}
                id={gridId}
                role="grid"
                aria-labelledby={monthLabelId}
                aria-activedescendant={`${gridId}-day-${activeIso}`}
                aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Home End PageUp PageDown Shift+PageUp Shift+PageDown Enter Space T Backspace Delete"
                tabIndex={open ? 0 : -1}
                onKeyDown={handleGridKeyDown}
                onMouseLeave={() => setHoveredIso(null)}
                className="mt-2 outline-none"
              >
                <div role="row" className="grid grid-cols-7">
                  {WEEKDAYS.map((weekday) => (
                    <span
                      key={weekday.short}
                      role="columnheader"
                      aria-label={weekday.label}
                      className="py-1 text-center font-mono text-[0.58rem] uppercase tracking-[0.08em] text-ink-muted"
                    >
                      {weekday.short}
                    </span>
                  ))}
                </div>
                <div role="rowgroup" className="mt-0.5 space-y-0.5">
                  {weeks.map((week, weekIndex) => (
                    <div key={weekIndex} role="row" className="grid grid-cols-7">
                      {week.map((day) => {
                        const selected = day.iso === selectedIso;
                        const active = day.iso === activeIso;
                        return (
                          <button
                            key={day.iso}
                            id={`${gridId}-day-${day.iso}`}
                            type="button"
                            role="gridcell"
                            tabIndex={-1}
                            aria-selected={selected}
                            aria-current={day.isToday ? "date" : undefined}
                            data-date-picker-day={day.iso}
                            data-date-picker-active={active ? "true" : "false"}
                            onMouseEnter={() => setHoveredIso(day.iso)}
                            onClick={() => choose(day.iso)}
                            className={cn(
                              "relative mx-auto grid h-9 w-full min-w-0 max-w-9 place-items-center rounded-xl text-xs font-medium tabular-nums outline-none transition-colors duration-150",
                              !day.inMonth && "font-normal text-ink-muted",
                              day.inMonth && !active && (selected ? "text-ink ring-1 ring-inset ring-paper/35" : "text-ink-muted hover:text-ink"),
                              active && (selected ? "font-semibold text-paper-ink" : "text-ink"),
                              day.isToday && !active && !selected && "text-ink ring-1 ring-inset ring-white/15",
                            )}
                          >
                            {active ? (
                              <motion.span
                                layoutId={`${uid}-calendar-active`}
                                className={cn("absolute inset-0 rounded-xl", selected ? "bg-paper" : "bg-white/[0.08]")}
                                transition={reduceMotion ? { duration: 0.01 } : INDICATOR_SPRING}
                              />
                            ) : null}
                            <span className="relative z-10">{day.day}</span>
                            {day.isToday && !selected ? <span aria-hidden="true" className="absolute bottom-1 size-1 rounded-full bg-current" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-white/[0.08] px-1 pt-2">
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(todayIso)}
                  className="inline-flex h-7 items-center rounded-full px-2 text-xs font-medium text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                >
                  Today
                </button>
                {!required ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    disabled={!selectedIso}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => choose("")}
                    className="inline-flex h-7 items-center rounded-full px-2 text-xs font-medium text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink disabled:pointer-events-none disabled:opacity-35"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
