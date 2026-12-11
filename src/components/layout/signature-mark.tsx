"use client";

import { useEffect, useId, useMemo, useRef, type CSSProperties } from "react";
import {
  buildSignatureTimeline,
  getSignatureDuration,
  getSignatureProgressFromTimeline,
  SIGNATURE,
  type SignatureConfig,
} from "@/lib/signature-engine";

const DEFAULT_DURATION_MS = getSignatureDuration(SIGNATURE);

export function SignatureMark({ signature = SIGNATURE }: { signature?: SignatureConfig }) {
  const shellRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const glyphRef = useRef<SVGGElement>(null);
  const maskId = `signature-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const timeline = useMemo(
    () => signature === SIGNATURE ? buildSignatureTimeline(SIGNATURE) : buildSignatureTimeline(signature),
    [signature],
  );
  const durationMs = useMemo(
    () => signature === SIGNATURE ? DEFAULT_DURATION_MS : getSignatureDuration(signature),
    [signature],
  );

  useEffect(() => {
    const shell = shellRef.current;
    const svg = svgRef.current;
    const glyph = glyphRef.current;
    if (!shell || !svg || !glyph) return;

    const penPath = svg.querySelector<SVGPathElement>("[data-signature-pen]");
    if (!penPath) return;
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

    const setInkProgress = (elapsed: number) => {
      const progress = getSignatureProgressFromTimeline(elapsed, timeline);
      penPath.setAttribute("stroke-dashoffset", String(1 - progress));
      penPath.setAttribute("opacity", progress > 0.001 ? "1" : "0");
    };

    const resetInk = () => {
      penPath.setAttribute("stroke-dashoffset", "1");
      penPath.setAttribute("opacity", "0");
      glyph.dataset.maskState = "closed";
      glyph.setAttribute("mask", `url(#${maskId})`);
    };

    const openMask = () => {
      penPath.setAttribute("stroke-dashoffset", "0");
      penPath.setAttribute("opacity", "1");
      glyph.dataset.maskState = "open";
      glyph.removeAttribute("mask");
    };

    const scheduleLoop = () => {
      window.clearTimeout(loopTimer);
      if (!complete || reducedMotion || !inView || document.hidden) return;
      loopTimer = window.setTimeout(fadeAndReplay, signature.timing.holdMs);
    };

    const resetAndReplay = () => {
      if (!inView || document.hidden) return;
      fadeAnimation?.cancel();
      fadeAnimation = null;
      svg.style.opacity = "1";
      svg.style.filter = "none";
      resetInk();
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
        { duration: signature.timing.fadeMs, easing: "ease-in", fill: "forwards" },
      );
      fadeAnimation.onfinish = resetAndReplay;
    };

    const finish = () => {
      drawing = false;
      complete = true;
      openMask();
      publishState("complete");
      scheduleLoop();
    };

    const tick = (now: number) => {
      if (!drawing || !inView || document.hidden) return;
      const delta = lastFrame ? Math.min(50, Math.max(0, now - lastFrame)) : 1000 / 60;
      lastFrame = now;
      elapsedMs = Math.min(durationMs, elapsedMs + delta);
      setInkProgress(elapsedMs);
      if (elapsedMs >= durationMs) finish();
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
        elapsedMs = durationMs;
        setInkProgress(durationMs);
        complete = true;
        openMask();
        publishState("complete");
        return;
      }

      if (!started) {
        started = true;
        publishState("writing");
        window.clearTimeout(introTimer);
        introTimer = window.setTimeout(startDrawing, signature.timing.introDelayMs);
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

    resetInk();
    publishState("idle");

    if (reducedMotion) {
      shell.dataset.visible = "true";
      svg.dataset.visible = "true";
      elapsedMs = durationMs;
      setInkProgress(durationMs);
      complete = true;
      openMask();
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
      elapsedMs = durationMs;
      setInkProgress(durationMs);
      complete = true;
      shell.dataset.visible = "true";
      svg.dataset.visible = "true";
      openMask();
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
          if (family) await document.fonts.load(`${signature.fontWeight} 1em ${family}`, signature.text);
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
  }, [durationMs, maskId, signature, timeline]);

  return (
    <div
      ref={shellRef}
      className="signature-mark-shell"
      data-signature-mark
      style={{
        "--signature-max-width": `${signature.stage.maxWidthRem}rem`,
        "--signature-aspect": String(signature.viewBox.width / signature.viewBox.height),
        "--signature-intro-fade": `${signature.stage.introFadeMs}ms`,
        "--signature-intro-translate": `${signature.stage.introTranslateMs}ms`,
      } as CSSProperties}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label={`${signature.text} signature`}
        data-visible="false"
        data-font-ready="false"
        className="signature-mark-svg"
        viewBox={`0 0 ${signature.viewBox.width} ${signature.viewBox.height}`}
        preserveAspectRatio="xMidYMid meet"
        shapeRendering="geometricPrecision"
      >
        <defs>
          <mask
            id={maskId}
            x="0"
            y="0"
            width={signature.viewBox.width}
            height={signature.viewBox.height}
            maskUnits="userSpaceOnUse"
          >
            <rect width={signature.viewBox.width} height={signature.viewBox.height} fill="black" />
            <path
              d={signature.path}
              data-signature-pen
              pathLength={1}
              fill="none"
              stroke="white"
              strokeWidth={signature.maskStrokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1 1"
              strokeDashoffset={1}
              opacity={0}
            />
          </mask>
        </defs>
        <g ref={glyphRef} data-signature-glyph data-mask-state="closed" mask={`url(#${maskId})`}>
          <text
            x={signature.textX}
            y={signature.textY}
            fontSize={signature.fontSize}
            fontFamily={signature.fontFamily}
            fontWeight={signature.fontWeight}
            aria-hidden="true"
            className="signature-mark-text"
          >
            {signature.text}
          </text>
        </g>
      </svg>
    </div>
  );
}
