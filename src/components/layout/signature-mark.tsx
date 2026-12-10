"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  prepareSignature,
  SIGNATURE_CONFIG,
  type PreparedSignatureStroke,
} from "@/lib/signature-engine";

const SIGNATURE = prepareSignature();

function drawInkStroke(
  context: CanvasRenderingContext2D,
  stroke: PreparedSignatureStroke,
  from: number,
  to: number,
  scale: number,
  offsetX: number,
  offsetY: number,
) {
  context.fillStyle = SIGNATURE_CONFIG.inkColor;

  for (let index = from; index < to; index += 1) {
    const point = stroke.points[index];
    const x = point.x * scale + offsetX;
    const y = point.y * scale + offsetY;
    const radius = Math.max(0.35, (point.width / 2) * scale);

    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();

    if (index === 0) continue;

    const previous = stroke.points[index - 1];
    const previousX = previous.x * scale + offsetX;
    const previousY = previous.y * scale + offsetY;
    const previousRadius = Math.max(0.35, (previous.width / 2) * scale);
    const deltaX = x - previousX;
    const deltaY = y - previousY;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance < 0.01) continue;

    const normalX = -deltaY / distance;
    const normalY = deltaX / distance;

    context.beginPath();
    context.moveTo(previousX + normalX * previousRadius, previousY + normalY * previousRadius);
    context.lineTo(x + normalX * radius, y + normalY * radius);
    context.lineTo(x - normalX * radius, y - normalY * radius);
    context.lineTo(previousX - normalX * previousRadius, previousY - normalY * previousRadius);
    context.closePath();
    context.fill();
  }
}

export function SignatureMark() {
  const shellRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reducedMotion = reducedMotionQuery.matches;
    const drawn = SIGNATURE.strokes.map(() => 0);
    let inView = false;
    let started = false;
    let drawing = false;
    let complete = false;
    let elapsedMs = 0;
    let lastFrame = 0;
    let frame = 0;
    let introTimer = 0;
    let loopTimer = 0;
    let fadeAnimation: Animation | null = null;
    let devicePixelRatio = 1;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;

    const publishState = (state: "idle" | "writing" | "complete" | "paused") => {
      canvas.dataset.signatureState = state;
    };

    const fitCanvas = () => {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;

      const width = bounds.width;
      const height = bounds.height;
      devicePixelRatio = Math.min(SIGNATURE_CONFIG.maxDevicePixelRatio, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * devicePixelRatio));
      canvas.height = Math.max(1, Math.round(height * devicePixelRatio));

      const horizontalPadding = Math.max(16, width * 0.06);
      const verticalPadding = Math.max(12, height * 0.08);
      const signatureWidth = Math.max(1, SIGNATURE.bounds.maxX - SIGNATURE.bounds.minX);
      const signatureHeight = Math.max(1, SIGNATURE.bounds.maxY - SIGNATURE.bounds.minY);
      scale = Math.min(
        (width - 2 * horizontalPadding) / signatureWidth,
        (height - 2 * verticalPadding) / signatureHeight,
      );
      offsetX = (width - signatureWidth * scale) / 2 - SIGNATURE.bounds.minX * scale;
      offsetY = (height - signatureHeight * scale) / 2 - SIGNATURE.bounds.minY * scale;
    };

    const clear = () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
    };

    const drawVisibleInk = () => {
      clear();
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      for (let index = 0; index < SIGNATURE.strokes.length; index += 1) {
        drawInkStroke(context, SIGNATURE.strokes[index], 0, drawn[index], scale, offsetX, offsetY);
      }
    };

    const drawNewInk = () => {
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      for (let index = 0; index < SIGNATURE.strokes.length; index += 1) {
        const stroke = SIGNATURE.strokes[index];
        const inkTime = (elapsedMs - stroke.startMs) * SIGNATURE_CONFIG.speed;
        if (inkTime <= 0) continue;
        let end = drawn[index];
        while (end < stroke.points.length && stroke.points[end].time <= inkTime) end += 1;
        if (end > drawn[index]) {
          drawInkStroke(context, stroke, drawn[index], end, scale, offsetX, offsetY);
          drawn[index] = end;
        }
      }
    };

    const drawComplete = () => {
      clear();
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      for (let index = 0; index < SIGNATURE.strokes.length; index += 1) {
        const stroke = SIGNATURE.strokes[index];
        drawInkStroke(context, stroke, 0, stroke.points.length, scale, offsetX, offsetY);
        drawn[index] = stroke.points.length;
      }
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
      canvas.style.opacity = "1";
      canvas.style.filter = "none";
      clear();
      drawn.fill(0);
      elapsedMs = 0;
      complete = false;
      startDrawing();
    };

    const fadeAndReplay = () => {
      if (!inView || document.hidden) return;
      if (typeof canvas.animate !== "function") {
        resetAndReplay();
        return;
      }

      fadeAnimation = canvas.animate(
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
      publishState("complete");
      scheduleLoop();
    };

    const tick = (now: number) => {
      if (!drawing || !inView || document.hidden) return;
      const delta = lastFrame ? Math.min(50, Math.max(0, now - lastFrame)) : 1000 / 60;
      lastFrame = now;
      elapsedMs = Math.min(SIGNATURE.durationMs, elapsedMs + delta);
      drawNewInk();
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
      canvas.style.opacity = "1";
      canvas.style.filter = "none";
      publishState(complete ? "complete" : "paused");
    };

    fitCanvas();
    drawVisibleInk();
    publishState("idle");

    if (reducedMotion) {
      shell.dataset.visible = "true";
      canvas.dataset.visible = "true";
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
        canvas.dataset.visible = "true";
        begin();
      } else {
        pause();
      }
    }, { threshold: 0.25 });
    observer.observe(shell);

    const resizeObserver = new ResizeObserver(() => {
      fitCanvas();
      if (complete) drawComplete();
      else drawVisibleInk();
    });
    resizeObserver.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden) pause();
      else if (inView) begin();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleReducedMotion = () => {
      if (!reducedMotionQuery.matches) return;
      pause();
      fitCanvas();
      drawComplete();
      complete = true;
      shell.dataset.visible = "true";
      canvas.dataset.visible = "true";
      publishState("complete");
    };
    reducedMotionQuery.addEventListener("change", handleReducedMotion);

    return () => {
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotionQuery.removeEventListener("change", handleReducedMotion);
      window.clearTimeout(introTimer);
      window.clearTimeout(loopTimer);
      window.cancelAnimationFrame(frame);
      fadeAnimation?.cancel();
    };
  }, []);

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
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Anmol signature"
        data-visible="false"
        className="signature-mark-canvas"
      />
    </div>
  );
}
