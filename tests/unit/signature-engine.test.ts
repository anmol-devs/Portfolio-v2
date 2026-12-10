import { describe, expect, it } from "vitest";
import {
  ANMOL_SIGNATURE_STROKES,
  SIGNATURE_CONFIG,
  SIGNATURE_GLYPH,
  fountainPenWidth,
  prepareSignature,
  signaturePathData,
} from "@/lib/signature-engine";

describe("signature engine", () => {
  it("uses the supplied ReactBits configuration", () => {
    expect(SIGNATURE_CONFIG).toMatchObject({
      inkColor: "#E4E8F2",
      thickness: 1.05,
      speed: 0.75,
      aspectRatio: 2.35,
      introDelayMs: 520,
      loopPauseMs: 2400,
      loopFadeMs: 260,
    });
  });

  it("builds monotonic, sequential fountain strokes", () => {
    const signature = prepareSignature();

    expect(ANMOL_SIGNATURE_STROKES.length).toBeGreaterThan(10);
    expect(signature.strokes.length).toBe(ANMOL_SIGNATURE_STROKES.length);
    expect(signature.durationMs).toBeGreaterThan(3400);
    expect(signature.durationMs).toBeLessThan(3900);
    expect(signature.strokes[0].startMs).toBe(0);

    for (let index = 0; index < signature.strokes.length; index += 1) {
      const stroke = signature.strokes[index];
      expect(stroke.points.length).toBeGreaterThan(1);
      for (let point = 1; point < stroke.points.length; point += 1) {
        expect(stroke.points[point].time).toBeGreaterThanOrEqual(stroke.points[point - 1].time);
        expect(stroke.points[point].width).toBeGreaterThan(0);
      }
      if (index > 0) {
        const previous = signature.strokes[index - 1];
        expect(stroke.startMs - (previous.startMs + previous.durationMs)).toBeCloseTo(SIGNATURE_CONFIG.strokeGapMs, 5);
      }
    }
  });

  it("changes fountain width with direction and curvature", () => {
    const rising = fountainPenWidth({ thickness: 10, angle: -0.4, curvature: 0.8, pressure: 0.55 });
    const falling = fountainPenWidth({ thickness: 10, angle: 1.2, curvature: 0.8, pressure: 0.55 });
    const tightTurn = fountainPenWidth({ thickness: 10, angle: -0.4, curvature: 0.2, pressure: 0.55 });

    expect(rising).not.toBeCloseTo(falling);
    expect(tightTurn).not.toBeCloseTo(rising);
  });

  it("keeps the exact signature copy and builds a smooth pen path", () => {
    const path = signaturePathData(ANMOL_SIGNATURE_STROKES[0]);

    expect(SIGNATURE_GLYPH.text).toBe("Anmol");
    expect(SIGNATURE_GLYPH.viewBox).toEqual({ width: 946, height: 305 });
    expect(path.startsWith("M ")).toBe(true);
    expect(path.match(/C /g)?.length).toBeGreaterThan(3);
  });
});
