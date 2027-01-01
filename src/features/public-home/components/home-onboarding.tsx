"use client";

import { useCallback, useEffect, useRef } from "react";
import { animate, useMotionValue, useMotionValueEvent, useSpring } from "motion/react";

const AUTOPLAY_DELAY_MS = 700;
const AUTOPLAY_DURATION_MS = 3500;
const WHEEL_SENSITIVITY = 0.00125;
const ZOOM_START = 0.06;
const ZOOM_END = 0.88;
const FINISH_PROGRESS = 0.985;
const SPRING = { stiffness: 240, damping: 33, mass: 0.85, restDelta: 0.0005 } as const;
const GREETING = "Welcome to Anmol’s";
const WORD = "PORTFOLIO";
const WORD_ZOOM_GLYPH_INDEX = 5;

type Geometry = {
  viewportWidth: number;
  viewportHeight: number;
  oCenterX: number;
  oCenterY: number;
  targetScale: number;
};

const INITIAL_GEOMETRY: Geometry = {
  viewportWidth: 1200,
  viewportHeight: 800,
  oCenterX: 600,
  oCenterY: 400,
  targetScale: 1,
};

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(value: number) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(value: number) {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(value: number) {
  const t = clamp01(value);
  return 1 - Math.pow(1 - t, 3);
}

function measureInk(text: string, size: number, fontTemplate: string) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.font = fontTemplate.replace("__SIZE__", String(size));
  const metrics = context.measureText(text);
  return {
    advance: metrics.width,
    left: metrics.actualBoundingBoxLeft,
    right: metrics.actualBoundingBoxRight,
    ascent: metrics.actualBoundingBoxAscent,
    descent: metrics.actualBoundingBoxDescent,
    width: metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight,
  };
}

function findGlyphRuns(data: Uint8ClampedArray, width: number, height: number) {
  const active = new Array<boolean>(width).fill(false);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 32) active[x] = true;
    }
  }
  const runs: Array<{ start: number; end: number }> = [];
  let start = -1;
  for (let x = 0; x <= width; x += 1) {
    const on = x < width && active[x];
    if (on && start < 0) start = x;
    if (!on && start >= 0) {
      runs.push({ start, end: x - 1 });
      start = -1;
    }
  }
  return runs;
}

