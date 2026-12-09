"use client";

import { useEffect, useRef, useState } from "react";
import { getKolkataHandAngles, getKolkataTimeParts } from "@/features/public-home/watch-time";

const CENTER = 139;
const TICKS = Array.from({ length: 60 }, (_, index) => index);
const TICK_OUTER_HALF = 131;
const TICK_CORNER_RADIUS = 18;
const TICK_STRAIGHT_LENGTH = TICK_OUTER_HALF - TICK_CORNER_RADIUS;
const TICK_ARC_LENGTH = (Math.PI * TICK_CORNER_RADIUS) / 2;
const TICK_QUADRANT_LENGTH = TICK_STRAIGHT_LENGTH * 2 + TICK_ARC_LENGTH;
const TICK_PERIMETER = TICK_QUADRANT_LENGTH * 4;
const NUMERALS = [
  { value: "12", x: 139, y: 63.6064 },
  { value: "3", x: 218.2856, y: 139 },
  { value: "6", x: 139, y: 214.3936 },
  { value: "9", x: 59.7144, y: 139 },
] as const;

function round(value: number) {
  return Math.round(value * 1000) / 1000;
}

function tickCoordinates(index: number) {
  const isHourMarker = index % 5 === 0;
  const distance = (index / TICKS.length) * TICK_PERIMETER;
  const quadrant = Math.floor(distance / TICK_QUADRANT_LENGTH) % 4;
  const local = distance - quadrant * TICK_QUADRANT_LENGTH;

  let vx: number;
  let vy: number;

  if (local <= TICK_STRAIGHT_LENGTH) {
    vx = local;
    vy = -TICK_OUTER_HALF;
  } else if (local <= TICK_STRAIGHT_LENGTH + TICK_ARC_LENGTH) {
    const theta = -Math.PI / 2 + (local - TICK_STRAIGHT_LENGTH) / TICK_CORNER_RADIUS;
    const cornerX = TICK_OUTER_HALF - TICK_CORNER_RADIUS;
    const cornerY = -TICK_OUTER_HALF + TICK_CORNER_RADIUS;
    vx = cornerX + Math.cos(theta) * TICK_CORNER_RADIUS;
    vy = cornerY + Math.sin(theta) * TICK_CORNER_RADIUS;
  } else {
    const offset = local - TICK_STRAIGHT_LENGTH - TICK_ARC_LENGTH;
    vx = TICK_OUTER_HALF;
    vy = -TICK_STRAIGHT_LENGTH + offset;
  }

  for (let turn = 0; turn < quadrant; turn += 1) {
    [vx, vy] = [-vy, vx];
  }

  const length = isHourMarker ? 24 : 14;
  const outerX = CENTER + vx;
  const outerY = CENTER + vy;
  const radialLength = Math.hypot(vx, vy) || 1;
  const inwardX = (vx / radialLength) * length;
  const inwardY = (vy / radialLength) * length;
  return {
    x1: round(outerX),
    y1: round(outerY),
    x2: round(outerX - inwardX),
    y2: round(outerY - inwardY),
    isHourMarker,
  };
}

export function LiveWatchFace() {
  const [timeLabel, setTimeLabel] = useState("--:--:--");
  const hourHandRef = useRef<SVGLineElement>(null);
  const minuteHandRef = useRef<SVGLineElement>(null);
  const secondHandRef = useRef<SVGLineElement>(null);

  useEffect(() => {
    let frame: number | undefined;
    let interval: number | undefined;
    const updateLabel = () => setTimeLabel(getKolkataTimeParts(new Date()).timeLabel);
    const updateHands = () => {
      const angles = getKolkataHandAngles(new Date());
      hourHandRef.current?.setAttribute("transform", `rotate(${angles.hourAngle} ${CENTER} ${CENTER})`);
      minuteHandRef.current?.setAttribute("transform", `rotate(${angles.minuteAngle} ${CENTER} ${CENTER})`);
      secondHandRef.current?.setAttribute("transform", `rotate(${angles.secondAngle} ${CENTER} ${CENTER})`);
      frame = window.requestAnimationFrame(updateHands);
    };
    const stop = () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      frame = undefined;
      if (interval !== undefined) window.clearInterval(interval);
      interval = undefined;
    };
    const start = () => {
      stop();
      updateLabel();
      updateHands();
      interval = window.setInterval(updateLabel, 1000);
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

  return (
    <figure data-watch-face className="w-fit" aria-label={`Live watch face for Jaipur, India. ${timeLabel}`}>
      <div className="relative size-[220px] shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#171717] shadow-[0_20px_50px_-38px_rgba(0,0,0,0.8)] sm:size-[280px]">
          <svg
            viewBox="0 0 278 278"
            role="img"
            aria-label={`Current time in Jaipur, India: ${timeLabel}`}
            className="size-full"
          >
            {TICKS.map((index) => {
              const tick = tickCoordinates(index);
              return (
                <line
                  key={index}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                  stroke={tick.isHourMarker ? "var(--ink)" : "var(--ink-muted)"}
                  strokeWidth={tick.isHourMarker ? 1.7 : 1.1}
                  strokeLinecap="round"
                  opacity={tick.isHourMarker ? 1 : 0.7}
                />
              );
            })}

            <g fill="var(--ink)" fontFamily="var(--font-geist-sans)" fontSize="38.92" fontWeight="600" letterSpacing="-0.02em" textAnchor="middle" dominantBaseline="central">
              {NUMERALS.map((numeral) => <text key={numeral.value} x={numeral.x} y={numeral.y}>{numeral.value}</text>)}
            </g>

            <g stroke="var(--ink)" strokeLinecap="round">
              <line ref={hourHandRef} x1={CENTER} y1={CENTER} x2={CENTER} y2="75" strokeWidth="7" />
              <line ref={minuteHandRef} x1={CENTER} y1={CENTER} x2={CENTER} y2="47" strokeWidth="4.5" />
            </g>

            <line
              ref={secondHandRef}
              x1={CENTER}
              y1="157"
              x2={CENTER}
              y2="39"
              stroke="var(--focus-highlight)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <circle cx={CENTER} cy={CENTER} r="3.4" fill="#171717" stroke="var(--focus-highlight)" strokeWidth="2" />
          </svg>
      </div>
    </figure>
  );
}
