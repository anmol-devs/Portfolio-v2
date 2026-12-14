import { describe, expect, it } from "vitest";
import { bottomScrollFade } from "@/lib/scroll-fade";

const base = { viewportHeight: 900, scrollHeight: 1900, bandHeight: 64 };

describe("bottomScrollFade", () => {
  it("stays inactive when there is no overflow or no dock band", () => {
    expect(bottomScrollFade({ ...base, scrollHeight: 900, scrollY: 0 })).toBe(0);
    expect(bottomScrollFade({ ...base, bandHeight: 0, scrollY: 0 })).toBe(0);
  });

  it("is fully active above the final half-band", () => {
    expect(bottomScrollFade({ ...base, scrollY: 0 })).toBe(1);
    expect(bottomScrollFade({ ...base, scrollY: 600 })).toBe(1);
  });

  it("ramps linearly through the final half-band", () => {
    expect(bottomScrollFade({ ...base, scrollY: 984 })).toBeCloseTo(16 / 32, 5);
    expect(bottomScrollFade({ ...base, scrollY: 992 })).toBeCloseTo(8 / 32, 5);
    expect(bottomScrollFade({ ...base, scrollY: 999.25 })).toBeCloseTo(0.75 / 32, 5);
    expect(bottomScrollFade({ ...base, scrollY: 1000 })).toBe(0);
  });

  it("clamps overscroll and short overflow safely", () => {
    expect(bottomScrollFade({ ...base, scrollY: -40 })).toBe(1);
    expect(bottomScrollFade({ ...base, scrollY: 1400 })).toBe(0);
    expect(bottomScrollFade({ ...base, scrollHeight: 920, scrollY: 0 })).toBeCloseTo(20 / 32, 5);
  });
});