export function HomeOnboarding({ onFinish }: { onFinish: (focusMain?: boolean) => void }) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const greetingRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);
  const geometryRef = useRef<Geometry>(INITIAL_GEOMETRY);
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);

  const targetProgress = useMotionValue(0);
  const progress = useSpring(targetProgress, SPRING);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const applyProgress = useCallback((raw: number) => {
    const overlay = overlayRef.current;
    const backdrop = backdropRef.current;
    const camera = cameraRef.current;
    if (!overlay || !backdrop || !camera) return;

    const p = clamp01(raw);
    const geometry = geometryRef.current;
    const zoomT = clamp01((p - ZOOM_START) / (ZOOM_END - ZOOM_START));
    const scale = 1 + (geometry.targetScale - 1) * easeInOutCubic(zoomT);
    const moveT = easeOutCubic(Math.min(1, zoomT / 0.58));
    const dx = geometry.viewportWidth / 2 - geometry.oCenterX;
    const dy = geometry.viewportHeight / 2 - geometry.oCenterY;

    camera.style.transformOrigin = `${geometry.oCenterX.toFixed(2)}px ${geometry.oCenterY.toFixed(2)}px`;
    camera.style.transform = `translate3d(${(dx * moveT).toFixed(2)}px, ${(dy * moveT).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    camera.style.opacity = (1 - smoothstep((p - 0.86) / 0.12)).toFixed(4);
    backdrop.style.opacity = (1 - smoothstep((p - 0.72) / 0.18)).toFixed(4);
    overlay.style.setProperty("--onboarding-progress", p.toFixed(4));
    overlay.style.setProperty("--onboarding-flicker", (1 - smoothstep((p - 0.18) / 0.28)).toFixed(3));
  }, []);

  useMotionValueEvent(progress, "change", (value) => {
    applyProgress(value);
    if (value >= FINISH_PROGRESS && targetProgress.get() >= 0.999 && !finishedRef.current) {
      finishedRef.current = true;
      onFinishRef.current(true);
    }
  });

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    if (new URLSearchParams(window.location.search).get("intro") === "0") {
      finishedRef.current = true;
      onFinishRef.current(false);
      return;
    }

    const canvas = canvasRef.current;
    const greetingLabel = greetingRef.current;
    const wordLabel = wordRef.current;
    if (!canvas || !greetingLabel || !wordLabel) return;

    finishedRef.current = false;
    let disposed = false;
    let interacted = false;
    let autoControls: ReturnType<typeof animate> | null = null;
    let touch: { startY: number; startTarget: number; moved: boolean } | null = null;

    const html = document.documentElement;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    const previousOverscroll = html.style.overscrollBehavior;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    const layout = () => {
      if (disposed) return;
      const context = canvas.getContext("2d");
      if (!context) return;

      const viewportWidth = overlay.clientWidth;
      const viewportHeight = overlay.clientHeight;
      if (viewportWidth <= 0 || viewportHeight <= 0) return;

      const density = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
      const backingWidth = Math.max(1, Math.round(viewportWidth * density));
      const backingHeight = Math.max(1, Math.round(viewportHeight * density));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;

      const scaleX = backingWidth / viewportWidth;
      const scaleY = backingHeight / viewportHeight;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, backingWidth, backingHeight);
      context.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      context.textAlign = "left";
      context.textBaseline = "alphabetic";

      const style = getComputedStyle(greetingLabel);
      const fontTemplate = `${style.fontStyle} ${style.fontWeight} __SIZE__px ${style.fontFamily}`;
      const rootFontSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const lockupWidth = Math.min(viewportWidth * 0.84, 56 * rootFontSize);

      const greetingBase = measureInk(GREETING, 100, fontTemplate);
      const wordBase = measureInk(WORD, 100, fontTemplate);
      if (!greetingBase || !wordBase || greetingBase.width <= 0 || wordBase.width <= 0) return;

      const greetingSize = (100 * lockupWidth) / greetingBase.width;
      const wordSize = (100 * lockupWidth) / wordBase.width;
      const greetingInk = measureInk(GREETING, greetingSize, fontTemplate);
      const wordInk = measureInk(WORD, wordSize, fontTemplate);
      if (!greetingInk || !wordInk) return;

      const inkLeft = viewportWidth / 2 - lockupWidth / 2;
      const gap = Math.max(10, Math.min(22, viewportWidth * 0.017));
      const totalHeight = greetingInk.ascent + greetingInk.descent + gap + wordInk.ascent + wordInk.descent;
      const top = (viewportHeight - totalHeight) / 2;
      const greetingX = inkLeft + greetingInk.left;
      const greetingY = top + greetingInk.ascent;
      const wordX = inkLeft + wordInk.left;
      const wordTop = top + greetingInk.ascent + greetingInk.descent + gap;
      const wordY = wordTop + wordInk.ascent;

      context.fillStyle = "#f2f2ef";
      context.fillStyle = getComputedStyle(overlay).color;
      context.font = fontTemplate.replace("__SIZE__", String(greetingSize));
      context.fillText(GREETING, greetingX, greetingY);
      context.font = fontTemplate.replace("__SIZE__", String(wordSize));
      context.fillText(WORD, wordX, wordY);

      const bitmap = context.getImageData(0, 0, backingWidth, backingHeight);
      for (let index = 3; index < bitmap.data.length; index += 4) {
        bitmap.data[index] = bitmap.data[index] >= 128 ? 255 : 0;
      }
      context.putImageData(bitmap, 0, 0);

      let oCenterX = wordX - wordInk.left + lockupWidth / 2;
      let oCenterY = wordY - (wordInk.ascent - wordInk.descent) / 2;
      let oWidth = wordInk.width;

      const scanPad = 4;
      const regionX = Math.max(0, Math.floor((inkLeft - scanPad) * scaleX));
      const regionY = Math.max(0, Math.floor((wordTop - scanPad) * scaleY));
      const regionWidth = Math.min(
        backingWidth - regionX,
        Math.ceil((lockupWidth + scanPad * 2) * scaleX),
      );
      const regionHeight = Math.min(
        backingHeight - regionY,
        Math.ceil((wordInk.ascent + wordInk.descent + scanPad * 2) * scaleY),
      );
      if (regionWidth > 0 && regionHeight > 0) {
        const image = context.getImageData(regionX, regionY, regionWidth, regionHeight).data;
        const runs = findGlyphRuns(image, regionWidth, regionHeight);
        const targetRun = runs[WORD_ZOOM_GLYPH_INDEX];
        if (runs.length === WORD.length && targetRun) {
          let minY = regionHeight;
          let maxY = -1;
          for (let y = 0; y < regionHeight; y += 1) {
            for (let x = targetRun.start; x <= targetRun.end; x += 1) {
              if (image[(y * regionWidth + x) * 4 + 3] > 32) {
                if (y < minY) minY = y;
                if (y > maxY) maxY = y;
              }
            }
          }
          if (maxY >= minY) {
            const left = (regionX + targetRun.start) / scaleX;
            const right = (regionX + targetRun.end + 1) / scaleX;
            const glyphTop = (regionY + minY) / scaleY;
            const bottom = (regionY + maxY + 1) / scaleY;
            oCenterX = (left + right) / 2;
            oCenterY = (glyphTop + bottom) / 2;
            oWidth = right - left;
          }
        }
      }

      const diagonal = Math.hypot(viewportWidth, viewportHeight);
      const targetScale = Math.min(48, Math.max(12, (diagonal * 1.08) / Math.max(oWidth, 1)));
      geometryRef.current = {
        viewportWidth,
        viewportHeight,
        oCenterX,
        oCenterY,
        targetScale,
      };
      applyProgress(progress.get());
    };

    const stopAutoplay = () => {
      if (autoControls) {
        autoControls.stop();
        autoControls = null;
      }
    };

    const startScrub = () => {
      if (interacted) return;
      interacted = true;
      stopAutoplay();
      overlay.dataset.mode = "scrub";
    };

    const finishImmediately = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      stopAutoplay();
      onFinishRef.current(true);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      startScrub();
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const delta = (event.deltaY || event.deltaX) * multiplier;
      if (!delta) return;
      targetProgress.set(clamp01(targetProgress.get() + delta * WHEEL_SENSITIVITY));
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        touch = null;
        return;
      }
      touch = {
        startY: event.touches[0].clientY,
        startTarget: targetProgress.get(),
        moved: false,
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!touch || event.touches.length !== 1) return;
      event.preventDefault();
      const y = event.touches[0].clientY;
      if (!touch.moved) {
        if (Math.abs(touch.startY - y) < 2) return;
        touch.moved = true;
        startScrub();
        touch.startY = y;
        touch.startTarget = targetProgress.get();
      }
      const distance = Math.max(240, Math.min(window.innerHeight * 0.58, 480));
      targetProgress.set(clamp01(touch.startTarget + (touch.startY - y) / distance));
    };

    const onTouchEnd = () => {
      touch = null;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === "Escape" || event.key === "Enter") {
        event.preventDefault();
        finishImmediately();
        return;
      }
      const step =
        event.key === "PageDown"
          ? 0.22
          : event.key === "ArrowDown" || event.key === "ArrowRight"
            ? 0.1
            : event.key === " "
              ? 0.16
              : event.key === "PageUp"
                ? -0.22
                : event.key === "ArrowUp" || event.key === "ArrowLeft"
                  ? -0.1
                  : 0;
      if (!step) return;
      event.preventDefault();
      startScrub();
      targetProgress.set(clamp01(targetProgress.get() + step));
    };

    const startAutoplay = () => {
      if (disposed) return;
      layout();
      overlay.dataset.ready = "true";
      if (interacted) return;
      autoControls = animate(targetProgress, 1, {
        delay: AUTOPLAY_DELAY_MS / 1000,
        duration: AUTOPLAY_DURATION_MS / 1000,
        ease: "linear",
      });
    };

    layout();
    overlay.focus({ preventScroll: true });

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", layout);
    document.fonts?.addEventListener("loadingdone", layout);

    if (document.fonts?.ready) {
      document.fonts.ready.then(startAutoplay, startAutoplay);
    } else {
      startAutoplay();
    }

    return () => {
      disposed = true;
      stopAutoplay();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", layout);
      document.fonts?.removeEventListener("loadingdone", layout);
      html.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
      html.style.overscrollBehavior = previousOverscroll;
    };
  }, [applyProgress, progress, targetProgress]);

  return (
    <div
      ref={overlayRef}
      className="home-onboarding"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Anmol’s Portfolio"
      data-home-onboarding
      data-mode="auto"
      tabIndex={-1}
    >
      <div ref={backdropRef} className="home-onboarding-backdrop" aria-hidden="true" />
      <div className="home-onboarding-flicker" aria-hidden="true">
        <div className="home-onboarding-shimmer">
          <div className="home-onboarding-reveal">
            <div ref={cameraRef} className="home-onboarding-camera">
              <canvas ref={canvasRef} className="home-onboarding-canvas" />
            </div>
          </div>
        </div>
      </div>
      <p className="sr-only" aria-hidden="true">
        <span ref={greetingRef} className="home-onboarding-greeting">
          {GREETING}
        </span>{" "}
        <span ref={wordRef} className="home-onboarding-word">
          {WORD}
        </span>
      </p>
    </div>
  );
}
