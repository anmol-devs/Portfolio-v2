import { describe, expect, it } from "vitest";
import {
  SIGNATURE,
  buildSignatureTimeline,
  easeSignatureProgress,
  getSignatureBrushCapOpacity,
  getSignatureProgress,
  getSignatureStrokeProgress,
} from "@/lib/signature-engine";

function isPointInPolygon(x: number, y: number, polygonPath: string) {
  const nums = polygonPath.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  const pts: Array<[number, number]> = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    pts.push([nums[i], nums[i + 1]]);
  }
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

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
    expect(SIGNATURE.strokes.length).toBeGreaterThanOrEqual(5);
    expect(SIGNATURE.strokes[0].startProgress).toBe(0);
    expect(SIGNATURE.strokes[SIGNATURE.strokes.length - 1].endProgress).toBe(1);
    for (let index = 0; index < SIGNATURE.strokes.length; index += 1) {
      const stroke = SIGNATURE.strokes[index];
      expect(stroke.path.startsWith("M ")).toBe(true);
      expect(stroke.clipPath.startsWith("M ")).toBe(true);
      expect(stroke.endProgress).toBeGreaterThan(stroke.startProgress);
      if (index > 0) {
        expect(stroke.startProgress).toBe(SIGNATURE.strokes[index - 1].endProgress);
      }
    }
    const lUp = SIGNATURE.strokes.find((stroke) => stroke.id === "l-up");
    const lDown = SIGNATURE.strokes.find((stroke) => stroke.id === "l-down");
    expect(lUp).toBeDefined();
    expect(lDown).toBeDefined();
    expect(lUp!.endProgress).toBe(lDown!.startProgress);
    expect(SIGNATURE.path.startsWith("M ")).toBe(true);
    expect(SIGNATURE.path.match(/M /g)).toHaveLength(1);
    expect(SIGNATURE.path.match(/C /g)?.length ?? 0).toBeGreaterThan(100);
    expect(SIGNATURE.segments.map((segment) => segment.char).join("")).toBe("Anmol");
    expect(SIGNATURE.maskStrokeWidth).toBeGreaterThan(0);
  });

  it("clips the lowercase l ascender away from the descending stem", () => {
    const lUp = SIGNATURE.strokes.find((stroke) => stroke.id === "l-up")!;
    const lDown = SIGNATURE.strokes.find((stroke) => stroke.id === "l-down")!;
    const prematureDescenderPoints: Array<[number, number]> = [
      [1407, 428],
      [1402, 445],
      [1400, 455],
      [1397, 468],
      [1404, 498],
      [1424, 518],
    ];
    for (const [x, y] of prematureDescenderPoints) {
      expect(isPointInPolygon(x, y, lUp.clipPath)).toBe(false);
      expect(isPointInPolygon(x, y, lDown.clipPath)).toBe(true);
    }
  });

  it("clips the capital A upstroke away from premature arch and crossbar junctions", () => {
    const aUp = SIGNATURE.strokes.find((stroke) => stroke.id === "A-up")!;
    const aArch = SIGNATURE.strokes.find((stroke) => stroke.id === "A-arch")!;
    const aBar = SIGNATURE.strokes.find((stroke) => stroke.id === "A-bar")!;
    const prematureBarPoints: Array<[number, number]> = [
      [432, 488],
      [440, 488],
      [475, 488],
    ];
    for (const [x, y] of prematureBarPoints) {
      expect(isPointInPolygon(x, y, aUp.clipPath)).toBe(false);
      expect(isPointInPolygon(x, y, aBar.clipPath)).toBe(true);
    }
    const prematureArchPoints: Array<[number, number]> = [
      [492, 405],
      [502, 405],
      [540, 405],
    ];
    for (const [x, y] of prematureArchPoints) {
      expect(isPointInPolygon(x, y, aUp.clipPath)).toBe(false);
      expect(isPointInPolygon(x, y, aArch.clipPath)).toBe(true);
    }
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
    expect(getSignatureBrushCapOpacity(0.502, 0.5)).toBeGreaterThan(0);
    expect(getSignatureBrushCapOpacity(0.502, 0.5)).toBeLessThan(1);
    expect(getSignatureBrushCapOpacity(0.504, 0.5)).toBe(1);
    expect(getSignatureBrushCapOpacity(2, 0.5)).toBe(1);
    expect(getSignatureBrushCapOpacity(0, 0)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.001, 0)).toBe(1);
  });

  it("does not reveal a glyph brush cap before that glyph starts", () => {
    expect(getSignatureBrushCapOpacity(0.782, 0.790116, 0.783006)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.783006, 0.790116, 0.783006)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.790116, 0.790116, 0.783006)).toBe(0);
    expect(getSignatureBrushCapOpacity(0.792, 0.790116, 0.783006)).toBeGreaterThan(0);
    expect(getSignatureBrushCapOpacity(0.794116, 0.790116, 0.783006)).toBe(1);
  });

  it("maps each clipped stroke layer to an isolated progress range", () => {
    const lUp = SIGNATURE.strokes.find((stroke) => stroke.id === "l-up")!;
    expect(getSignatureStrokeProgress(-1, lUp.startProgress, lUp.endProgress)).toBe(0);
    expect(getSignatureStrokeProgress(lUp.startProgress, lUp.startProgress, lUp.endProgress)).toBe(0);
    expect(
      getSignatureStrokeProgress((lUp.startProgress + lUp.endProgress) / 2, lUp.startProgress, lUp.endProgress),
    ).toBeCloseTo(0.5, 6);
    expect(getSignatureStrokeProgress(lUp.endProgress, lUp.startProgress, lUp.endProgress)).toBe(1);
    expect(getSignatureStrokeProgress(2, lUp.startProgress, lUp.endProgress)).toBe(1);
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
