"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/cn";

type RGB = readonly [number, number, number];

const INK = "#f2f0ea";
const HOVER = "#4f8cff";
const DOT_GAP = 6;
const WORDMARK_WIDTH_RATIO = 0.8;
const POINTER_RADIUS = 80;
const CROP = 0.2;
const GRAIN = 0.5;
const FONT_WEIGHT = 800;
const WARMTH_DISTANCE = 28;
const BOTTOM_INSET = 96;

function parseHex(value: string): RGB | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const hex = match[1].length === 3 ? match[1].split("").map((part) => part + part).join("") : match[1];
  return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
}

function dotRadius(alpha: number, gap: number) {
  return Math.sqrt(Math.max(0, Math.min(1, alpha))) * gap * 0.56;
}

function springStep(
  x: number,
  y: number,
  velocityX: number,
  velocityY: number,
  homeX: number,
  homeY: number,
  pointerX: number,
  pointerY: number,
  radius: number,
) {
  const offsetX = x - pointerX;
  const offsetY = y - pointerY;
  const distanceSquared = offsetX * offsetX + offsetY * offsetY;

  if (radius > 0 && distanceSquared < radius * radius) {
    const distance = Math.sqrt(distanceSquared) + 0.001;
    const push = (1 - distance / radius) * 2.6;
    velocityX += (offsetX / distance) * push;
    velocityY += (offsetY / distance) * push;
  }

  velocityX = (velocityX + (homeX - x) * 0.05) * 0.84;
  velocityY = (velocityY + (homeY - y) * 0.05) * 0.84;
  return [x + velocityX, y + velocityY, velocityX, velocityY] as const;
}

