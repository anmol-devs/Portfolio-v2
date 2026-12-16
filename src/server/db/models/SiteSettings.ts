import { Schema, type Document, type Types } from "mongoose";
import { DEFAULT_ABOUT_TITLE, getDefaultHomepageCopy } from "@/config/homepage-copy";
import { DEFAULT_HERO_ROTATING_ROLES, DEFAULT_HIRE_LABEL } from "@/config/hero";
import { DEFAULT_MUSIC_INTRO } from "@/config/music";
import { legacyMusicIntroRichText, type RichText } from "@/lib/rich-text";
import { getModel } from "@/server/db/model";
import { isEmailAddress, isHttpUrl } from "@/server/db/validation";
import { richTextParagraphSchema, richTextSpanSchema, storeRichTextParagraphs, type StoredRichTextParagraph } from "@/server/db/models/richText";

export interface ISiteSettings extends Document {
  key: "site";
  ownerName: string;
  professionalTitle: string;
  location: string;
  availability: {
    label: string;
    isAvailable: boolean;
  };
  hero: {
    tagline: string;
    focus: string;
    rotatingRoles: string[];
    hireLabel: string;
    artworkMediaId?: Types.ObjectId;
    portraitMediaId?: Types.ObjectId;
  };
  contact: {
    email: string;
    phone?: string;
    availabilityNote: string;
    responseTimeNote: string;
  };
  seo: {
    title: string;
    description: string;
    canonicalBaseUrl: string;
  };
  sectionCopy: {
    aboutTitle: string;
    techStackTitle: string;
    projectsTitle: string;
    experienceTitle: string;
    githubTitle: string;
    musicTitle: string;
    musicIntro: string;
    musicIntroRich: RichText;
    contactTitle: string;
    contactCta: string;
    footerNote: string;
  };
  homepageCopy: {
    aboutParagraphs: StoredRichTextParagraph[];
    projectParagraphs: StoredRichTextParagraph[];
  };
  resume: {
    mediaId?: Types.ObjectId;
    fileName?: string;
    lastUpdatedAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const availabilitySchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 80 },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false },
);

const heroSchema = new Schema(
  {
    tagline: { type: String, required: true, trim: true, maxlength: 320 },
    focus: { type: String, required: true, trim: true, maxlength: 180 },
    rotatingRoles: {
      type: [{ type: String, trim: true, maxlength: 40 }],
      default: () => [...DEFAULT_HERO_ROTATING_ROLES],
    },
    hireLabel: { type: String, trim: true, maxlength: 24, default: DEFAULT_HIRE_LABEL },
    artworkMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    portraitMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
  },
  { _id: false },
);

const contactSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      validate: { validator: isEmailAddress, message: "Contact email must be valid" },
    },
    phone: { type: String, trim: true, maxlength: 40 },
    availabilityNote: { type: String, required: true, trim: true, maxlength: 240 },
    responseTimeNote: { type: String, required: true, trim: true, maxlength: 160 },
  },
  { _id: false },
);

const seoSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 70 },
    description: { type: String, required: true, trim: true, maxlength: 170 },
    canonicalBaseUrl: {
      type: String,
      required: true,
      trim: true,
      validate: { validator: isHttpUrl, message: "Canonical base URL must be HTTP(S)" },
    },
  },
  { _id: false },
);

const sectionCopySchema = new Schema(
  {
    aboutTitle: { type: String, default: DEFAULT_ABOUT_TITLE, trim: true, maxlength: 60 },
    techStackTitle: { type: String, default: "Tech Stack", trim: true, maxlength: 60 },
    projectsTitle: { type: String, default: "Projects", trim: true, maxlength: 60 },
    experienceTitle: { type: String, default: "Experience", trim: true, maxlength: 60 },
    githubTitle: { type: String, default: "GitHub Activity", trim: true, maxlength: 60 },
    musicTitle: { type: String, default: "Good work needs rhythm.", trim: true, maxlength: 80 },
    musicIntro: { type: String, default: "Music keeps me in flow. Time reminds me of the goal.", trim: true, maxlength: 180 },
    musicIntroRich: { type: [richTextSpanSchema], default: () => legacyMusicIntroRichText(DEFAULT_MUSIC_INTRO) },
    contactTitle: { type: String, default: "Contact", trim: true, maxlength: 60 },
    contactCta: { type: String, default: "Let's talk", trim: true, maxlength: 80 },
    footerNote: { type: String, default: "Designed & built with intent", trim: true, maxlength: 120 },
  },
  { _id: false },
);

const homepageCopySchema = new Schema(
  {
    aboutParagraphs: {
      type: [richTextParagraphSchema],
      default: () => storeRichTextParagraphs(getDefaultHomepageCopy().aboutParagraphs),
    },
    projectParagraphs: {
      type: [richTextParagraphSchema],
      default: () => storeRichTextParagraphs(getDefaultHomepageCopy().projectParagraphs),
    },
  },
  { _id: false },
);

const resumeSchema = new Schema(
  {
    mediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    fileName: { type: String, trim: true, maxlength: 160 },
    lastUpdatedAt: { type: Date },
  },
  { _id: false },
);

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, default: "site", enum: ["site"], required: true },
    ownerName: { type: String, required: true, trim: true, maxlength: 120 },
    professionalTitle: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    availability: { type: availabilitySchema, required: true },
    hero: { type: heroSchema, required: true },
    contact: { type: contactSchema, required: true },
    seo: { type: seoSchema, required: true },
    sectionCopy: { type: sectionCopySchema, required: true, default: () => ({}) },
    homepageCopy: { type: homepageCopySchema, required: true, default: () => ({}) },
    resume: { type: resumeSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

siteSettingsSchema.index({ key: 1 }, { unique: true });

export const SiteSettings = getModel<ISiteSettings>("SiteSettings", siteSettingsSchema);
