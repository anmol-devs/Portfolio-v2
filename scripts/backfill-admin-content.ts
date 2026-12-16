import dotenv from "dotenv";
import mongoose from "mongoose";
import { DEFAULT_ABOUT_TITLE, getDefaultHomepageCopy } from "../src/config/homepage-copy.js";
import { DEFAULT_MUSIC_INTRO, LEGACY_MUSIC_LANGUAGE_ORDER, formatMusicLanguageLabel } from "../src/config/music.js";
import {
  legacyMusicIntroRichText,
  legacyProjectCaptionRichText,
  legacyProjectParagraphRichText,
  normalizeRichText,
  richTextToPlain,
} from "../src/lib/rich-text.js";
import {
  AboutPage,
  ContactMessage,
  MusicLanguage,
  MusicTrack,
  Project,
  SiteSettings,
  SocialLink,
} from "../src/server/db/models/index.js";
import { storeRichTextParagraphs, storeRichTextSpans } from "../src/server/db/models/richText.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function priority(key: string) {
  const index = (LEGACY_MUSIC_LANGUAGE_ORDER as readonly string[]).indexOf(key);
  return index >= 0 ? index : LEGACY_MUSIC_LANGUAGE_ORDER.length;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const allowProduction = process.argv.includes("--allow-production");
  const uri = requireEnv("MONGODB_URI");
  const dbName = requireEnv("MONGODB_DB_NAME");
  if (apply && dbName === "portfolio_prod" && !allowProduction) {
    throw new Error("Refusing to modify portfolio_prod without --allow-production");
  }

  await mongoose.connect(uri, { dbName, autoIndex: true, serverSelectionTimeoutMS: 15_000 });
  const report: Record<string, unknown> = { mode: apply ? "applied" : "dry-run", database: dbName };

  const settings = await SiteSettings.findOne({ key: "site" }).lean();
  if (settings) {
    const defaults = getDefaultHomepageCopy();
    const update: Record<string, unknown> = {};
    if (!settings.sectionCopy?.aboutTitle) update["sectionCopy.aboutTitle"] = DEFAULT_ABOUT_TITLE;
    if (!settings.sectionCopy?.musicIntroRich?.length) {
      update["sectionCopy.musicIntroRich"] = storeRichTextSpans(
        legacyMusicIntroRichText(settings.sectionCopy?.musicIntro || DEFAULT_MUSIC_INTRO),
      );
    }
    if (!settings.homepageCopy?.aboutParagraphs?.length) update["homepageCopy.aboutParagraphs"] = storeRichTextParagraphs(defaults.aboutParagraphs);
    if (!settings.homepageCopy?.projectParagraphs?.length) update["homepageCopy.projectParagraphs"] = storeRichTextParagraphs(defaults.projectParagraphs);
    if (Object.keys(update).length > 0 && apply) await SiteSettings.updateOne({ _id: settings._id }, { $set: update }, { runValidators: true });
    report.siteSettings = Object.keys(update);
  }

  const aboutPages = await AboutPage.find().lean();
  let aboutUpdates = 0;
  for (const about of aboutPages) {
    if (about.paragraphsRich?.length) continue;
    aboutUpdates += 1;
    if (apply) {
      await AboutPage.updateOne(
        { _id: about._id },
        { $set: { paragraphsRich: storeRichTextParagraphs(about.paragraphs.map((paragraph) => normalizeRichText(paragraph))) } },
        { runValidators: true },
      );
    }
  }
  report.aboutPages = aboutUpdates;

  const projects = await Project.find().lean();
  let projectUpdates = 0;
  for (const project of projects) {
    const caseStudy = project.caseStudy ?? { paragraphs: [] };
    const update: Record<string, unknown> = {};
    const legacyParagraphs = caseStudy.paragraphs ?? [];
    const legacyCaptions = caseStudy.imageCaptions ?? [];
    if (!caseStudy.taglineRich?.length) update["caseStudy.taglineRich"] = storeRichTextSpans(normalizeRichText(caseStudy.tagline ?? ""));
    if (!caseStudy.paragraphsRich?.length && legacyParagraphs.length > 0) {
      update["caseStudy.paragraphsRich"] = storeRichTextParagraphs(legacyParagraphs.map((paragraph) => legacyProjectParagraphRichText(paragraph)));
    }
    if (!caseStudy.imageCaptionsRich?.length && legacyCaptions.length > 0) {
      update["caseStudy.imageCaptionsRich"] = storeRichTextParagraphs(legacyCaptions.map((caption) => legacyProjectCaptionRichText(caption)));
    }
    if (Object.keys(update).length > 0) {
      projectUpdates += 1;
      if (apply) await Project.updateOne({ _id: project._id }, { $set: update }, { runValidators: true });
    }
  }
  report.projects = projectUpdates;

  let legacySocialIndexDropped = false;
  try {
    const indexes = await SocialLink.collection.indexes();
    const legacyPlatformIndex = indexes.find(
      (index) =>
        index.unique === true &&
        !index.partialFilterExpression &&
        JSON.stringify(index.key) === JSON.stringify({ platform: 1 }),
    );
    if (legacyPlatformIndex?.name) {
      legacySocialIndexDropped = true;
      if (apply) await SocialLink.collection.dropIndex(legacyPlatformIndex.name);
    }
  } catch {
    // Index inspection is best-effort on a new database.
  }
  if (apply) await SocialLink.createIndexes();
  report.socialIndexes = { legacyUniquePlatformIndexDropped: legacySocialIndexDropped };

  const missingTypeCount = await ContactMessage.countDocuments({ type: { $exists: false } });
  if (apply && missingTypeCount > 0) {
    await ContactMessage.updateMany({ type: { $exists: false } }, { $set: { type: "direct_contact" } });
  }
  report.inquiriesWithMissingType = missingTypeCount;

  let languageDocs = await MusicLanguage.find().sort({ order: 1, createdAt: 1 }).lean();
  const distinctLanguages = (await MusicTrack.distinct("language")).filter((value): value is string => typeof value === "string");
  const knownLanguages = new Set(languageDocs.map((language) => language.key));
  const keysToCreate = languageDocs.length === 0
    ? [...new Set([...LEGACY_MUSIC_LANGUAGE_ORDER, ...distinctLanguages])].sort((left, right) => priority(left) - priority(right) || left.localeCompare(right))
    : [...new Set(distinctLanguages.filter((key) => !knownLanguages.has(key)))].sort();
  if (apply && keysToCreate.length > 0) {
    let nextOrder = languageDocs.reduce((maximum, language) => Math.max(maximum, language.order), -1) + 1;
    for (const key of keysToCreate) {
      await MusicLanguage.updateOne(
        { key },
        { $setOnInsert: { key, label: formatMusicLanguageLabel(key), isVisible: true, order: nextOrder } },
        { upsert: true, runValidators: true },
      );
      nextOrder += 1;
    }
    languageDocs = await MusicLanguage.find().sort({ order: 1, createdAt: 1 }).lean();
  }
  report.musicLanguagesCreated = keysToCreate;

  const existingDefault = await MusicTrack.findOne({ isDefault: true }).select({ _id: 1 }).lean();
  let defaultTitle: string | null = null;
  if (!existingDefault) {
    const languageOrder = new Map(languageDocs.map((language) => [language.key, language.order]));
    const candidates = await MusicTrack.find({ isPublished: true }).select({ title: 1, language: 1, order: 1 }).lean();
    candidates.sort((left, right) => (languageOrder.get(left.language) ?? 999) - (languageOrder.get(right.language) ?? 999) || left.order - right.order);
    const fallback = candidates[0];
    if (fallback) {
      defaultTitle = fallback.title;
      if (apply) await MusicTrack.updateOne({ _id: fallback._id }, { $set: { isDefault: true } });
    }
  }
  report.defaultTrackSeeded = defaultTitle;

  report.unusedLegacyMusicIntro = settings?.sectionCopy?.musicIntro ? richTextToPlain(settings.sectionCopy.musicIntro) : "";
  console.log(JSON.stringify(report, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