export function HalftoneWordmarkFooter({
  wordmark,
  fontFamily,
  className,
  height = "clamp(13rem, 20vw, 18rem)",
}: {
  wordmark: string;
  fontFamily: string;
  className?: string;
  height?: CSSProperties["height"];
}) {
  const footerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const canvas = canvasRef.current;
    if (!footer || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const ink = parseHex(INK) ?? [242, 240, 234];
    const hover = parseHex(HOVER) ?? [79, 140, 255];
    const warmthStyles = Array.from({ length: 33 }, (_, index) => {
      const warmth = index / 32;
      return `rgb(${Math.round(ink[0] + (hover[0] - ink[0]) * warmth)},${Math.round(ink[1] + (hover[1] - ink[1]) * warmth)},${Math.round(ink[2] + (hover[2] - ink[2]) * warmth)})`;
    });
    let width = 1;
    let heightPx = 1;
    let dpr = 1;
    let pointerX = -1e5;
    let pointerY = -1e5;
    let frame = 0;
    let visible = typeof IntersectionObserver === "undefined";
    let layoutDirty = true;
    let moving = false;
    let shock = { x: 0, y: 0, t: -1 };
    let dots = new Float32Array(0);
    let dotCount = 0;
    let grainPattern: CanvasPattern | null = null;
    let backgroundColor = "#0d0d0f";

    const layout = () => {
      const bounds = footer.getBoundingClientRect();
      width = Math.max(1, Math.round(bounds.width));
      heightPx = Math.max(1, Math.round(bounds.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      backgroundColor = getComputedStyle(footer).backgroundColor || backgroundColor;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(heightPx * dpr);

      const scratch = document.createElement("canvas");
      scratch.width = width;
      scratch.height = heightPx;
      const scratchContext = scratch.getContext("2d", { willReadFrequently: true });
      if (!scratchContext) return;

      scratchContext.font = `${FONT_WEIGHT} 100px ${fontFamily}`;
      const fittedFontSize = scratchContext.measureText(wordmark || " ").width > 0
        ? (width * WORDMARK_WIDTH_RATIO) / scratchContext.measureText(wordmark || " ").width * 100
        : 100;
      scratchContext.font = `${FONT_WEIGHT} ${fittedFontSize}px ${fontFamily}`;
      const metrics = scratchContext.measureText(wordmark || " ");
      const ascent = metrics.actualBoundingBoxAscent || fittedFontSize * 0.72;
      const crop = Math.max(0, Math.min(0.6, CROP));

      scratchContext.fillStyle = "#000";
      scratchContext.textBaseline = "alphabetic";
      scratchContext.fillText(wordmark || " ", (width - metrics.width) / 2, heightPx - BOTTOM_INSET + ascent * crop);
      const pixels = scratchContext.getImageData(0, 0, width, heightPx).data;
      const gap = Math.max(3, DOT_GAP);
      const columns = Math.ceil(width / gap);
      const rows = Math.ceil(heightPx / gap);
      const nextDots: number[] = [];

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          let alpha = 0;
          for (let sampleY = 0; sampleY < 3; sampleY += 1) {
            for (let sampleX = 0; sampleX < 3; sampleX += 1) {
              const x = Math.min(width - 1, Math.floor(column * gap + ((sampleX + 0.5) * gap) / 3));
              const y = Math.min(heightPx - 1, Math.floor(row * gap + ((sampleY + 0.5) * gap) / 3));
              alpha += pixels[(y * width + x) * 4 + 3];
            }
          }
          const opacity = alpha / (9 * 255);
          if (opacity < 0.06) continue;
          const x = column * gap + gap / 2;
          const y = row * gap + gap / 2;
          nextDots.push(x, y, 0, 0, x, y, dotRadius(opacity, gap));
        }
      }

      dots = new Float32Array(nextDots);
      dotCount = nextDots.length / 7;

      const grain = document.createElement("canvas");
      grain.width = 256;
      grain.height = 256;
      const grainContext = grain.getContext("2d");
      if (grainContext) {
        const image = grainContext.createImageData(256, 256);
        for (let index = 0; index < image.data.length; index += 4) {
          const value = Math.random() * 255;
          image.data[index] = value;
          image.data[index + 1] = value;
          image.data[index + 2] = value;
          image.data[index + 3] = Math.random() < 0.5 ? 0 : 255;
        }
        grainContext.putImageData(image, 0, 0);
      }
      grainPattern = context.createPattern(grain, "repeat");
      layoutDirty = false;
      moving = true;
    };

    const layoutIfVisible = () => {
      layoutDirty = true;
      if (!visible) return;
      layout();
      wake();
    };

    const draw = (time: number) => {
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.fillStyle = backgroundColor;
      context.fillRect(0, 0, width, heightPx);

      const pointerRadius = POINTER_RADIUS;
      const sinceShock = shock.t < 0 ? 1e9 : time - shock.t;
      const shockRadius = sinceShock * 0.9;
      let nextFrame = false;

      for (let index = 0; index < dotCount; index += 1) {
        const offset = index * 7;
        let x = dots[offset];
        let y = dots[offset + 1];
        let velocityX = dots[offset + 2];
        let velocityY = dots[offset + 3];
        const homeX = dots[offset + 4];
        const homeY = dots[offset + 5];

        if (sinceShock < 900) {
          const ringX = homeX - shock.x;
          const ringY = homeY - shock.y;
          const distance = Math.sqrt(ringX * ringX + ringY * ringY) + 0.001;
          const strength = 1 - Math.min(1, Math.abs(distance - shockRadius) / 26);
          if (strength > 0) {
            const push = strength * 3.2 * (1 - sinceShock / 900);
            velocityX += (ringX / distance) * push;
            velocityY += (ringY / distance) * push;
          }
        }

        const next = springStep(x, y, velocityX, velocityY, homeX, homeY, pointerX, pointerY, pointerRadius);
        x = next[0];
        y = next[1];
        velocityX = next[2];
        velocityY = next[3];

        if (Math.abs(velocityX) + Math.abs(velocityY) > 0.02 || Math.abs(x - homeX) + Math.abs(y - homeY) > 0.05) {
          nextFrame = true;
        } else {
          x = homeX;
          y = homeY;
          velocityX = 0;
          velocityY = 0;
        }

        dots[offset] = x;
        dots[offset + 1] = y;
        dots[offset + 2] = velocityX;
        dots[offset + 3] = velocityY;

        const warmth = Math.min(1, Math.hypot(x - homeX, y - homeY) / WARMTH_DISTANCE);
        context.fillStyle = warmth > 0.02 ? warmthStyles[Math.min(32, Math.round(warmth * 32))] : INK;
        context.beginPath();
        context.arc(x, y, dots[offset + 6], 0, Math.PI * 2);
        context.fill();
      }

      if (grainPattern && GRAIN > 0) {
        context.globalAlpha = Math.min(1, GRAIN) * 0.09;
        context.globalCompositeOperation = "overlay";
        context.fillStyle = grainPattern;
        context.fillRect(0, 0, width, heightPx);
        context.globalAlpha = 1;
        context.globalCompositeOperation = "source-over";
      }

      moving = nextFrame || sinceShock < 900;
    };

    const loop = (time: number) => {
      frame = 0;
      if (!visible) return;
      draw(time);
      if (moving) frame = requestAnimationFrame(loop);
    };

    const wake = () => {
      moving = true;
      if (!frame && visible) frame = requestAnimationFrame(loop);
    };

    const localPoint = (event: PointerEvent) => {
      const bounds = footer.getBoundingClientRect();
      return [event.clientX - bounds.left, event.clientY - bounds.top] as const;
    };

    const onPointerMove = (event: PointerEvent) => {
      const [x, y] = localPoint(event);
      pointerX = x;
      pointerY = y;
      wake();
    };

    const onPointerLeave = () => {
      pointerX = -1e5;
      pointerY = -1e5;
      wake();
    };

    const onPointerDown = (event: PointerEvent) => {
      const [x, y] = localPoint(event);
      shock = { x, y, t: performance.now() };
      wake();
    };

    const resizeObserver = new ResizeObserver(() => {
      layoutDirty = true;
      if (visible) {
        layout();
        wake();
      }
    });
    resizeObserver.observe(footer);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (!visible) return;
      if (layoutDirty) layout();
      wake();
    });
    intersectionObserver.observe(footer);

    let active = true;
    const ready = document.fonts?.ready;
    const wordmarkFontReady = document.fonts?.load(`${FONT_WEIGHT} 100px ${fontFamily}`);
    wordmarkFontReady?.then(() => {
      if (!active) return;
      layoutIfVisible();
    }).catch(() => undefined);
    ready?.then(() => {
      if (!active) return;
      layoutIfVisible();
    }).catch(() => undefined);

    footer.addEventListener("pointermove", onPointerMove);
    footer.addEventListener("pointerleave", onPointerLeave);
    footer.addEventListener("pointerdown", onPointerDown);
    if (!("IntersectionObserver" in window)) {
      layout();
      draw(performance.now());
      wake();
    }

    return () => {
      active = false;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      footer.removeEventListener("pointermove", onPointerMove);
      footer.removeEventListener("pointerleave", onPointerLeave);
      footer.removeEventListener("pointerdown", onPointerDown);
    };
  }, [fontFamily, wordmark]);

  return (
    <div
      ref={footerRef}
      role="img"
      aria-label={`${wordmark} wordmark`}
      data-halftone-wordmark
      className={cn("halftone-wordmark-footer", className)}
      style={{ height, background: "var(--canvas)" }}
    >
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
