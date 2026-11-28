import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";
import { isHttpUrl } from "@/server/db/validation";

export type SocialPlatform = "LinkedIn" | "GitHub" | "X";

export interface ISocialLink extends Document {
  platform: SocialPlatform;
  url: string;
  iconKey?: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const socialLinkSchema = new Schema<ISocialLink>(
  {
    platform: { type: String, enum: ["LinkedIn", "GitHub", "X"], required: true },
    url: { type: String, required: true, trim: true, validate: { validator: isHttpUrl, message: "Social URL must be HTTP(S)" } },
    iconKey: { type: String, trim: true, maxlength: 40 },
    isActive: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

socialLinkSchema.index({ platform: 1 }, { unique: true });
socialLinkSchema.index({ isActive: 1, order: 1 });

export const SocialLink = getModel<ISocialLink>("SocialLink", socialLinkSchema);
