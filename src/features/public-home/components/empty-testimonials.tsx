"use client";

import { motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { useState } from "react";

const PAPERS = [
  {
    initial: { rotate: -3, x: -38, y: 2 },
    open: { rotate: -8, x: -70, y: -75 },
    transition: { type: "spring" as const, bounce: 0.15, stiffness: 160, damping: 22 },
    className: "z-10",
  },
  {
    initial: { rotate: 0, x: 0, y: 0 },
    open: { rotate: 1, x: 2, y: -95 },
    transition: { type: "spring" as const, duration: 0.55, bounce: 0.12, stiffness: 190, damping: 24 },
    className: "z-20",
  },
  {
    initial: { rotate: 3.5, x: 42, y: 1 },
    open: { rotate: 9, x: 75, y: -80 },
    transition: { type: "spring" as const, duration: 0.58, bounce: 0.17, stiffness: 170, damping: 21 },
    className: "z-10",
  },
] as const;

const FEEDBACK_PROMPTS = [
  "What stood out most from your experience?",
  "Which part of the work felt most thoughtful?",
  "Where could the process feel even smoother?",
  "What would you tell someone starting a project together?",
] as const;

function Paper() {
  return (
    <div className="h-full w-full rounded-xl border border-[color-mix(in_oklab,var(--paper-muted)_24%,transparent)] bg-paper p-4 shadow-lg shadow-black/20">
      <div className="flex flex-col gap-2">
        <div className="h-1.5 w-full rounded-full bg-paper-ink/[0.07]" />
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-paper-ink/[0.07]" />
            <div className="h-1.5 flex-1 rounded-full bg-paper-ink/[0.07]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EmptyTestimonials() {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [heartPulse, setHeartPulse] = useState(false);

  return (
    <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:items-center md:gap-8 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-10">
      <div className="order-2 min-w-0 md:order-1">
        <p className="font-mono text-[0.62rem] uppercase tracking-[0.16em] text-ink-muted">Feedback prompts</p>
        <h3 className="mt-2 font-geist text-2xl font-medium tracking-[-0.03em] text-ink">A few places to start.</h3>
        <p className="mt-3 max-w-[28rem] text-sm leading-6 text-ink-muted">
          Not sure where to begin? Pick whichever feels easiest.
        </p>
        <ol className="mt-6 divide-y divide-line/70 border-y border-line/70">
          {FEEDBACK_PROMPTS.map((question, index) => (
            <li key={question} className="flex items-start gap-4 py-4">
              <span aria-hidden="true" className="mt-0.5 font-mono text-[0.62rem] tracking-[0.12em] text-ink-muted/80">
                {String(index + 1).padStart(2, "0")}
              </span>
              <p className="font-geist text-[0.95rem] leading-6 tracking-[-0.01em] text-ink/90">{question}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="order-1 flex min-w-0 flex-col items-center justify-center md:order-2">
      <div className="mb-20 text-center">
        <p className="flex flex-wrap items-center justify-center gap-2 font-geist text-3xl font-medium leading-tight tracking-[-0.03em] text-ink sm:gap-3 sm:text-4xl lg:text-5xl">
          <span>Wall of</span>
          <motion.span
            onHoverStart={() => {
              if (!reduceMotion) setHeartPulse(true);
            }}
            onHoverEnd={() => setHeartPulse(false)}
            className="inline-flex cursor-default items-center gap-2 rounded-2xl border border-line bg-surface/65 px-4 py-1 text-ink transition-colors duration-300 hover:border-ink/25 hover:bg-surface"
          >
            Love
            <motion.span
              aria-hidden="true"
              className="inline-block"
              animate={heartPulse && !reduceMotion ? { scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={heartPulse && !reduceMotion ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
            >
              💖
            </motion.span>
          </motion.span>
        </p>
      </div>

      <div className="mb-12 flex w-full justify-center">
        <div
          className="relative aspect-[320/208] w-[min(20rem,100%)]"
          style={{ containerType: "inline-size" }}
        >
          <div
            className="absolute left-0 top-0 h-[208px] w-[320px] origin-top-left"
            style={{ transform: "scale(calc(100cqw / 320px))" }}
          >
            <button
              type="button"
              aria-expanded={open}
              aria-label={open ? "Close feedback folder" : "Open feedback folder"}
              onClick={() => setOpen((value) => !value)}
              className="group relative block h-full w-full cursor-pointer overflow-visible rounded-xl text-left outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
            >
              <div
                className="relative mx-auto flex h-full w-[87.5%] justify-center overflow-visible rounded-xl border"
                style={{
                  backgroundColor: "color-mix(in oklab, var(--paper) 92%, var(--canvas))",
                  borderColor: "color-mix(in oklab, var(--paper-muted) 38%, transparent)",
                }}
              >
                {PAPERS.map((paper, index) => (
                  <motion.div
                    key={index}
                    initial={paper.initial}
                    animate={open ? paper.open : paper.initial}
                    transition={reduceMotion ? { duration: 0 } : paper.transition}
                    className={`absolute top-2 w-32 rounded-xl ${paper.className}`}
                  >
                    <Paper />
                  </motion.div>
                ))}
              </div>

              <motion.div
                animate={{ rotateX: open ? -35 : 0 }}
                transition={reduceMotion ? { duration: 0 } : { type: "spring", duration: 0.5, bounce: 0.2 }}
                style={{ transformOrigin: "bottom" }}
                className="absolute inset-x-0 -bottom-px z-30 flex h-44 items-center justify-center overflow-visible rounded-3xl"
              >
                <div className="relative h-full w-full">
                  <svg
                    aria-hidden="true"
                    className="h-full w-full overflow-visible"
                    viewBox="0 0 235 121"
                    fill="none"
                    preserveAspectRatio="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M104.615 0.350494L33.1297 0.838776C32.7542 0.841362 32.3825 0.881463 32.032 0.918854C31.6754 0.956907 31.3392 0.992086 31.0057 0.992096H31.0047C30.6871 0.99235 30.3673 0.962051 30.0272 0.929596C29.6927 0.897686 29.3384 0.863802 28.9803 0.866119L13.2693 0.967682H13.2527L13.2352 0.969635C13.1239 0.981406 13.0121 0.986674 12.9002 0.986237H9.91388C8.33299 0.958599 6.76052 1.22345 5.27423 1.76651H5.27325C4.33579 2.11246 3.48761 2.66213 2.7879 3.37393L2.49689 3.68839L2.492 3.69424C1.62667 4.73882 1.00023 5.96217 0.656067 7.27725C0.653324 7.28773 0.654065 7.29886 0.652161 7.30948C0.3098 8.62705 0.257231 10.0048 0.499817 11.3446L12.2147 114.399L12.2156 114.411L12.2176 114.423C12.6046 116.568 13.7287 118.508 15.3934 119.902C17.058 121.297 19.1572 122.056 21.3231 122.049V122.05H215.379C217.76 122.02 220.064 121.192 221.926 119.698V119.697C223.657 118.384 224.857 116.485 225.305 114.35L225.307 114.339L235.914 53.3798L235.968 53.1093L235.97 53.0985L235.971 53.0888C236.134 51.8978 236.044 50.685 235.705 49.5321C235.307 48.1669 234.63 46.9005 233.717 45.8144L233.383 45.4296C232.58 44.5553 231.614 43.8449 230.539 43.3398C229.311 42.7628 227.971 42.4685 226.616 42.4774H146.746C144.063 42.4705 141.423 41.8004 139.056 40.5263C136.691 39.2522 134.671 37.4127 133.175 35.1689L113.548 5.05948L113.544 5.05362L113.539 5.04776C112.545 3.65165 111.238 2.51062 109.722 1.72061C108.266 0.886502 106.627 0.422235 104.952 0.365143V0.364166L104.633 0.350494H104.615Z"
                      fill="var(--paper)"
                      stroke="var(--paper-muted)"
                      strokeOpacity="0.38"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-8">
                    <div className="mb-2.5 flex gap-11">
                      <div className="size-2.5 rounded-full bg-paper-ink/20" />
                      <div className="size-2.5 rounded-full bg-paper-ink/20" />
                    </div>
                    <div className="h-1 w-9 rounded-full bg-paper-ink/20" />
                  </div>
                </div>
              </motion.div>
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4 text-center">
        <p className="font-geist text-lg tracking-[-0.02em] text-ink sm:text-xl">
          Oops..There is no feedback
          <br />
          <span className="text-base text-ink-muted sm:text-lg">Be the first one to add feedback</span>
        </p>
        <div className="flex flex-col items-center gap-4">
          <button
            type="button"
            className="group inline-flex items-center gap-3 rounded-full border border-dashed border-line px-6 py-3 transition-colors duration-300 hover:border-ink/40 hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
          >
            <span className="grid size-6 place-items-center rounded-full bg-paper text-paper-ink">
              <Plus aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
            </span>
            <span className="text-sm font-medium text-ink transition-colors duration-300">Add Feedback</span>
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
