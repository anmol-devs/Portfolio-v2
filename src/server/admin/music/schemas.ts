import { z } from "zod";
import { firstIssueMessage, readFormBoolean, readFormString } from "@/server/admin/content/form-data";

const optionalObjectId = z
  .string()
  .trim()
  .refine((value) => value === "" || /^[a-f0-9]{24}$/i.test(value), "Choose a valid media asset.");

const languageKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter a language key.")
  .max(50)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens for the language key.");

export const musicTrackContentSchema = z.object({
  title: z.string().trim().min(1, "Enter the track title.").max(160),
  artist: z.string().trim().min(1, "Enter the artist.").max(240),
  language: languageKeySchema,
  coverMediaId: optionalObjectId,
  audioMediaId: optionalObjectId,
  order: z.number().int("Enter a whole-number position.").min(1, "Order starts at 1.").max(999),
  isPublished: z.boolean(),
  isDefault: z.boolean(),
  lyricsFileName: z.string().trim().max(180),
  lyricsRaw: z.string().max(600_000),
  removeLyrics: z.boolean(),
});

export function parseMusicTrackForm(formData: FormData) {
  const orderValue = readFormString(formData, "order");
  return musicTrackContentSchema.safeParse({
    title: readFormString(formData, "title"),
    artist: readFormString(formData, "artist"),
    language: readFormString(formData, "language").toLowerCase(),
    coverMediaId: readFormString(formData, "coverMediaId"),
    audioMediaId: readFormString(formData, "audioMediaId"),
    order: orderValue ? Number(orderValue) : Number.NaN,
    isPublished: readFormBoolean(formData, "isPublished"),
    isDefault: readFormBoolean(formData, "isDefault"),
    lyricsFileName: readFormString(formData, "lyricsFileName"),
    lyricsRaw: String(formData.get("lyricsRaw") ?? "").replace(/\r\n/g, "\n"),
    removeLyrics: readFormBoolean(formData, "removeLyrics"),
  });
}

export function musicTrackFormError(result: ReturnType<typeof parseMusicTrackForm>) {
  return firstIssueMessage(result);
}

export const musicLanguageContentSchema = z.object({
  key: languageKeySchema,
  label: z.string().trim().min(1, "Enter the playlist label.").max(80),
  isVisible: z.boolean(),
});

export function parseMusicLanguageForm(formData: FormData) {
  return musicLanguageContentSchema.safeParse({
    key: readFormString(formData, "key").toLowerCase(),
    label: readFormString(formData, "label"),
    isVisible: readFormBoolean(formData, "isVisible"),
  });
}

export function normalizeTrackOrder<T extends { id: string; order: number }>(items: readonly T[]) {
  return [...items]
    .sort((left, right) => left.order - right.order)
    .map((item, index) => ({ id: item.id, order: index }));
}

export function planTrackPosition<T extends { id: string; order: number }>(
  items: readonly T[],
  id: string,
  targetIndex: number,
) {
  const ordered = [...items].sort((left, right) => left.order - right.order);
  const current = ordered.find((item) => item.id === id);
  if (!current) return [];
  const withoutCurrent = ordered.filter((item) => item.id !== id);
  const clampedIndex = Math.max(0, Math.min(targetIndex, withoutCurrent.length));
  withoutCurrent.splice(clampedIndex, 0, current);
  return withoutCurrent.map((item, index) => ({ id: item.id, order: index }));
}
