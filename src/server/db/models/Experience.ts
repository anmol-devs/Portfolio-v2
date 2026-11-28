import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";

export interface IExperience extends Document {
  company: string;
  role: string;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  location: string;
  description: string;
  contributions: string[];
  technologies: string[];
  isVisible: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const experienceSchema = new Schema<IExperience>(
  {
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 120 },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    isCurrent: { type: Boolean, default: false },
    location: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 240 },
    contributions: {
      type: [String],
      required: true,
      validate: {
        validator: (items: string[]) => items.length > 0 && items.every((item) => item.trim().length > 0),
        message: "Experience requires at least one contribution",
      },
    },
    technologies: { type: [String], default: [] },
    isVisible: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

experienceSchema.index({ isVisible: 1, order: 1 });
experienceSchema.index({ startDate: -1 });

experienceSchema.pre("validate", function () {
  if (this.isCurrent) {
    this.endDate = undefined;
  }
  if (!this.isCurrent && this.endDate && this.endDate < this.startDate) {
    this.invalidate("endDate", "Experience end date cannot be before its start date");
  }
});

export const Experience = getModel<IExperience>("Experience", experienceSchema);
