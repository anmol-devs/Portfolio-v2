import { Schema, type Document } from "mongoose";
import { TECHNOLOGY_ICON_KEYS, type TechnologyIconKey } from "@/config/technology-icons";
import { getModel } from "@/server/db/model";

export interface ITechStackItem extends Document {
  label: string;
  iconKey: TechnologyIconKey;
  isVisible: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const techStackItemSchema = new Schema<ITechStackItem>(
  {
    label: { type: String, required: true, trim: true, maxlength: 60 },
    iconKey: { type: String, enum: TECHNOLOGY_ICON_KEYS, default: "generic", required: true },
    isVisible: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

techStackItemSchema.index({ label: 1 }, { unique: true });
techStackItemSchema.index({ isVisible: 1, order: 1 });

export const TechStackItem = getModel<ITechStackItem>("TechStackItem", techStackItemSchema);
