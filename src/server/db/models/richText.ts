import { Schema } from "mongoose";
import { normalizeRichText, type RichText, type RichTextSpan } from "@/lib/rich-text";

export type StoredRichTextParagraph = { spans: RichTextSpan[] };

export const richTextSpanSchema = new Schema(
  {
    text: { type: String, required: true, trim: false, maxlength: 5000 },
    marks: {
      type: [{ type: String, enum: ["emphasis", "underline"] }],
      default: [],
    },
  },
  { _id: false },
);

export const richTextParagraphSchema = new Schema<StoredRichTextParagraph>(
  {
    spans: { type: [richTextSpanSchema], default: [] },
  },
  { _id: false },
);

export function toRichTextSpans(value: unknown): RichText {
  if (value && typeof value === "object" && "spans" in value) {
    return normalizeRichText((value as { spans?: unknown }).spans as RichText);
  }
  return normalizeRichText(value as RichText);
}

export function toRichTextParagraphs(value: unknown): RichText[] {
  if (!Array.isArray(value)) return [];
  return value.map((paragraph) => {
    if (paragraph && typeof paragraph === "object" && "spans" in paragraph) {
      return normalizeRichText((paragraph as { spans?: unknown }).spans as RichText);
    }
    return normalizeRichText(paragraph as RichText);
  });
}

export function storeRichTextSpans(value: unknown): RichTextSpan[] {
  return normalizeRichText(value as RichText);
}

export function storeRichTextParagraphs(value: readonly RichText[]): StoredRichTextParagraph[] {
  return value.map((paragraph) => ({ spans: normalizeRichText(paragraph) }));
}
