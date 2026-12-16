import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";
import { richTextParagraphSchema, type StoredRichTextParagraph } from "@/server/db/models/richText";

export interface IAboutPage extends Document {
  key: "about";
  headline: string;
  introduction: string;
  paragraphs: string[];
  paragraphsRich: StoredRichTextParagraph[];
  education: {
    degree: string;
    institution: string;
    detail: string;
    period: string;
  };
  currentFocus: string;
  principles: Array<{
    title: string;
    description: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const educationSchema = new Schema(
  {
    degree: { type: String, required: true, trim: true, maxlength: 160 },
    institution: { type: String, required: true, trim: true, maxlength: 160 },
    detail: { type: String, required: true, trim: true, maxlength: 80 },
    period: { type: String, required: true, trim: true, maxlength: 80 },
  },
  { _id: false },
);

const principleSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 240 },
  },
  { _id: false },
);

const aboutPageSchema = new Schema<IAboutPage>(
  {
    key: { type: String, default: "about", enum: ["about"], required: true },
    headline: { type: String, required: true, trim: true, maxlength: 120 },
    introduction: { type: String, required: true, trim: true, maxlength: 500 },
    paragraphs: {
      type: [String],
      required: true,
      validate: {
        validator: (paragraphs: string[]) => paragraphs.length > 0 && paragraphs.every((paragraph) => paragraph.trim().length > 0),
        message: "About page requires at least one non-empty paragraph",
      },
    },
    paragraphsRich: { type: [richTextParagraphSchema], default: () => [] },
    education: { type: educationSchema, required: true },
    currentFocus: { type: String, required: true, trim: true, maxlength: 300 },
    principles: {
      type: [principleSchema],
      required: true,
      validate: {
        validator: (principles: unknown[]) => principles.length > 0,
        message: "About page requires at least one principle",
      },
    },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

aboutPageSchema.index({ key: 1 }, { unique: true });

export const AboutPage = getModel<IAboutPage>("AboutPage", aboutPageSchema);
