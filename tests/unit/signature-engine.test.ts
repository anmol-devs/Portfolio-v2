import { describe, expect, it } from "vitest";
import {
  SIGNATURE,
  buildSignatureTimeline,
  easeSignatureProgress,
  getGlyphProgress,
} from "@/lib/signature-engine";

describe("signature engine", () => {
  it("loads a font-driven signature configuration", () => {
    expect(SIGNATURE.text).toBe("Anmol");
    expect(SIGNATURE.fontFamily).toBe("var(--font-signature)");
    expect(SIGNATURE.viewBox).toEqual({ width: 1800, height: 766 });
    expect(SIGNATURE.glyphs.map((glyph) => glyph.char).join("")).toBe("Anmol");
    expect(SIGNATURE.glyphs.every((glyph) => glyph.d.startsWith("M "))).toBe(true);
    expect(SIGNATURE.maskStrokeWidth).toBeGreaterThan(0);
  });

  it("builds a sequential timeline with a short natural overlap", () => {
    const timeline = buildSignatureTimeline();

    expect(timeline).toHaveLength(SIGNATURE.glyphs.length);
    expect(timeline[0].startMs).toBe(0);
    for (let index = 1; index < timeline.length; index += 1) {
      expect(timeline[index].startMs).toBe(
        timeline[index - 1].endMs - SIGNATURE.timing.overlapMs,
      );
      expect(timeline[index].endMs).toBeGreaterThan(timeline[index].startMs);
      expect(timeline[index].startMs).toBeGreaterThan(timeline[index - 1].startMs);
    }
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

  it("maps global time to per-glyph progress", () => {
    const timeline = buildSignatureTimeline();
    const entry = timeline[1];

    expect(getGlyphProgress(entry.startMs - 1, entry)).toBe(0);
    expect(getGlyphProgress(entry.startMs + entry.durationMs / 2, entry)).toBeCloseTo(0.5, 5);
    expect(getGlyphProgress(entry.endMs + 1, entry)).toBe(1);
  });
});
