import "server-only";
import { LEGACY_MUSIC_LANGUAGE_ORDER, formatMusicLanguageLabel } from "@/config/music";
import { connectDB } from "@/server/db/connection";
import { MusicLanguage, MusicTrack } from "@/server/db/models";

export type MusicLanguageView = {
  id: string;
  key: string;
  label: string;
  isVisible: boolean;
  order: number;
  selectedAt?: Date;
  trackCount: number;
  updatedAt: string;
  virtual?: boolean;
};

function legacyPriority(key: string) {
  const index = (LEGACY_MUSIC_LANGUAGE_ORDER as readonly string[]).indexOf(key);
  return index >= 0 ? index : LEGACY_MUSIC_LANGUAGE_ORDER.length;
}

function sortDerived(keys: readonly string[]) {
  return [...new Set(keys)].sort((left, right) => legacyPriority(left) - legacyPriority(right) || left.localeCompare(right));
}

async function languageTrackCounts() {
  await connectDB();
  const rows = await MusicTrack.aggregate<{ _id: string; count: number }>([
    { $group: { _id: "$language", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [row._id, row.count]));
}

export async function getMusicLanguages(): Promise<MusicLanguageView[]> {
  await connectDB();
  const [docs, distinctLanguages, counts] = await Promise.all([
    MusicLanguage.find().sort({ order: 1, createdAt: 1 }).lean(),
    MusicTrack.distinct("language"),
    languageTrackCounts(),
  ]);
  const known = new Set(docs.map((doc) => doc.key));
  const result: MusicLanguageView[] = docs.map((doc) => ({
    id: doc._id.toString(),
    key: doc.key,
    label: doc.label,
    isVisible: doc.isVisible,
    order: doc.order,
    trackCount: counts.get(doc.key) ?? 0,
    updatedAt: new Date(doc.updatedAt).toISOString(),
  }));
  let nextOrder = result.reduce((maximum, item) => Math.max(maximum, item.order), -1) + 1;
  const missingSource = docs.length === 0 ? (distinctLanguages.length > 0 ? distinctLanguages : [...LEGACY_MUSIC_LANGUAGE_ORDER]) : distinctLanguages;
  for (const key of sortDerived(missingSource.filter((value): value is string => typeof value === "string")).filter((key) => !known.has(key))) {
    result.push({
      id: `virtual:${key}`,
      key,
      label: formatMusicLanguageLabel(key),
      isVisible: true,
      order: nextOrder,
      trackCount: counts.get(key) ?? 0,
      updatedAt: new Date(0).toISOString(),
      virtual: true,
    });
    nextOrder += 1;
  }
  return result.sort((left, right) => left.order - right.order || left.key.localeCompare(right.key));
}

export async function ensureMusicLanguageRecords(): Promise<MusicLanguageView[]> {
  await connectDB();
  let docs = await MusicLanguage.find().sort({ order: 1, createdAt: 1 }).lean();
  const distinctLanguages = (await MusicTrack.distinct("language")).filter((value): value is string => typeof value === "string");
  const known = new Set(docs.map((doc) => doc.key));
  const keysToCreate = docs.length === 0
    ? sortDerived(distinctLanguages.length > 0 ? distinctLanguages : [...LEGACY_MUSIC_LANGUAGE_ORDER])
    : sortDerived(distinctLanguages.filter((key) => !known.has(key)));
  if (keysToCreate.length > 0) {
    let nextOrder = docs.reduce((maximum, doc) => Math.max(maximum, doc.order), -1) + 1;
    for (const key of keysToCreate) {
      try {
        await MusicLanguage.create({
          key,
          label: formatMusicLanguageLabel(key),
          isVisible: true,
          order: nextOrder,
        });
      } catch (error) {
        if (!(typeof error === "object" && error !== null && "code" in error && error.code === 11000)) throw error;
      }
      nextOrder += 1;
    }
    docs = await MusicLanguage.find().sort({ order: 1, createdAt: 1 }).lean();
  }
  const counts = await languageTrackCounts();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    key: doc.key,
    label: doc.label,
    isVisible: doc.isVisible,
    order: doc.order,
    trackCount: counts.get(doc.key) ?? 0,
    updatedAt: new Date(doc.updatedAt).toISOString(),
  }));
}

export async function ensureMusicLanguageKey(key: string) {
  await connectDB();
  const existing = await MusicLanguage.findOne({ key }).lean();
  if (existing) return existing;
  const last = await MusicLanguage.findOne().sort({ order: -1 }).select({ order: 1 }).lean();
  try {
    return await MusicLanguage.create({
      key,
      label: formatMusicLanguageLabel(key),
      isVisible: true,
      order: (last?.order ?? -1) + 1,
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === 11000) {
      return MusicLanguage.findOne({ key });
    }
    throw error;
  }
}
