"use client";

import { useEffect, useState } from "react";
import { getKolkataTimeParts, getKolkataTimeZone } from "@/features/public-home/watch-time";

const CENTER = 140;
const TICKS = Array.from({ length: 60 }, (_, index) => index);

function tickCoordinates(index: number) {
  const angle = (index * 6 * Math.PI) / 180;
  const isHour = index % 5 === 0;
  const innerRadius = isHour ? 114 : 120;
  const outerRadius = 126;
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return {
    x1: round(CENTER + innerRadius * Math.sin(angle)),
    y1: round(CENTER - innerRadius * Math.cos(angle)),
    x2: round(CENTER + outerRadius * Math.sin(angle)),
    y2: round(CENTER - outerRadius * Math.cos(angle)),
    isHour,
  };
}

export function LiveWatchFace() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let interval: number | undefined;
    const tick = () => setNow(new Date());
    const start = () => {
      tick();
      if (interval) window.clearInterval(interval);
      interval = window.setInterval(tick, 1000);
    };
    const stop = () => {
      if (interval) window.clearInterval(interval);
      interval = undefined;
    };
    const syncVisibility = () => {
      if (document.visibilityState === "visible") start();
      else stop();
    };

    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);

  const time = now ? getKolkataTimeParts(now) : null;
  const timeLabel = time?.timeLabel ?? "--:--:--";

  return (
    <figure data-watch-face className="flex w-fit flex-col items-center gap-4" aria-label={`Live watch face for Jaipur, India. ${timeLabel}`}>
      <div className="relative size-[220px] shrink-0 rounded-[2.4rem] border border-line/80 bg-surface p-2 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.9)] sm:size-[280px] sm:rounded-[3rem] sm:p-2.5">
        <div className="relative size-full overflow-hidden rounded-[1.9rem] border border-white/8 bg-canvas sm:rounded-[2.4rem]">
          <svg
            viewBox="0 0 280 280"
            role="img"
            aria-label={`Current time in Jaipur, India: ${timeLabel}`}
            className="size-full"
          >
            <circle cx={CENTER} cy={CENTER} r="132" fill="none" stroke="var(--line)" strokeWidth="1" opacity="0.9" />
            <circle cx={CENTER} cy={CENTER} r="119" fill="none" stroke="var(--ink)" strokeWidth="0.75" opacity="0.09" />

            {TICKS.map((index) => {
              const tick = tickCoordinates(index);
              return (
                <line
                  key={index}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                  stroke="var(--ink)"
                  strokeWidth={tick.isHour ? 2.2 : 0.8}
                  strokeLinecap="round"
                  opacity={tick.isHour ? 0.72 : 0.3}
                />
              );
            })}

            <g fill="var(--ink)" fontFamily="var(--font-geist-sans)" fontSize="18" fontWeight="500" textAnchor="middle" dominantBaseline="central">
              <text x="140" y="52">12</text>
              <text x="228" y="140">3</text>
              <text x="140" y="228">6</text>
              <text x="52" y="140">9</text>
            </g>

            <g stroke="var(--ink)" strokeLinecap="round">
              <line x1={CENTER} y1={CENTER} x2={CENTER} y2="76" strokeWidth="7" transform={`rotate(${time?.hourAngle ?? 0} ${CENTER} ${CENTER})`} />
              <line x1={CENTER} y1={CENTER} x2={CENTER} y2="48" strokeWidth="4.5" transform={`rotate(${time?.minuteAngle ?? 0} ${CENTER} ${CENTER})`} />
            </g>

            <line
              x1={CENTER}
              y1="158"
              x2={CENTER}
              y2="40"
              stroke="var(--focus-highlight)"
              strokeWidth="1.8"
              strokeLinecap="round"
              transform={`rotate(${time?.secondAngle ?? 0} ${CENTER} ${CENTER})`}
            />
            <circle cx={CENTER} cy={CENTER} r="5.2" fill="var(--ink)" />
            <circle cx={CENTER} cy={CENTER} r="2.2" fill="var(--focus-highlight)" />
          </svg>
        </div>
      </div>
      <figcaption className="text-center">
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">{getKolkataTimeZone()}</p>
        {now ? <time dateTime={time?.isoLabel} className="mt-1.5 block font-geist text-sm font-medium tabular-nums text-ink">{timeLabel}</time> : <span className="mt-1.5 block font-geist text-sm font-medium tabular-nums text-ink-muted">--:--:--</span>}
        <p className="mt-1 text-xs text-ink-muted">Jaipur, India</p>
      </figcaption>
    </figure>
  );
}
