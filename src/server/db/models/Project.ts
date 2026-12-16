import { Schema, type Document, type Types } from "mongoose";
import type { RichText } from "@/lib/rich-text";
import { getModel } from "@/server/db/model";
import { isOptionalHttpUrl } from "@/server/db/validation";
import { richTextParagraphSchema, richTextSpanSchema, type StoredRichTextParagraph } from "@/server/db/models/richText";

export type ProjectStatus = "draft" | "published" | "archived";
export type ProjectLaunchStatus = "live" | "building";

export type ProjectCaseStudy = {
  tagline?: string;
  paragraphs: string[];
  imageCaptions?: string[];
  galleryMediaIds?: Types.ObjectId[];
  taglineRich?: RichText;
  paragraphsRich?: StoredRichTextParagraph[];
  imageCaptionsRich?: StoredRichTextParagraph[];
};

export interface IProject extends Document {
  slug: string;
  title: string;
  summary: string;
  category: string;
  caseStudy?: ProjectCaseStudy;
  features: string[];
  technologies: string[];
  coverMediaId?: Types.ObjectId;
  liveUrl?: string;
  githubUrl?: string;
  status: ProjectStatus;
  launchStatus: ProjectLaunchStatus;
  isFeatured: boolean;
  order: number;
  publishedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Project slug must be URL-safe"],
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    summary: { type: String, required: true, trim: true, maxlength: 600 },
    category: { type: String, required: true, trim: true, maxlength: 80, default: "Project" },
    caseStudy: {
      tagline: { type: String, trim: true, maxlength: 90 },
      taglineRich: { type: [richTextSpanSchema], default: undefined },
      paragraphs: { type: [String], default: [] },
      paragraphsRich: { type: [richTextParagraphSchema], default: undefined },
      imageCaptions: { type: [String], default: [] },
      imageCaptionsRich: { type: [richTextParagraphSchema], default: undefined },
      galleryMediaIds: { type: [Schema.Types.ObjectId], ref: "MediaAsset", default: [] },
    },
    features: { type: [String], default: [] },
    technologies: { type: [String], default: [] },
    coverMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    liveUrl: { type: String, trim: true, validate: { validator: isOptionalHttpUrl, message: "Live URL must be HTTP(S)" } },
    githubUrl: { type: String, trim: true, validate: { validator: isOptionalHttpUrl, message: "GitHub URL must be HTTP(S)" } },
    status: { type: String, enum: ["draft", "published", "archived"], default: "draft", index: true },
    launchStatus: { type: String, enum: ["live", "building"], default: "live", required: true },
    isFeatured: { type: Boolean, default: false, index: true },
    order: { type: Number, default: 0, min: 0 },
    publishedAt: { type: Date },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

projectSchema.index({ slug: 1 }, { unique: true });
projectSchema.index({ status: 1, order: 1 });
projectSchema.index({ isFeatured: 1, status: 1, order: 1 });

projectSchema.pre("validate", function () {
  if (this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

export const Project = getModel<IProject>("Project", projectSchema);
