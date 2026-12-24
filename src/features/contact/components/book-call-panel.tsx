"use client";

import Image from "next/image";
import {
  ArrowLeft,
  CalendarCheck2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe2,
  Mail,
  MapPin,
  UserRound,
  Video,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { MediaImageView, ProfileView } from "@/features/public-home/types";
import {
  BOOKING_TIME_SLOTS,
  BOOKING_WINDOW_DAYS,
  dateToInputString,
  getIndiaCalendarDate,
} from "@/lib/contact-booking";
import { cn } from "@/lib/cn";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
const EASE = [0.22, 1, 0.36, 1] as const;

type Step = "schedule" | "details" | "booked";

function startOfDay(value: Date) {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

function startOfMonth(value: Date) {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function addDays(value: Date, amount: number) {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate() + amount);
}

function addMonths(value: Date, amount: number) {
  return new Date(value.getFullYear(), value.getMonth() + amount, 1);
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isWeekend(value: Date) {
  const day = value.getDay();
  return day === 0 || day === 6;
}

function isAvailable(value: Date, today: Date, windowEnd: Date) {
  const date = startOfDay(value).getTime();
  return date > startOfDay(today).getTime() && date <= startOfDay(windowEnd).getTime() && !isWeekend(value);
}

function firstAvailableOnOrAfter(value: Date, today: Date, windowEnd: Date) {
  const start = startOfDay(value);
  const floor = startOfDay(addDays(today, 1));
  if (start < floor) start.setTime(floor.getTime());
  const end = startOfDay(windowEnd).getTime();
  for (let index = 0; index < BOOKING_WINDOW_DAYS + 2; index += 1) {
    const candidate = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    if (candidate.getTime() > end) break;
    if (isAvailable(candidate, today, windowEnd)) return candidate;
  }
  return null;
}

function lastAvailableOnOrBefore(value: Date, today: Date) {
  const floor = startOfDay(today).getTime();
  let candidate = startOfDay(value);
  for (let index = 0; index < BOOKING_WINDOW_DAYS + 2; index += 1) {
    if (candidate.getTime() > floor && !isWeekend(candidate)) return candidate;
    candidate = addDays(candidate, -1);
  }
  return null;
}

function formatMonth(value: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(value);
}

function formatSelectedDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" }).format(value);
}

function formatLongDate(value: Date) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(value);
}

function calendarCells(value: Date) {
  const first = startOfMonth(value);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= days; day += 1) {
    cells.push(new Date(first.getFullYear(), first.getMonth(), day));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

let clientToday: Date | null = null;

function getClientToday() {
  if (!clientToday) clientToday = getIndiaCalendarDate();
  return clientToday;
}

const subscribeToDay = () => () => {};
const getServerToday = () => null;

function ScheduleSkeleton() {
  return (
    <div key="schedule-loading" className="flex flex-1 items-center justify-center" aria-hidden="true">
      <div className="w-full max-w-xs space-y-3">
        <div className="h-4 w-32 animate-pulse rounded bg-white/10" />
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 35 }, (_, index) => (
            <div key={index} className="aspect-square animate-pulse rounded-full bg-white/[0.045]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function BookCallPanel({ profile, portrait }: { profile: ProfileView; portrait?: MediaImageView }) {
  const [emailLocal, emailDomain] = profile.email.split("@");
  const today = useSyncExternalStore(subscribeToDay, getClientToday, getServerToday);
  const [viewMonthOverride, setViewMonthOverride] = useState<Date | null>(null);
  const [selectedDateOverride, setSelectedDateOverride] = useState<Date | null>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const windowEnd = today ? addDays(today, BOOKING_WINDOW_DAYS - 1) : null;
  const defaultSelectedDate = today && windowEnd ? firstAvailableOnOrAfter(today, today, windowEnd) : null;
  const firstAllowedMonth = defaultSelectedDate
    ? startOfMonth(defaultSelectedDate)
    : today
      ? startOfMonth(today)
      : null;
  const lastBookableDate = today && windowEnd ? lastAvailableOnOrBefore(windowEnd, today) : null;
  const lastAllowedMonth = lastBookableDate ? startOfMonth(lastBookableDate) : firstAllowedMonth;
  const viewMonth = viewMonthOverride ?? firstAllowedMonth;
  const selectedDate = selectedDateOverride ?? defaultSelectedDate;
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [timeMenuOpen, setTimeMenuOpen] = useState(false);
  const [step, setStep] = useState<Step>("schedule");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const submissionIdRef = useRef("");
  const timeMenuButtonRef = useRef<HTMLButtonElement>(null);
  const timeMenuRef = useRef<HTMLDivElement>(null);

  const cells = viewMonth ? calendarCells(viewMonth) : [];
  const canGoPrev = Boolean(
    viewMonth && firstAllowedMonth && viewMonth.getTime() > firstAllowedMonth.getTime(),
  );
  const canGoNext = Boolean(
    viewMonth && lastAllowedMonth && viewMonth.getTime() < lastAllowedMonth.getTime(),
  );
  const firstName = profile.name.split(/\s+/)[0] ?? profile.name;
  const bookingFirstName = name.trim().split(/\s+/)[0] || firstName;
  const selectTime = (time: string) => {
    setSelectedTime(time);
    setSubmitError("");
    setTimeMenuOpen(false);
  };
  const handleTimeMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [...(timeMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
    if (event.key === "Escape") {
      event.preventDefault();
      setTimeMenuOpen(false);
      timeMenuButtonRef.current?.focus();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : (Math.max(0, currentIndex) + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[nextIndex]?.focus();
  };

  useEffect(() => {
    if (!timeMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !timeMenuRef.current?.contains(target) && !timeMenuButtonRef.current?.contains(target)) {
        setTimeMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setTimeMenuOpen(false);
      timeMenuButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    const frame = requestAnimationFrame(() => {
      const items = timeMenuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
      const current = items ? [...items].find((item) => item.getAttribute("aria-checked") === "true") ?? items[0] : undefined;
      current?.focus();
    });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [timeMenuOpen]);

  const changeMonth = (amount: number) => {
    if (!today || !windowEnd || !viewMonth || !firstAllowedMonth || !lastAllowedMonth) return;
    const next = addMonths(viewMonth, amount);
    if (next.getTime() < firstAllowedMonth.getTime() || next.getTime() > lastAllowedMonth.getTime()) return;
    const nextDate = firstAvailableOnOrAfter(next, today, windowEnd);
    if (!nextDate || startOfMonth(nextDate).getTime() !== next.getTime()) return;
    setViewMonthOverride(next);
    setSelectedDateOverride(nextDate);
    setSelectedTime(null);
    setTimeMenuOpen(false);
    setSubmitError("");
  };

  const selectDay = (day: Date) => {
    if (!today || !windowEnd || !isAvailable(day, today, windowEnd)) return;
    setSelectedDateOverride(day);
    setSelectedTime(null);
    setTimeMenuOpen(false);
    setSubmitError("");
  };

  const resetBooking = () => {
    if (!today || !windowEnd) return;
    const next = firstAvailableOnOrAfter(today, today, windowEnd);
    if (!next) return;
    setStep("schedule");
    setSelectedTime(null);
    setTimeMenuOpen(false);
    setName("");
    setEmail("");
    setSubmitError("");
    setSubmitting(false);
    setSelectedDateOverride(next);
    setViewMonthOverride(startOfMonth(next));
  };

  return (
    <div className="grid gap-8 px-4 py-6 min-[360px]:px-5 min-[360px]:py-7 sm:px-7 sm:py-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-10 lg:px-9 lg:py-9">
      <div className="flex flex-col">
        <div className="hidden md:block">
          <h2 className="font-geist text-[clamp(2.1rem,3vw,2.9rem)] font-semibold leading-none tracking-[-0.045em] text-ink">
            Book a call
          </h2>
          <p className="mt-4 max-w-[34ch] text-sm leading-6 text-ink-muted sm:text-base">
            Grab 30 minutes with me. We&apos;ll talk through what you&apos;re building, where you&apos;re stuck, and whether I can help.
          </p>
        </div>

        <div className="flex items-center gap-3 md:mt-7">
          {portrait && !portraitFailed ? (
            <Image
              src={portrait.src}
              alt=""
              width={56}
              height={56}
              sizes="112px"
              quality={85}
              onError={() => setPortraitFailed(true)}
              className="size-14 shrink-0 rounded-full object-cover"
            />
          ) : (
            <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-surface-raised text-ink-muted">
              <UserRound className="size-6" strokeWidth={1.6} />
            </span>
          )}
          <div>
            <p className="text-sm font-semibold text-ink">{profile.name}</p>
            <p className="text-xs text-ink-muted">{profile.role}</p>
          </div>
        </div>

        <ul className="mt-7 space-y-3 text-sm text-ink-muted">
          <li className="flex items-center gap-3">
            <Clock3 aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} />
            Intro call, 30 min
          </li>
          <li className="flex items-center gap-3">
            <Video aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} />
            Video call, link sent by email
          </li>
          <li className="flex items-center gap-3">
            <Globe2 aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.7} />
            Times shown in Asia/Calcutta
          </li>
        </ul>

        <div className="mt-8 border-t border-white/10 pt-6">
          <p className="text-sm text-ink-muted">Rather not book? Reach me directly.</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex max-w-full items-start gap-3 font-medium text-ink decoration-white/20 underline-offset-4 hover:underline"
              >
                <Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-muted" strokeWidth={1.7} />
                <span className="min-w-0 break-words text-[13px] leading-5 min-[360px]:text-sm">
                  {emailLocal}
                  <wbr />@{emailDomain}
                </span>
              </a>
            </li>
            <li>
              <span className="inline-flex items-center gap-3 font-medium text-ink">
                <MapPin aria-hidden="true" className="size-4 text-ink-muted" strokeWidth={1.7} />
                {profile.location}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="contact-tabs-inner flex min-h-[26rem] flex-col rounded-3xl border border-white/10 p-4 shadow-[0_24px_60px_-40px_rgba(0,0,0,0.8)] sm:p-6">
        <AnimatePresence mode="wait" initial={false}>
          {step === "schedule" ? (
            today && windowEnd && viewMonth && selectedDate ? (
              <motion.div
              key="schedule"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="flex flex-1 flex-col"
            >
              <div className="grid flex-1 gap-6 md:grid-cols-[minmax(0,1fr)_11rem] md:gap-6">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-geist text-sm font-semibold text-ink" aria-live="polite">
                      {formatMonth(viewMonth)}
                    </p>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        aria-label="Previous month"
                        disabled={!canGoPrev}
                        onClick={() => changeMonth(-1)}
                        className="grid size-8 place-items-center rounded-lg text-ink transition-colors hover:bg-white/[0.05] disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next month"
                        disabled={!canGoNext}
                        onClick={() => changeMonth(1)}
                        className="grid size-8 place-items-center rounded-lg text-ink transition-colors hover:bg-white/[0.05] disabled:pointer-events-none disabled:opacity-30"
                      >
                        <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.8} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-7 gap-0.5 text-center min-[360px]:gap-1">
                    {WEEKDAYS.map((day) => (
                      <span key={day} className="font-geist text-[0.6rem] uppercase tracking-[0.08em] text-ink-muted">
                        {day}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2 grid grid-cols-7 gap-0.5 min-[360px]:gap-1">
                    {cells.map((day, index) => {
                      if (!day) return <span key={`blank-${index}`} aria-hidden="true" />;
                      const available = isAvailable(day, today, windowEnd);
                      const selected = sameDay(day, selectedDate);
                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          data-calendar-day={day.toISOString()}
                          aria-label={`${day.getDate()} ${day.toDateString()}`}
                          aria-pressed={selected}
                          disabled={!available}
                          onClick={() => selectDay(day)}
                          className={cn(
                            "relative grid size-7 place-items-center rounded-full text-xs font-medium transition-colors min-[360px]:size-8 sm:size-9",
                            selected
                              ? "bg-ink text-canvas"
                              : available
                                ? "bg-white/[0.06] text-ink hover:bg-white/10"
                                : "cursor-not-allowed text-ink-muted/35",
                          )}
                        >
                          {day.getDate()}
                          {sameDay(day, today) && !selected ? (
                            <span aria-hidden="true" className="absolute bottom-1 size-0.5 rounded-full bg-ink-muted" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="md:border-l md:border-white/10 md:pl-5">
                  <p className="hidden font-geist text-[13px] font-medium text-ink-muted md:block">
                    {formatSelectedDate(selectedDate)}
                  </p>
                  <div className="relative mt-3 md:hidden">
                    <button
                      ref={timeMenuButtonRef}
                      type="button"
                      onClick={() => setTimeMenuOpen((open) => !open)}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                          event.preventDefault();
                          setTimeMenuOpen(true);
                        }
                      }}
                      aria-label={selectedTime ? `Choose timing, selected ${selectedTime}` : "Choose timing"}
                      aria-haspopup="menu"
                      aria-expanded={timeMenuOpen}
                      aria-controls="booking-time-menu"
                      className="flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-left text-sm font-medium text-ink transition-colors hover:border-white/20"
                    >
                      <span className={selectedTime ? "text-ink" : "text-ink-muted"}>
                        {selectedTime ?? "Choose timing"}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={cn("size-4 shrink-0 text-ink-muted transition-transform duration-200", timeMenuOpen && "rotate-180")}
                      />
                    </button>
                    <AnimatePresence>
                      {timeMenuOpen ? (
                        <motion.div
                          ref={timeMenuRef}
                          id="booking-time-menu"
                          role="menu"
                          aria-label="Choose timing"
                          onKeyDown={handleTimeMenuKeyDown}
                          initial={{ opacity: 0, y: 5, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.98 }}
                          transition={{ duration: 0.16, ease: EASE }}
                          className="absolute inset-x-0 bottom-full z-40 mb-2 rounded-xl border border-line bg-surface p-1 shadow-[0_18px_50px_rgba(0,0,0,0.65)]"
                        >
                          {BOOKING_TIME_SLOTS.map((time) => (
                            <button
                              key={time}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selectedTime === time}
                              onClick={() => selectTime(time)}
                              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-left text-sm text-ink outline-none transition-colors hover:bg-white/[0.055] focus:bg-white/[0.055]"
                            >
                              <span>{time}</span>
                              {selectedTime === time ? <Check aria-hidden="true" className="size-4 text-focus" /> : null}
                            </button>
                          ))}
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                  <div className="mt-3 hidden grid-cols-2 gap-2 md:grid md:grid-cols-1">
                    {BOOKING_TIME_SLOTS.map((time) => (
                      <button
                        key={time}
                        type="button"
                        aria-pressed={selectedTime === time}
                        onClick={() => selectTime(time)}
                        className={cn(
                          "h-10 rounded-lg border text-sm font-medium tabular-nums transition-colors",
                          selectedTime === time
                            ? "border-ink bg-ink text-canvas"
                            : "border-white/10 text-ink hover:border-white/25",
                        )}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={!selectedTime}
                    onClick={() => {
                      setTimeMenuOpen(false);
                      setStep("details");
                    }}
                    className="mt-4 h-10 w-full rounded-lg bg-ink text-sm font-medium text-canvas transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Next
                  </button>
                </div>
              </div>
              </motion.div>
            ) : (
              <ScheduleSkeleton />
            )
          ) : null}

          {step === "details" && selectedDate ? (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="flex flex-1 flex-col"
            >
              <button
                type="button"
                onClick={() => setStep("schedule")}
                className="inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
              >
                <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.8} />
                Change time
              </button>

              <div className="mt-6 rounded-2xl bg-white/[0.045] p-5">
                <p className="text-sm text-ink-muted">Intro call with {profile.name}</p>
                <p className="mt-1 text-lg font-semibold text-ink">
                  {formatLongDate(selectedDate)}, {selectedTime}
                </p>
              </div>

              <form
                className="mt-6 flex flex-1 flex-col gap-4"
                onSubmit={async (event) => {
                  event.preventDefault();
                  if (submitting || !selectedTime) return;
                  submissionIdRef.current ||= crypto.randomUUID();
                  setSubmitting(true);
                  setSubmitError("");
                  try {
                    const response = await fetch("/api/contact", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        type: "book_call",
                        name,
                        email,
                        preferredDate: dateToInputString(selectedDate),
                        preferredTime: selectedTime,
                        website: "",
                        submissionId: submissionIdRef.current,
                      }),
                    });
                    const payload = (await response.json().catch(() => ({}))) as { error?: string; fieldError?: string };
                    if (!response.ok) {
                      setSubmitError(payload.fieldError ?? payload.error ?? "The booking inquiry could not be sent.");
                      return;
                    }
                    submissionIdRef.current = "";
                    setStep("booked");
                  } catch {
                    setSubmitError("The booking inquiry could not be sent. Try again in a moment.");
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                <label className="block font-geist text-[13px] font-medium text-ink-muted">
                  Your name
                  <input
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your full name"
                    className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-base text-ink transition-[border-color] placeholder:text-ink-muted/50 hover:border-white/20 lg:text-sm"
                  />
                </label>
                <label className="block font-geist text-[13px] font-medium text-ink-muted">
                  Email
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-base text-ink transition-[border-color] placeholder:text-ink-muted/50 hover:border-white/20 lg:text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={submitting}
                  aria-busy={submitting}
                  className="mt-auto h-11 w-full rounded-lg bg-ink text-sm font-medium text-canvas transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-75"
                >
                  Confirm booking
                </button>
                {submitError ? (
                  <p role="alert" className="text-sm leading-5 text-red-400">{submitError}</p>
                ) : null}
              </form>
            </motion.div>
          ) : null}

          {step === "booked" && selectedDate ? (
            <motion.div
              key="booked"
              role="status"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: EASE }}
              className="flex flex-1 flex-col items-center justify-center text-center"
            >
              <span className="flex size-14 items-center justify-center rounded-full bg-ink text-canvas">
                <CalendarCheck2 aria-hidden="true" className="size-6" strokeWidth={1.7} />
              </span>
              <h3 className="mt-6 font-geist text-2xl font-semibold tracking-[-0.03em] text-ink">
                You&apos;re booked, {bookingFirstName}
              </h3>
              <p className="mt-2 text-ink-muted">
                {formatLongDate(selectedDate)} at {selectedTime}
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-ink-muted">
                A calendar invite with the video link is on its way to your inbox.
              </p>
              <button
                type="button"
                onClick={resetBooking}
                className="mt-8 h-9 rounded-lg border border-white/15 px-3 text-sm font-medium text-ink transition-colors hover:bg-white/[0.05]"
              >
                Book another time
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
