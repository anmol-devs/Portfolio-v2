import { describe, expect, it } from "vitest";
import {
  buildCalendarDays,
  formatDateLabel,
  parseIsoDate,
  toIsoDate,
} from "@/features/admin/components/smooth-date-picker";

describe("smooth date picker calendar helpers", () => {
  it("parses valid ISO dates and rejects impossible dates", () => {
    const parsed = parseIsoDate("2026-12-15");
    expect(parsed).not.toBeNull();
    expect(toIsoDate(parsed!)).toBe("2026-12-15");
    expect(parseIsoDate("2026-02-30")).toBeNull();
    expect(parseIsoDate("2026-13-01")).toBeNull();
    expect(parseIsoDate("not-a-date")).toBeNull();
  });

  it("formats selected dates for the trigger", () => {
    expect(formatDateLabel("2026-12-15")).toMatch(/15\b.*Dec.*\b2026/);
    expect(formatDateLabel("")).toBe("");
  });

  it("builds a six-week, Monday-first calendar grid", () => {
    const days = buildCalendarDays(2026, 11, new Date(2026, 11, 15, 12));
    expect(days).toHaveLength(42);
    expect(days[0]).toMatchObject({ iso: "2026-11-30", inMonth: false });
    expect(days[1]).toMatchObject({ iso: "2026-12-01", day: 1, inMonth: true });
    expect(days[15]).toMatchObject({ iso: "2026-12-15", day: 15, inMonth: true, isToday: true });
    expect(days[31]).toMatchObject({ iso: "2026-12-31", inMonth: true });
    expect(days[32]).toMatchObject({ iso: "2027-01-01", inMonth: false });
  });
});
