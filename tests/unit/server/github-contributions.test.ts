import { describe, expect, it } from "vitest";
import { parseGitHubContributionsHtml } from "@/server/github/contributions";

const fixture = `
  <td data-date="2026-01-02" id="day-2" data-level="2" class="ContributionCalendar-day"></td>
  <td data-date="2026-01-01" id="day-1" data-level="0" class="ContributionCalendar-day"></td>
  <td data-date="2026-01-03" id="day-3" data-level="4" class="ContributionCalendar-day"></td>
  <tool-tip for="day-1">No contributions on January 1st.</tool-tip>
  <tool-tip for="day-2">7 contributions on January 2nd.</tool-tip>
  <tool-tip for="day-3">1,024 contributions on January 3rd.</tool-tip>
`;

describe("GitHub contribution parser", () => {
  it("parses dated counts, zero days and thousands separators", () => {
    expect(parseGitHubContributionsHtml(fixture)).toEqual([
      { date: "2026-01-01", count: 0 },
      { date: "2026-01-02", count: 7 },
      { date: "2026-01-03", count: 1024 },
    ]);
  });

  it("returns an empty list when the calendar is missing", () => {
    expect(parseGitHubContributionsHtml("<html><body>Unavailable</body></html>")).toEqual([]);
  });
});
