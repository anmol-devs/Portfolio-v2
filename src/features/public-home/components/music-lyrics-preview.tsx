"use client";

import { AnimatePresence, motion } from "motion/react";
import { getLyricPreview } from "@/features/public-home/music-player-logic";
import type { MusicLyricLine } from "@/features/public-home/types";

export function MusicLyricsPreview({
  title,
  lines,
  currentTime,
  loading,
  error,
}: {
  title: string;
  lines: readonly MusicLyricLine[];
  currentTime: number;
  loading: boolean;
  error: boolean;
}) {
  const preview = getLyricPreview(lines, currentTime);

  return (
    <div
      id="music-lyrics-panel"
      role="region"
      tabIndex={-1}
      aria-label={`Timed lyrics for ${title}`}
      className="relative min-h-[4.25rem] min-w-0 sm:min-h-[5.6rem]"
    >
      {loading ? (
        <div role="status" aria-label="Loading lyrics" className="space-y-2 py-1">
          <span className="block h-2.5 w-11/12 animate-pulse rounded-full bg-white/10" />
          <span className="block h-2.5 w-8/12 animate-pulse rounded-full bg-white/8" />
          <span className="mt-3 block h-2 w-9/12 animate-pulse rounded-full bg-white/6" />
        </div>
      ) : error ? (
        <p role="status" className="py-1 text-[0.68rem] leading-4 text-ink/80">Lyrics unavailable.</p>
      ) : preview.current ? (
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            key={`${title}-${preview.currentIndex}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0"
          >
            <p
              data-music-lyric-current
              aria-live="polite"
              aria-atomic="true"
              className={`break-words text-[0.78rem] font-medium leading-[1.24] tracking-[-0.005em] [overflow-wrap:anywhere] sm:text-[0.74rem] ${preview.activeIndex >= 0 ? "text-ink" : "text-ink/80"}`}
            >
              {preview.current.text}
            </p>
            {preview.next ? (
              <p
                data-music-lyric-next
                aria-hidden="true"
                className="mt-1.5 break-words text-[0.72rem] font-normal leading-[1.25] text-ink/60 [filter:blur(0.55px)] [overflow-wrap:anywhere] sm:text-[0.68rem]"
              >
                {preview.next.text}
              </p>
            ) : null}
          </motion.div>
        </AnimatePresence>
      ) : null}
    </div>
  );
}
