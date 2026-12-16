import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";
import { isHttpUrl } from "@/server/db/validation";

export type SocialPlatform = "LinkedIn" | "GitHub" | "X" | "Other";

export interface ISocialLink extends Document {
  platform: SocialPlatform;
  label?: string;
  url: string;
  iconKey?: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const socialLinkSchema = new Schema<ISocialLink>(
  {
    platform: { type: String, enum: ["LinkedIn", "GitHub", "X", "Other"], required: true },
    label: { type: String, trim: true, maxlength: 60 },
    url: { type: String, required: true, trim: true, validate: { validator: isHttpUrl, message: "Social URL must be HTTP(S)" } },
    iconKey: { type: String, trim: true, maxlength: 40 },
    isActive: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

socialLinkSchema.pre("validate", function () {
  if (this.platform === "Other" && !this.label?.trim()) {
    this.invalidate("label", "Custom links require a label");
  }
});

socialLinkSchema.index(
  { platform: 1 },
  { unique: true, partialFilterExpression: { platform: { $in: ["LinkedIn", "GitHub", "X"] } } },
);
socialLinkSchema.index(
  { platform: 1, label: 1 },
  { unique: true, partialFilterExpression: { platform: "Other" } },
);
socialLinkSchema.index({ isActive: 1, order: 1 });

export const SocialLink = getModel<ISocialLink>("SocialLink", socialLinkSchema);
