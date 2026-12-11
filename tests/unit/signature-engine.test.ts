import { describe, expect, it } from "vitest";
import {
  SIGNATURE,
  buildSignatureTimeline,
  easeSignatureProgress,
  getSignatureGlyphCoverageOpacity,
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

  it("settles onto the exact outline without changing finished frames", () => {
    expect(getSignatureGlyphCoverageOpacity(0, 0, 1_000)).toBe(0);
    expect(getSignatureGlyphCoverageOpacity(910, 0, 1_000)).toBe(0);
    expect(getSignatureGlyphCoverageOpacity(955, 0, 1_000)).toBeGreaterThan(0);
    expect(getSignatureGlyphCoverageOpacity(955, 0, 1_000)).toBeLessThan(1);
    expect(getSignatureGlyphCoverageOpacity(1_000, 0, 1_000)).toBe(1);
    expect(getSignatureGlyphCoverageOpacity(2_000, 0, 1_000)).toBe(1);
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
