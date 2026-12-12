import { describe, expect, it } from "vitest";
import {
  SIGNATURE,
  buildSignatureTimeline,
  easeSignatureProgress,
  getSignatureBrushCapOpacity,
  getSignaturePenProgress,
  getSignatureProgress,
} from "@/lib/signature-engine";

describe("signature engine", () => {
  it("loads a font-driven signature configuration", () => {
    expect(SIGNATURE.text).toBe("Anmol");
    expect(SIGNATURE.fontFamily).toBe("var(--font-signature)");
    expect(SIGNATURE.viewBox).toEqual({ width: 1800, height: 766 });
    expect(SIGNATURE.outline.startsWith("M")).toBe(true);
    expect(SIGNATURE.outline.length).toBeGreaterThan(1000);
    expect(SIGNATURE.glyphOutlines).toHaveLength(SIGNATURE.segments.length);
    expect(SIGNATURE.glyphOutlines.every((path) => path.startsWith("M"))).toBe(true);
    expect(SIGNATURE.glyphOutlines.join(" ")).toBe(SIGNATURE.outline);
    expect(SIGNATURE.brushCaps.length).toBeGreaterThan(0);
    expect(SIGNATURE.brushCaps.every((cap) => cap.r > 0 && cap.progress >= 0 && cap.progress <= 1)).toBe(true);
    expect(SIGNATURE.inkPaths.prefix.startsWith("M ")).toBe(true);
    expect(SIGNATURE.inkPaths.l.startsWith("M ")).toBe(true);
    expect(SIGNATURE.inkPaths.l.length).toBeGreaterThan(1_000);
    expect(SIGNATURE.inkPaths.lStartProgress).toBe(SIGNATURE.segments[3].endProgress);
    expect(SIGNATURE.path.startsWith("M ")).toBe(true);
    expect(SIGNATURE.path.match(/M /g)).toHaveLength(1);
    expect(SIGNATURE.path.match(/C /g)?.length ?? 0).toBeGreaterThan(100);
    expect(SIGNATURE.segments.map((segment) => segment.char).join("")).toBe("Anmol");
    expect(SIGNATURE.maskStrokeWidth).toBeGreaterThan(0);
  });

  it("builds one monotonic timeline across the continuous writing path", () => {
    const timeline = buildSignatureTimeline();

    expect(timeline).toHaveLength(SIGNATURE.segments.length);
    expect(timeline[0].startMs).toBe(0);
    for (let index = 1; index < timeline.length; index += 1) {
      expect(timeline[index].startMs).toBe(timeline[index - 1].endMs);
      expect(timeline[index].startProgress).toBe(timeline[index - 1].endProgress);
      expect(timeline[index].endMs).toBeGreaterThan(timeline[index].startMs);
      expect(timeline[index].startMs).toBeGreaterThan(timeline[index - 1].startMs);
    }
    expect(timeline[timeline.length - 1].endProgress).toBe(1);
  });

  it("uses a smooth pen-speed curve without overshoot", () => {
    expect(easeSignatureProgress(-1)).toBe(0);
    expect(easeSignatureProgress(0)).toBe(0);
    expect(easeSignatureProgress(0.5)).toBeCloseTo(0.5, 5);
    expect(easeSignatureProgress(1)).toBe(1);
    expect(easeSignatureProgress(2)).toBe(1);
    expect(easeSignatureProgress(0.1)).toBeLessThan(0.1);
    expect(easeSignatureProgress(0.9)).toBeGreaterThan(0.9);
  });

  it("keeps cubic control points inside their endpoint bounds", () => {
    const tokens = SIGNATURE.path.match(/[MC]|-?\d+(?:\.\d+)?/g) ?? [];
    let cursor: [number, number] | null = null;
    let segmentCount = 0;
    for (let index = 0; index < tokens.length;) {
      const token = tokens[index];
      if (token === "M") {
        cursor = [Number(tokens[index + 1]), Number(tokens[index + 2])];
        index += 3;
        continue;
      }
      expect(token).toBe("C");
      expect(cursor).not.toBeNull();
      const start = cursor!;
      const control1 = [Number(tokens[index + 1]), Number(tokens[index + 2])];
      const control2 = [Number(tokens[index + 3]), Number(tokens[index + 4])];
      const end: [number, number] = [Number(tokens[index + 5]), Number(tokens[index + 6])];
      for (let axis = 0; axis < 2; axis += 1) {
        const min = Math.min(start[axis], end[axis]) - 0.02;
        const max = Math.max(start[axis], end[axis]) + 0.02;
        expect(control1[axis]).toBeGreaterThanOrEqual(min);
        expect(control1[axis]).toBeLessThanOrEqual(max);
        expect(control2[axis]).toBeGreaterThanOrEqual(min);
        expect(control2[axis]).toBeLessThanOrEqual(max);
      }
      cursor = end;
      segmentCount += 1;
      index += 7;
    }
    expect(segmentCount).toBeGreaterThan(100);
  });

  it("reveals each brush cap only as the pen reaches it", () => {
    expect(getSignatureBrushCapOpacity(-1, 0.5)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.48, 0.5)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.5, 0.5)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.506, 0.5)).toBeGreaterThan(0);
    expect(getSignatureBrushCapOpacity(0.506, 0.5)).toBeLessThan(1);
    expect(getSignatureBrushCapOpacity(0.512, 0.5)).toBe(1);
    expect(getSignatureBrushCapOpacity(2, 0.5)).toBe(1);
    expect(getSignatureBrushCapOpacity(0, 0)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.001, 0)).toBe(1);
  });

  it("does not reveal a glyph brush cap before that glyph starts", () => {
    expect(getSignatureBrushCapOpacity(0.782, 0.790116, 0.783006)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.783006, 0.790116, 0.783006)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.790116, 0.790116, 0.783006)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.796, 0.790116, 0.783006)).toBeGreaterThan(0);
    expect(getSignatureBrushCapOpacity(0.802116, 0.790116, 0.783006)).toBe(1);
  });

  it("gives the dedicated l pen an independent local progress range", () => {
    const start = SIGNATURE.inkPaths.lStartProgress;
    expect(getSignaturePenProgress(-1, start)).toEqual({ prefix: 0, l: 0 });
    expect(getSignaturePenProgress(0, start)).toEqual({ prefix: 0, l: 0 });
    expect(getSignaturePenProgress(start / 2, start).prefix).toBeCloseTo(0.5, 6);
    expect(getSignaturePenProgress(start, start)).toEqual({ prefix: 1, l: 0 });
    expect(getSignaturePenProgress((start + 1) / 2, start).l).toBeCloseTo(0.5, 6);
    expect(getSignaturePenProgress(1, start)).toEqual({ prefix: 1, l: 1 });
    expect(getSignaturePenProgress(2, start)).toEqual({ prefix: 1, l: 1 });
  });

  it("maps global time to normalized writing-path progress", () => {
    const timeline = buildSignatureTimeline();
    const entry = timeline[1];
    const duration = timeline[timeline.length - 1].endMs;

    expect(getSignatureProgress(-1)).toBe(0);
    expect(getSignatureProgress(duration + 1)).toBe(1);
    const midpoint = getSignatureProgress(entry.startMs + entry.durationMs / 2);
    expect(midpoint).toBeGreaterThan(entry.startProgress);
    expect(midpoint).toBeLessThan(entry.endProgress);
  });
});
