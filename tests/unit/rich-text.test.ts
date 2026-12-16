import { describe, expect, it } from "vitest";
import {
  clearRichTextMarks,
  legacyMusicIntroRichText,
  legacyProjectCaptionRichText,
  legacyProjectParagraphRichText,
  normalizeRichText,
  replaceRichTextRange,
  richTextToPlain,
  toggleRichTextMark,
} from "@/lib/rich-text";
import { getDefaultHomepageCopy } from "@/config/homepage-copy";

describe("rich text", () => {
  it("normalizes marks, merges adjacent spans and collapses whitespace", () => {
    const value = normalizeRichText([
      { text: "  Hello   ", marks: ["underline", "emphasis", "emphasis"] },
      { text: "world  ", marks: ["emphasis", "underline"] },
      { text: " again", marks: [] },
    ]);
    expect(value).toEqual([
      { text: "Hello world", marks: ["emphasis", "underline"] },
      { text: " again", marks: [] },
    ]);
    expect(richTextToPlain(value)).toBe("Hello world again");
  });

  it("toggles and clears marks only inside the selected range", () => {
    const initial = normalizeRichText("Hello calm world", { collapseWhitespace: false });
    const toggled = toggleRichTextMark(initial, 6, 10, "emphasis");
    expect(toggled).toEqual([
      { text: "Hello ", marks: [] },
      { text: "calm", marks: ["emphasis"] },
      { text: " world", marks: [] },
    ]);
    expect(toggleRichTextMark(toggled, 6, 10, "emphasis")).toEqual(initial);
    expect(clearRichTextMarks(toggled, 6, 10)).toEqual(initial);
  });

  it("replaces a range while preserving the local mark", () => {
    const initial = normalizeRichText([
      { text: "Hello ", marks: [] },
      { text: "there", marks: ["emphasis"] },
    ], { collapseWhitespace: false });
    expect(replaceRichTextRange(initial, 6, 11, "friend")).toEqual([
      { text: "Hello ", marks: [] },
      { text: "friend", marks: ["emphasis"] },
    ]);
  });

  it("reproduces the existing automatic project and music highlights", () => {
    expect(legacyProjectParagraphRichText("A clear lead. The rest remains plain.")).toEqual([
      { text: "A clear lead.", marks: ["emphasis"] },
      { text: " The rest remains plain.", marks: [] },
    ]);
    expect(legacyProjectCaptionRichText("Discovery and booking flow")).toEqual([
      { text: "Discovery and", marks: ["emphasis"] },
      { text: " booking flow", marks: [] },
    ]);
    expect(legacyMusicIntroRichText("Music keeps me in flow. Time reminds me of the goal.")).toEqual([
      { text: "Music keeps me in flow.", marks: ["emphasis"] },
      { text: " Time reminds me of the ", marks: [] },
      { text: "goal", marks: ["emphasis", "underline"] },
      { text: ".", marks: [] },
    ]);
  });

  it("keeps current homepage highlight defaults intact", () => {
    const defaults = getDefaultHomepageCopy();
    expect(defaults.aboutParagraphs).toHaveLength(2);
    expect(defaults.projectParagraphs).toHaveLength(2);
    expect(defaults.aboutParagraphs[0].some((span) => span.marks.includes("emphasis"))).toBe(true);
    expect(defaults.projectParagraphs[0].some((span) => span.marks.includes("underline"))).toBe(true);
  });
});
