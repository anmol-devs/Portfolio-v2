"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
const PIXEL_CSS_SIZE = 1.5;

type FrameSurface = {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
};

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getServerReducedMotion() {
  return false;
}

function subscribeDocumentVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function getDocumentVisible() {
  return !document.hidden;
}

function getServerDocumentVisible() {
  return true;
}

function presentSakuraFrame(
  display: HTMLCanvasElement,
  frame: HTMLCanvasElement,
  cssWidth: number,
): void {
  const context = display.getContext("2d", { alpha: false });
  if (!context) return;
  const safeWidth = cssWidth > 0 ? cssWidth : 760;
  const pixelWidth = Math.max(1, Math.min(SAKURA_WIDTH, Math.round(safeWidth / PIXEL_CSS_SIZE)));
  const pixelHeight = Math.max(1, Math.round((pixelWidth * SAKURA_HEIGHT) / SAKURA_WIDTH));
  if (display.width !== pixelWidth) display.width = pixelWidth;
  if (display.height !== pixelHeight) display.height = pixelHeight;
  context.imageSmoothingEnabled = false;
  context.globalAlpha = 1;
  context.globalCompositeOperation = "source-over";
  context.drawImage(frame, 0, 0, pixelWidth, pixelHeight);
}

export function SakuraHero() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cacheRef = useRef<SakuraCache | null>(null);
  const frameRef = useRef<FrameSurface | null>(null);
  const displayWidthRef = useRef(0);
  const elapsedRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
  const documentVisible = useSyncExternalStore(
    subscribeDocumentVisibility,
    getDocumentVisible,
    getServerDocumentVisible,
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const cache = getSakuraCache();
    if (!cache) return;

    const frameCanvas = document.createElement("canvas");
    frameCanvas.width = SAKURA_WIDTH;
    frameCanvas.height = SAKURA_HEIGHT;
    const frameContext = frameCanvas.getContext("2d", { alpha: false });
    if (!frameContext) return;
    frameRef.current = { canvas: frameCanvas, context: frameContext };
    cacheRef.current = cache;
    paintSakuraFrame(frameContext, cache, 0);

    const initialWidth = host.getBoundingClientRect().width;
    displayWidthRef.current = initialWidth;
    presentSakuraFrame(canvas, frameCanvas, initialWidth);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: "80px" },
    );
    intersectionObserver.observe(host);

    const resizeObserver = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? host.getBoundingClientRect().width;
      displayWidthRef.current = width;
      const frame = frameRef.current;
      if (frame) presentSakuraFrame(canvas, frame.canvas, width);
      setReady(true);
    });
    resizeObserver.observe(host);

    return () => {
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!ready || reducedMotion || !inView || !documentVisible) return;
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    const cache = cacheRef.current;
    if (!canvas || !frame || !cache) return;

    let frameRequest = 0;
    let lastTimestamp = 0;
    let lastDraw = 0;
    let running = true;

    const tick = (timestamp: number) => {
      if (!running) return;
      frameRequest = window.requestAnimationFrame(tick);
      if (timestamp - lastDraw < FRAME_INTERVAL_MS) return;
      const delta = lastTimestamp ? Math.min(0.1, (timestamp - lastTimestamp) / 1000) : 0;
      lastTimestamp = timestamp;
      lastDraw = timestamp;
      elapsedRef.current += delta;
      paintSakuraFrame(frame.context, cache, elapsedRef.current);
      presentSakuraFrame(canvas, frame.canvas, displayWidthRef.current);
    };

    frameRequest = window.requestAnimationFrame(tick);
    return () => {
      running = false;
      window.cancelAnimationFrame(frameRequest);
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
        style={{ imageRendering: "pixelated" }}
        className={`absolute inset-0 size-full object-cover object-center transition-opacity duration-500 ease-out motion-reduce:transition-none ${
          ready ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
