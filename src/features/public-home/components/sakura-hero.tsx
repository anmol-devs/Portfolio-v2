"use client";

import { useEffect, useRef, useState } from "react";
import {
  getSakuraCache,
  paintSakuraFrame,
  SAKURA_HEIGHT,
  SAKURA_WIDTH,
  type SakuraCache,
} from "@/features/public-home/sakura-scene";

export const SAKURA_HERO_LABEL =
  "A dark twilight sakura tree in blossom, leaning over still water beneath a glowing moon.";

const FRAME_INTERVAL_MS = 1000 / 30;

export function SakuraHero() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacheRef = useRef<SakuraCache | null>(null);
  const elapsedRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [inView, setInView] = useState(true);
  const [documentVisible, setDocumentVisible] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const context = canvas.getContext("2d", { alpha: false });
    const cache = getSakuraCache();
    if (!context || !cache) return;
    cacheRef.current = cache;
    context.fillStyle = "#080b16";
    context.fillRect(0, 0, SAKURA_WIDTH, SAKURA_HEIGHT);
    paintSakuraFrame(context, cache, 0);
    setReady(true);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    motionQuery.addEventListener("change", onMotionChange);

    const onVisibilityChange = () => setDocumentVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "80px" },
    );
    observer.observe(host);

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!ready || reducedMotion || !inView || !documentVisible) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: false });
    const cache = cacheRef.current;
    if (!canvas || !context || !cache) return;

    let frame = 0;
    let lastTimestamp = 0;
    let lastDraw = 0;
    let running = true;

    const tick = (timestamp: number) => {
      if (!running) return;
      frame = window.requestAnimationFrame(tick);
      if (timestamp - lastDraw < FRAME_INTERVAL_MS) return;
      const delta = lastTimestamp ? Math.min(0.1, (timestamp - lastTimestamp) / 1000) : 0;
      lastTimestamp = timestamp;
      lastDraw = timestamp;
      elapsedRef.current += delta;
      paintSakuraFrame(context, cache, elapsedRef.current);
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
    };
  }, [ready, reducedMotion, inView, documentVisible]);

  const state = !ready ? "loading" : reducedMotion ? "static" : "playing";

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={SAKURA_HERO_LABEL}
      data-sakura-hero=""
      data-sakura-state={state}
      className="absolute inset-0 overflow-hidden bg-[#080b16]"
    >
      <canvas
        ref={canvasRef}
        width={SAKURA_WIDTH}
        height={SAKURA_HEIGHT}
        aria-hidden="true"
        data-sakura-canvas=""
        className={`absolute inset-0 size-full object-cover object-center transition-opacity duration-500 ease-out motion-reduce:transition-none ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
