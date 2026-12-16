export const RICH_TEXT_MARKS = ["emphasis", "underline"] as const;

export type RichTextMark = (typeof RICH_TEXT_MARKS)[number];

export type RichTextSpan = {
  text: string;
  marks: RichTextMark[];
};

export type RichText = RichTextSpan[];

export type RichTextInput =
  | string
  | null
  | undefined
  | { text?: unknown; marks?: readonly unknown[] }
  | ReadonlyArray<unknown>;

export type NormalizeRichTextOptions = {
  collapseWhitespace?: boolean;
};

export const RICH_TEXT_UNDERLINE_CLASS =
  "underline decoration-white/35 decoration-dashed decoration-1 underline-offset-4";

function normalizeMarks(value: unknown): RichTextMark[] {
  if (!Array.isArray(value)) return [];
  const supplied = new Set(value.filter((mark): mark is RichTextMark => typeof mark === "string"));
  return RICH_TEXT_MARKS.filter((mark) => supplied.has(mark));
}

function markKey(marks: readonly RichTextMark[]) {
  return marks.join("|");
}

function mergeSpans(spans: readonly RichTextSpan[]): RichText {
  const merged: RichText = [];
  for (const span of spans) {
    if (!span.text) continue;
    const marks = normalizeMarks(span.marks);
    const previous = merged[merged.length - 1];
    if (previous && markKey(previous.marks) === markKey(marks)) previous.text += span.text;
    else merged.push({ text: span.text, marks });
  }
  return merged;
}

function collapseWithMarks(spans: readonly RichTextSpan[]): RichText {
  const characters: Array<{ value: string; marks: RichTextMark[]; isSpace: boolean }> = [];
  let previousWasSpace = true;

  for (const span of spans) {
    const marks = normalizeMarks(span.marks);
    for (const value of span.text) {
      if (/\s/.test(value)) {
        if (previousWasSpace) continue;
        characters.push({ value: " ", marks, isSpace: true });
        previousWasSpace = true;
      } else {
        characters.push({ value, marks, isSpace: false });
        previousWasSpace = false;
      }
    }
  }

  while (characters.at(-1)?.isSpace) characters.pop();

  for (let index = 0; index < characters.length; index += 1) {
    if (!characters[index].isSpace) continue;
    const previous = characters[index - 1];
    const next = characters[index + 1];
    const previousKey = previous ? markKey(previous.marks) : "";
    const nextKey = next ? markKey(next.marks) : "";
    characters[index].marks = previous && next && previousKey === nextKey ? [...previous.marks] : [];
  }

  const spansOut: RichText = [];
  for (const character of characters) {
    const previous = spansOut[spansOut.length - 1];
    if (previous && markKey(previous.marks) === markKey(character.marks)) previous.text += character.value;
    else spansOut.push({ text: character.value, marks: character.marks });
  }
  return spansOut;
}

export function normalizeRichText(
  input: RichTextInput,
  options: NormalizeRichTextOptions = {},
): RichText {
  const raw: RichTextSpan[] = [];

  if (typeof input === "string") {
    raw.push({ text: input, marks: [] });
  } else if (Array.isArray(input)) {
    for (const item of input) {
      if (typeof item === "string") raw.push({ text: item, marks: [] });
      else if (item && typeof item === "object" && "text" in item) {
        const candidate = item as { text?: unknown; marks?: readonly unknown[] };
        raw.push({ text: typeof candidate.text === "string" ? candidate.text : String(candidate.text ?? ""), marks: normalizeMarks(candidate.marks) });
      }
    }
  } else if (input && typeof input === "object" && "text" in input) {
    const candidate = input as { text?: unknown; marks?: readonly unknown[] };
    raw.push({ text: typeof candidate.text === "string" ? candidate.text : String(candidate.text ?? ""), marks: normalizeMarks(candidate.marks) });
  }

  const merged = mergeSpans(raw);
  return options.collapseWhitespace === false ? merged : collapseWithMarks(merged);
}

export function richTextToPlain(input: RichTextInput, options: NormalizeRichTextOptions = {}) {
  return normalizeRichText(input, options).map((span) => span.text).join("");
}

export function richTextFromPlain(value: string): RichText {
  return value ? [{ text: value, marks: [] }] : [];
}

export function richTextLength(input: RichTextInput) {
  return richTextToPlain(input).length;
}

export function sliceRichText(input: RichTextInput, start: number, end: number): RichText {
  const spans = normalizeRichText(input, { collapseWhitespace: false });
  const total = spans.reduce((sum, span) => sum + span.text.length, 0);
  const from = Math.max(0, Math.min(total, start));
  const to = Math.max(from, Math.min(total, end));
  const result: RichTextSpan[] = [];
  let cursor = 0;
  for (const span of spans) {
    const next = cursor + span.text.length;
    if (next <= from) {
      cursor = next;
      continue;
    }
    if (cursor >= to) break;
    const localStart = Math.max(0, from - cursor);
    const localEnd = Math.min(span.text.length, to - cursor);
    if (localEnd > localStart) result.push({ text: span.text.slice(localStart, localEnd), marks: [...span.marks] });
    cursor = next;
  }
  return mergeSpans(result);
}

