import { Schema, type Document } from "mongoose";
import { formatMusicLanguageLabel } from "@/config/music";
import { getModel } from "@/server/db/model";

export interface IMusicLanguage extends Document {
  key: string;
  label: string;
  isVisible: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const musicLanguageSchema = new Schema<IMusicLanguage>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 50,
      match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Language key must use lowercase letters, numbers and hyphens"],
    },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    isVisible: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

musicLanguageSchema.pre("validate", function () {
  if (!this.label?.trim()) this.label = formatMusicLanguageLabel(this.key);
});

musicLanguageSchema.index({ isVisible: 1, order: 1 });

export const MusicLanguage = getModel<IMusicLanguage>("MusicLanguage", musicLanguageSchema);
