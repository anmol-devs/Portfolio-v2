"use client";

import { useEffect, useRef, type RefObject } from "react";

const BAR_COUNT = 7;
const GAP_RATIO = 0.6;
const SOURCE_BAND_COUNT = 5;
const SOURCE_BIN_START = 1;
const SOURCE_BIN_END = 34;
const SILENT_FALLBACK_MS = 650;
const PAUSED_BAR_HEIGHT_RATIO = 0.44;

function clamp01(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

function paintFallbackBands(time: number, values: Float32Array) {
  const centre = (values.length - 1) / 2;
  const timeSeconds = time / 1000;
  const beat = 0.55 + 0.45 * Math.abs(Math.sin(timeSeconds * 2.15));

  for (let index = 0; index < values.length; index += 1) {
    const distance = Math.abs(index - centre) / Math.max(1, centre);
    const centreWeight = 1 - 0.4 * distance ** 1.4;
    const primary = 0.5 + 0.5 * Math.sin(timeSeconds * 3.35 + index * 1.18);
    const secondary = 0.5 + 0.5 * Math.sin(timeSeconds * 5.7 - index * 0.83 + 1.1);
    const centrePulse = Math.exp(-(distance ** 2) * 2.4) * (0.45 + 0.55 * beat);
    values[index] = clamp01((0.12 + 0.46 * primary + 0.22 * secondary) * centreWeight + 0.28 * centrePulse);
  }
}

function paintBars(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  values: ArrayLike<number>,
  color: string,
  paused: boolean,
) {
  const barWidth = Math.min(height * 0.3, width / (BAR_COUNT + (BAR_COUNT - 1) * GAP_RATIO));
  const gap = barWidth * GAP_RATIO;
  const offset = (width - (BAR_COUNT * barWidth + (BAR_COUNT - 1) * gap)) / 2;
  const radius = barWidth / 2;
  const pausedBarHeight = Math.max(barWidth * 1.45, height * PAUSED_BAR_HEIGHT_RATIO);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = color;

  for (let index = 0; index < BAR_COUNT; index += 1) {
    const value = values[index] ?? 0;
    const barHeight = paused ? pausedBarHeight : Math.max(barWidth, value * height);
    const x = offset + index * (barWidth + gap);
    const y = (height - barHeight) / 2;
    ctx.globalAlpha = 0.44 + 0.56 * clamp01(value * 2.2);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, barWidth, barHeight, radius);
    else ctx.rect(x, y, barWidth, barHeight);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

export function MusicSpectrumBars({
  analyserRef,
  active,
}: {
  analyserRef: RefObject<AnalyserNode | null>;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const analyser = analyserRef.current;
    const color = getComputedStyle(canvas).color || "#4ade80";
    const sourceBands = new Float32Array(SOURCE_BIN_END - SOURCE_BIN_START);
    const sampledBands = new Float32Array(SOURCE_BAND_COUNT);
    const centredBands = new Float32Array(BAR_COUNT);
    const targetBands = new Float32Array(BAR_COUNT);
    const values = new Float32Array(BAR_COUNT);
    const frequencyData = analyser ? new Uint8Array(analyser.frequencyBinCount) : undefined;
    let frame = 0;
    let running = false;
    let visible = true;
    let lastFrame = 0;
    let signalReference = 0;

    const resizeCanvas = () => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { width: canvas.clientWidth, height: canvas.clientHeight };
    };

    const draw = (time: number) => {
      frame = 0;
      const { width, height } = resizeCanvas();
      if (!active) {
        paintBars(ctx, width, height, values.fill(0), color, true);
        canvas.dataset.visualizerSource = "idle";
        running = false;
        return;
      }

      const deltaSeconds = lastFrame ? Math.min(0.05, Math.max(0, (time - lastFrame) / 1000)) : 1 / 60;
      lastFrame = time;
      if (!signalReference) signalReference = time;

      let useFallback = true;
      if (analyser && frequencyData) {
        analyser.getByteFrequencyData(frequencyData);
        let strongest = 0;
        for (let bin = SOURCE_BIN_START; bin < SOURCE_BIN_END; bin += 1) {
          strongest = Math.max(strongest, frequencyData[bin] ?? 0);
        }
        if (strongest > 1) signalReference = time;
        useFallback = time - signalReference > SILENT_FALLBACK_MS;
      }

      if (useFallback) {
        canvas.dataset.visualizerSource = "fallback";
        paintFallbackBands(time, targetBands);
      } else if (frequencyData) {
        canvas.dataset.visualizerSource = "analyser";
        for (let index = 0; index < sourceBands.length; index += 1) {
          sourceBands[index] = (frequencyData[SOURCE_BIN_START + index] ?? 0) / 255;
        }

        for (let index = 0; index < SOURCE_BAND_COUNT; index += 1) {
          const start = Math.floor(index * sourceBands.length / SOURCE_BAND_COUNT);
          const end = Math.max(start + 1, Math.floor((index + 1) * sourceBands.length / SOURCE_BAND_COUNT));
          let total = 0;
          for (let bin = start; bin < end; bin += 1) total += sourceBands[bin] ?? 0;
          sampledBands[index] = clamp01(total / (end - start));
        }

        const barCentre = (BAR_COUNT - 1) / 2;
        for (let index = 0; index < BAR_COUNT; index += 1) {
          const distance = Math.abs(index - (BAR_COUNT - 1) / 2) / Math.max(1, (BAR_COUNT - 1) / 2);
          centredBands[index] = sampledBands[Math.min(SOURCE_BAND_COUNT - 1, Math.round(distance * (SOURCE_BAND_COUNT - 1)))] ?? 0;
        }

        for (let index = 0; index < BAR_COUNT; index += 1) {
          const previous = centredBands[index - 1] ?? centredBands[index] ?? 0;
          const current = centredBands[index] ?? 0;
          const next = centredBands[index + 1] ?? current;
          const distance = Math.abs(index - barCentre) / barCentre;
          const blended = (previous * 0.25 + current * 0.5 + next * 0.25) * (1 - 0.3 * distance ** 2) * 1.1;
          targetBands[index] = clamp01(blended * 1.4) ** 0.8;
        }
      }

      for (let index = 0; index < BAR_COUNT; index += 1) {
        const target = targetBands[index] ?? 0;
        const current = values[index] ?? 0;
        values[index] = current + (target - current) * (1 - Math.exp(-(target > current ? 24 : 8) * deltaSeconds));
      }

      paintBars(ctx, width, height, values, color, false);
      if (visible) frame = window.requestAnimationFrame(draw);
      else running = false;
    };

    const start = () => {
      if (running || !visible || !active) return;
      running = true;
      lastFrame = 0;
      frame = window.requestAnimationFrame(draw);
    };

    const stop = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      running = false;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      if (visible) start();
      else stop();
    }, { rootMargin: "80px" });
    observer.observe(canvas);

    const onVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    if (active) start();
    else draw(performance.now());

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [active, analyserRef]);

  return (
    <canvas
      ref={canvasRef}
      data-audio-visualizer="bars"
      data-visualizer-source="idle"
      aria-hidden="true"
      className="h-5 w-16 shrink-0 text-success"
    />
  );
}