function transformByOffsets(
  spans: readonly RichTextSpan[],
  from: number,
  to: number,
  transform: (marks: readonly RichTextMark[], selected: boolean) => RichTextMark[],
): RichText {
  const result: RichTextSpan[] = [];
  let cursor = 0;
  for (const span of spans) {
    const start = cursor;
    const end = cursor + span.text.length;
    cursor = end;
    if (end <= from || start >= to) {
      result.push({ text: span.text, marks: [...span.marks] });
      continue;
    }
    const beforeEnd = Math.max(0, Math.min(span.text.length, from - start));
    const afterStart = Math.max(0, Math.min(span.text.length, to - start));
    if (beforeEnd > 0) result.push({ text: span.text.slice(0, beforeEnd), marks: [...span.marks] });
    if (afterStart > beforeEnd) {
      result.push({ text: span.text.slice(beforeEnd, afterStart), marks: normalizeMarks(transform(span.marks, true)) });
    }
    if (afterStart < span.text.length) result.push({ text: span.text.slice(afterStart), marks: [...span.marks] });
  }
  return mergeSpans(result);
}

export function toggleRichTextMark(
  input: RichTextInput,
  start: number,
  end: number,
  mark: RichTextMark,
): RichText {
  const spans = normalizeRichText(input, { collapseWhitespace: false });
  const total = spans.reduce((sum, span) => sum + span.text.length, 0);
  const from = Math.max(0, Math.min(total, start));
  const to = Math.max(from, Math.min(total, end));
  if (to === from) return spans;

  let hasEveryCharacterMarked = true;
  let cursor = 0;
  for (const span of spans) {
    const spanStart = cursor;
    const spanEnd = cursor + span.text.length;
    cursor = spanEnd;
    const overlap = Math.min(to, spanEnd) - Math.max(from, spanStart);
    if (overlap > 0 && !span.marks.includes(mark)) {
      hasEveryCharacterMarked = false;
      break;
    }
  }

  return transformByOffsets(spans, from, to, (marks, selected) => {
    if (!selected) return [...marks];
    if (hasEveryCharacterMarked) return marks.filter((item) => item !== mark);
    return [...marks, mark];
  });
}

export function clearRichTextMarks(input: RichTextInput, start: number, end: number): RichText {
  const spans = normalizeRichText(input, { collapseWhitespace: false });
  const total = spans.reduce((sum, span) => sum + span.text.length, 0);
  const from = Math.max(0, Math.min(total, start));
  const to = Math.max(from, Math.min(total, end));
  if (to === from) return spans;
  return transformByOffsets(spans, from, to, () => []);
}

export function replaceRichTextRange(
  input: RichTextInput,
  start: number,
  end: number,
  replacement: string,
): RichText {
  const spans = normalizeRichText(input, { collapseWhitespace: false });
  const total = spans.reduce((sum, span) => sum + span.text.length, 0);
  const from = Math.max(0, Math.min(total, start));
  const to = Math.max(from, Math.min(total, end));
  let inheritedMarks: RichTextMark[] = [];
  let cursor = 0;
  for (const span of spans) {
    const spanEnd = cursor + span.text.length;
    if (from >= cursor && from < spanEnd) {
      inheritedMarks = [...span.marks];
      break;
    }
    cursor = spanEnd;
  }
  return mergeSpans([
    ...sliceRichText(spans, 0, from),
    ...(replacement ? [{ text: replacement, marks: inheritedMarks }] : []),
    ...sliceRichText(spans, to, total),
  ]);
}

export function legacyProjectParagraphRichText(value: string): RichText {
  const plain = normalizeRichText(value).map((span) => span.text).join("");
  if (!plain) return [];
  const match = plain.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
  if (!match) return [{ text: plain, marks: ["emphasis"] }];
  return normalizeRichText([
    { text: match[1], marks: ["emphasis"] },
    ...(match[2] ? [{ text: ` ${match[2]}`, marks: [] }] : []),
  ]);
}

export function legacyProjectCaptionRichText(value: string): RichText {
  const plain = normalizeRichText(value).map((span) => span.text).join("");
  if (!plain) return [];
  const words = plain.split(/\s+/);
  if (words.length <= 2) return [{ text: plain, marks: ["emphasis"] }];
  return normalizeRichText([
    { text: words.slice(0, 2).join(" "), marks: ["emphasis"] },
    { text: ` ${words.slice(2).join(" ")}`, marks: [] },
  ]);
}

export function legacyMusicIntroRichText(value: string): RichText {
  const plain = normalizeRichText(value).map((span) => span.text).join("");
  if (!plain) return [];
  const sentence = plain.match(/^(.+?[.!?])(?:\s+|$)([\s\S]*)$/);
  const firstSentence = sentence?.[1] ?? plain;
  const rest = sentence?.[2]?.trim() ?? "";
  if (!rest) return [{ text: firstSentence, marks: ["emphasis"] }];
  const lastWord = rest.match(/^(.*?)([\p{L}\p{N}’'-]+)([.!?]?)$/u);
  if (!lastWord) {
    return normalizeRichText([
      { text: firstSentence, marks: ["emphasis"] },
      { text: ` ${rest}`, marks: [] },
    ]);
  }
  return normalizeRichText([
    { text: firstSentence, marks: ["emphasis"] },
    { text: ` ${lastWord[1]}`, marks: [] },
    { text: lastWord[2], marks: ["emphasis", "underline"] },
    ...(lastWord[3] ? [{ text: lastWord[3], marks: [] }] : []),
  ]);
}
