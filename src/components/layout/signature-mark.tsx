"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import {
  ANMOL_SIGNATURE_STROKES,
  prepareSignature,
  SIGNATURE_CONFIG,
  SIGNATURE_GLYPH,
  signaturePathData,
} from "@/lib/signature-engine";

const SIGNATURE = prepareSignature();
const LAST_STROKE_INDEX = ANMOL_SIGNATURE_STROKES.length - 1;
const FLOURISH_PATH = signaturePathData(ANMOL_SIGNATURE_STROKES[LAST_STROKE_INDEX]);
const REVEAL_RECT_WIDTH = 1200;
const REVEAL_START_X = -REVEAL_RECT_WIDTH;
const REVEAL_END_X = -158;

export function SignatureMark() {
  const shellRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const glyphRef = useRef<SVGGElement>(null);
  const revealRef = useRef<SVGRectElement>(null);
  const maskId = `signature-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  useEffect(() => {
    const shell = shellRef.current;
    const svg = svgRef.current;
    const glyph = glyphRef.current;
    const reveal = revealRef.current;
    if (!shell || !svg || !glyph || !reveal) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedMotion = reducedMotionQuery.matches;
    let inView = false;
    let fontsReady = false;
    let started = false;
    let drawing = false;
    let complete = false;
    let elapsedMs = 0;
    let lastFrame = 0;
    let frame = 0;
    let introTimer = 0;
    let loopTimer = 0;
    let fontTimer = 0;
    let fadeAnimation: Animation | null = null;

    const publishState = (state: "idle" | "writing" | "complete" | "paused") => {
      svg.dataset.signatureState = state;
    };

    const setRevealProgress = (progress: number) => {
      const clamped = Math.min(1, Math.max(0, progress));
      reveal.setAttribute("x", String(REVEAL_START_X + (REVEAL_END_X - REVEAL_START_X) * clamped));
    };

    const closeMask = () => {
      glyph.dataset.maskState = "closed";
      glyph.setAttribute("mask", `url(#${maskId})`);
    };

    const openMask = () => {
      glyph.dataset.maskState = "open";
      glyph.removeAttribute("mask");
    };

    const drawComplete = () => {
      setRevealProgress(1);
      openMask();
    };

    const updateInk = (elapsed: number) => {
      setRevealProgress(elapsed / SIGNATURE.durationMs);
    };

    const scheduleLoop = () => {
      window.clearTimeout(loopTimer);
      if (!complete || reducedMotion || !inView || document.hidden) return;
      loopTimer = window.setTimeout(fadeAndReplay, SIGNATURE_CONFIG.loopPauseMs);
    };

    const resetAndReplay = () => {
      if (!inView || document.hidden) return;
      fadeAnimation?.cancel();
      fadeAnimation = null;
      svg.style.opacity = "1";
      svg.style.filter = "none";
      setRevealProgress(0);
      closeMask();
      elapsedMs = 0;
      complete = false;
      startDrawing();
    };

    const fadeAndReplay = () => {
      if (!inView || document.hidden) return;
      if (typeof svg.animate !== "function") {
        resetAndReplay();
        return;
      }

      fadeAnimation = svg.animate(
        [
          { opacity: 1, filter: "blur(0px)" },
          { opacity: 0, filter: "blur(2px)" },
        ],
        { duration: SIGNATURE_CONFIG.loopFadeMs, easing: "ease-in", fill: "forwards" },
      );
      fadeAnimation.onfinish = resetAndReplay;
    };

    const finish = () => {
      drawing = false;
      complete = true;
      drawComplete();
      publishState("complete");
      scheduleLoop();
    };

    const tick = (now: number) => {
      if (!drawing || !inView || document.hidden) return;
      const delta = lastFrame ? Math.min(50, Math.max(0, now - lastFrame)) : 1000 / 60;
      lastFrame = now;
      elapsedMs = Math.min(SIGNATURE.durationMs, elapsedMs + delta);
      updateInk(elapsedMs);
      if (elapsedMs >= SIGNATURE.durationMs) finish();
      else frame = window.requestAnimationFrame(tick);
    };

    const startDrawing = () => {
      if (!inView || document.hidden || reducedMotion) return;
      drawing = true;
      publishState("writing");
      lastFrame = 0;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(tick);
    };

    const begin = () => {
      if (!fontsReady) return;

      if (reducedMotion) {
        drawComplete();
        complete = true;
        publishState("complete");
        return;
      }

      if (!started) {
        started = true;
        publishState("writing");
        window.clearTimeout(introTimer);
        introTimer = window.setTimeout(startDrawing, SIGNATURE_CONFIG.introDelayMs);
        return;
      }

      if (complete) scheduleLoop();
      else startDrawing();
    };

    const pause = () => {
      drawing = false;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(introTimer);
      window.clearTimeout(loopTimer);
      fadeAnimation?.cancel();
      fadeAnimation = null;
      svg.style.opacity = "1";
      svg.style.filter = "none";
      publishState(complete ? "complete" : "paused");
    };

    setRevealProgress(0);
    closeMask();
    publishState("idle");

    if (reducedMotion) {
      shell.dataset.visible = "true";
      svg.dataset.visible = "true";
      drawComplete();
      complete = true;
      publishState("complete");
    }

    const observer = new IntersectionObserver(([entry]) => {
      const nextInView = Boolean(entry?.isIntersecting);
      if (nextInView === inView) return;
      inView = nextInView;

      if (inView) {
        shell.dataset.visible = "true";
        svg.dataset.visible = "true";
        begin();
      } else {
        pause();
      }
    }, { threshold: 0.25 });
    observer.observe(shell);

    const handleVisibility = () => {
      if (document.hidden) pause();
      else if (inView) begin();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleReducedMotion = () => {
      if (!reducedMotionQuery.matches) return;
      pause();
      drawComplete();
      complete = true;
      shell.dataset.visible = "true";
      svg.dataset.visible = "true";
      publishState("complete");
    };
    reducedMotionQuery.addEventListener("change", handleReducedMotion);

    const textElement = glyph.querySelector("text");
    const fontReadyTimeout = new Promise<void>((resolve) => {
      fontTimer = window.setTimeout(resolve, 1800);
    });
    const loadFont = async () => {
      try {
        if (document.fonts && textElement) {
          const family = getComputedStyle(textElement).fontFamily;
          if (family) await document.fonts.load(`400 1em ${family}`, SIGNATURE_GLYPH.text);
          await document.fonts.ready;
        }
        await Promise.race([document.fonts?.ready ?? Promise.resolve(), fontReadyTimeout]);
      } catch {
        await fontReadyTimeout;
      } finally {
        window.clearTimeout(fontTimer);
        fontsReady = true;
        svg.dataset.fontReady = "true";
        if (inView) begin();
      }
    };
    void loadFont();

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotionQuery.removeEventListener("change", handleReducedMotion);
      window.clearTimeout(introTimer);
      window.clearTimeout(loopTimer);
      window.clearTimeout(fontTimer);
      window.cancelAnimationFrame(frame);
      fadeAnimation?.cancel();
    };
  }, [maskId]);

  return (
    <div
      ref={shellRef}
      className="signature-mark-shell"
      data-signature-mark
      style={{
        "--signature-max-width": `${SIGNATURE_CONFIG.maxWidthRem}rem`,
        "--signature-aspect": String(SIGNATURE_CONFIG.aspectRatio),
        "--signature-intro-fade": `${SIGNATURE_CONFIG.introFadeMs}ms`,
        "--signature-intro-translate": `${SIGNATURE_CONFIG.introTranslateMs}ms`,
      } as CSSProperties}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label="Anmol signature"
        data-visible="false"
        data-font-ready="false"
        className="signature-mark-svg"
        viewBox={`0 0 ${SIGNATURE_GLYPH.viewBox.width} ${SIGNATURE_GLYPH.viewBox.height}`}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
      >
        <defs>
          <linearGradient id={`${maskId}-reveal`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="white" />
            <stop offset="0.92" stopColor="white" />
            <stop offset="1" stopColor="black" />
          </linearGradient>
          <mask
            id={maskId}
            x="0"
            y="0"
            width={SIGNATURE_GLYPH.viewBox.width}
            height={SIGNATURE_GLYPH.viewBox.height}
            maskUnits="userSpaceOnUse"
          >
            <rect width={SIGNATURE_GLYPH.viewBox.width} height={SIGNATURE_GLYPH.viewBox.height} fill="black" />
            <rect
              ref={revealRef}
              data-signature-reveal
              x={REVEAL_START_X}
              y="-100"
              width={REVEAL_RECT_WIDTH}
              height="505"
              fill={`url(#${maskId}-reveal)`}
              transform="skewX(-4)"
            />
          </mask>
        </defs>
        <g ref={glyphRef} data-signature-glyph data-mask-state="closed" mask={`url(#${maskId})`}>
          <text
            x={SIGNATURE_GLYPH.x}
            y={SIGNATURE_GLYPH.y}
            fontSize={SIGNATURE_GLYPH.fontSize}
            aria-hidden="true"
            className="signature-mark-text"
          >
            {SIGNATURE_GLYPH.text}
          </text>
          <path d={FLOURISH_PATH} data-signature-flourish fill="none" className="signature-mark-flourish" />
        </g>
      </svg>
    </div>
  );
}
