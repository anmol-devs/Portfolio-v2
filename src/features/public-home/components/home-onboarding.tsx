"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useRef } from "react";
import { animate, useMotionValue, useMotionValueEvent, useSpring } from "motion/react";

const AUTOPLAY_DELAY_MS = 3000;
const AUTOPLAY_DURATION_MS = 3200;
const WHEEL_SENSITIVITY = 0.00135;
const REVEAL_START = 0.5;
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

function hash(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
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
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const oCanvasRef = useRef<HTMLCanvasElement>(null);
  const glitchARef = useRef<HTMLImageElement>(null);
  const glitchBRef = useRef<HTMLImageElement>(null);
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
    const oCanvas = oCanvasRef.current;
    if (!overlay || !backdrop || !camera || !oCanvas) return;

    const p = clamp01(raw);
    const geometry = geometryRef.current;
    const scale = 1 + (geometry.targetScale - 1) * easeInOutCubic(p);
    const centerT = easeOutCubic(clamp01(p / 0.18));
    const translateX = (geometry.viewportWidth / 2 - geometry.oCenterX) * centerT;
    const translateY = (geometry.viewportHeight / 2 - geometry.oCenterY) * centerT;
    const reveal = smoothstep((p - REVEAL_START) / (1 - REVEAL_START));
    const opacity = (1 - reveal).toFixed(4);

    camera.style.opacity = opacity;
    oCanvas.style.transformOrigin = `${geometry.oCenterX.toFixed(2)}px ${geometry.oCenterY.toFixed(2)}px`;
    oCanvas.style.transform =
      p > 0
        ? `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
        : "none";
    backdrop.style.opacity = opacity;
    overlay.style.setProperty("--onboarding-progress", p.toFixed(4));
    overlay.style.setProperty("--onboarding-flicker", (1 - smoothstep((p - 0.16) / 0.24)).toFixed(3));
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

    const bgCanvas = bgCanvasRef.current;
    const canvas = canvasRef.current;
    const oCanvas = oCanvasRef.current;
    const glitchA = glitchARef.current;
    const glitchB = glitchBRef.current;
    const greetingLabel = greetingRef.current;
    const wordLabel = wordRef.current;
    if (!bgCanvas || !canvas || !oCanvas || !glitchA || !glitchB || !greetingLabel || !wordLabel) return;

    finishedRef.current = false;
    let disposed = false;
    let interacted = false;
    let autoControls: ReturnType<typeof animate> | null = null;
    let touch: { startY: number; startTarget: number; moved: boolean } | null = null;
    let glitchSnapshot = "";

    let bgCols = 0;
    let bgRows = 0;
    let bgImage: ImageData | null = null;
    let bgContext: CanvasRenderingContext2D | null = null;
    let bgFrame = 0;
    let bgLastDraw = 0;

    const html = document.documentElement;
    const previousHtmlOverflow = html.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;
    const previousOverscroll = html.style.overscrollBehavior;
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";

    const syncBackgroundSize = () => {
      const cols = Math.max(1, Math.ceil(overlay.clientWidth / 8));
      const rows = Math.max(1, Math.ceil(overlay.clientHeight / 8));
      if (cols === bgCols && rows === bgRows) return;
      bgCols = cols;
      bgRows = rows;
      bgCanvas.width = cols;
      bgCanvas.height = rows;
      bgContext = bgCanvas.getContext("2d");
      bgImage = bgContext?.createImageData(cols, rows) ?? null;
    };

    const drawBackground = (now: number) => {
      bgFrame = window.requestAnimationFrame(drawBackground);
      if (!bgContext || !bgImage || !bgCols || !bgRows) return;
      if (now - bgLastDraw < 32) return;
      bgLastDraw = now;

      const data = bgImage.data;
      data.fill(0);
      const time = now / 1000;
      const bandHeight = Math.max(3, Math.round(bgRows * 0.07));
      const scanY = ((time / 3.45) % 1) * (bgRows + bandHeight) - bandHeight;

      for (let y = 1; y < bgRows; y += 2) {
        for (let x = 1; x < bgCols; x += 2) {
          const offset = y - scanY;
          const scan =
            offset >= -bandHeight && offset <= 0
              ? 1 - Math.abs(offset + bandHeight / 2) / (bandHeight / 2 + 1)
              : 0;
          const alpha = 12 + hash(x * 13 + y * 7) * 10 + scan * 82;
          const index = (y * bgCols + x) * 4;
          data[index] = 242;
          data[index + 1] = 242;
          data[index + 2] = 239;
          data[index + 3] = Math.min(255, Math.round(alpha));
        }
      }

      for (let index = 0; index < 64; index += 1) {
        const speed = 0.7 + hash(index + 41) * 2.1;
        const wave = Math.sin(time * speed + hash(index + 73) * Math.PI * 2);
        if (wave < 0.84) continue;
        const x = Math.floor(hash(index + 11) * bgCols);
        const y = Math.floor(hash(index + 29) * bgRows);
        const pixel = (y * bgCols + x) * 4;
        const alpha = Math.round(((wave - 0.84) / 0.16) * 170);
        if (alpha > data[pixel + 3]) {
          data[pixel] = 242;
          data[pixel + 1] = 242;
          data[pixel + 2] = 239;
          data[pixel + 3] = alpha;
        }
      }

      for (let index = 0; index < 5; index += 1) {
        const x = Math.floor((0.12 + hash(index + 17) * 0.76) * bgCols);
        const speed = 1.1 + hash(index + 37) * 1.8;
        const y = Math.floor((time * speed + hash(index + 59) * bgRows) % bgRows);
        const pixel = (y * bgCols + x) * 4;
        data[pixel] = 242;
        data[pixel + 1] = 242;
        data[pixel + 2] = 239;
        data[pixel + 3] = 130;
      }

      bgContext.putImageData(bgImage, 0, 0);
    };

    const layout = () => {
      if (disposed) return;
      const context = canvas.getContext("2d");
      const oContext = oCanvas.getContext("2d");
      if (!context || !oContext) return;

      const viewportWidth = overlay.clientWidth;
      const viewportHeight = overlay.clientHeight;
      if (viewportWidth <= 0 || viewportHeight <= 0) return;
      syncBackgroundSize();

      const density = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
      const backingWidth = Math.max(1, Math.round(viewportWidth * density));
      const backingHeight = Math.max(1, Math.round(viewportHeight * density));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;
      if (oCanvas.width !== backingWidth) oCanvas.width = backingWidth;
      if (oCanvas.height !== backingHeight) oCanvas.height = backingHeight;
      oContext.setTransform(1, 0, 0, 1, 0, 0);
      oContext.clearRect(0, 0, backingWidth, backingHeight);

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

      const greetingHeight = greetingInk.ascent + greetingInk.descent;
      const wordHeight = wordInk.ascent + wordInk.descent;
      const greetingTop = greetingY - greetingInk.ascent;
      overlay.style.setProperty("--glitch-a-top", `${(greetingTop + greetingHeight * 0.24).toFixed(2)}px`);
      overlay.style.setProperty(
        "--glitch-a-bottom",
        `${(viewportHeight - (greetingTop + greetingHeight * 0.82)).toFixed(2)}px`,
      );
      overlay.style.setProperty("--glitch-b-top", `${(wordTop + wordHeight * 0.3).toFixed(2)}px`);
      overlay.style.setProperty(
        "--glitch-b-bottom",
        `${(viewportHeight - (wordTop + wordHeight * 0.78)).toFixed(2)}px`,
      );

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
            const cropX = regionX + targetRun.start;
            const cropY = regionY + minY;
            const cropWidth = targetRun.end - targetRun.start + 1;
            const cropHeight = maxY - minY + 1;
            oContext.drawImage(canvas, cropX, cropY, cropWidth, cropHeight, cropX, cropY, cropWidth, cropHeight);
            context.save();
            context.setTransform(1, 0, 0, 1, 0, 0);
            context.clearRect(cropX, cropY, cropWidth, cropHeight);
            context.restore();

            const left = cropX / scaleX;
            const right = (cropX + cropWidth) / scaleX;
            const glyphTop = cropY / scaleY;
            const bottom = (cropY + cropHeight) / scaleY;
            oCenterX = (left + right) / 2;
            oCenterY = (glyphTop + bottom) / 2;
            oWidth = right - left;
          }
        }
      }

      const snapshot = canvas.toDataURL("image/png");
      if (snapshot !== glitchSnapshot) {
        glitchSnapshot = snapshot;
        glitchA.src = snapshot;
        glitchB.src = snapshot;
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
    bgFrame = window.requestAnimationFrame(drawBackground);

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
      window.cancelAnimationFrame(bgFrame);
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
      <div ref={backdropRef} className="home-onboarding-backdrop" aria-hidden="true">
        <canvas ref={bgCanvasRef} className="home-onboarding-bg" />
      </div>
      <div className="home-onboarding-flicker" aria-hidden="true">
        <div className="home-onboarding-shimmer">
          <div className="home-onboarding-reveal">
            <div ref={cameraRef} className="home-onboarding-camera">
              <canvas ref={canvasRef} className="home-onboarding-canvas" />
              <div className="home-onboarding-glitch-wrap">
                <img ref={glitchARef} className="home-onboarding-glitch home-onboarding-glitch-a" alt="" draggable={false} />
                <img ref={glitchBRef} className="home-onboarding-glitch home-onboarding-glitch-b" alt="" draggable={false} />
              </div>
              <canvas
                ref={oCanvasRef}
                className="home-onboarding-canvas home-onboarding-o-canvas"
                data-onboarding-o=""
                aria-hidden="true"
              />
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
