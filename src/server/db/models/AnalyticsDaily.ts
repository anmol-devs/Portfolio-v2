import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";

export interface IAnalyticsDaily extends Document {
  date: string;
  path: string;
  views: number;
  devices: { desktop: number; mobile: number; tablet: number };
  sources: { direct: number; search: number; social: number; referral: number };
  timeSlots: number[];
  createdAt: Date;
  updatedAt: Date;
}

const analyticsDailySchema = new Schema<IAnalyticsDaily>(
  {
    date: { type: String, required: true, match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"] },
    path: { type: String, required: true, trim: true, maxlength: 160 },
    views: { type: Number, default: 0, min: 0 },
    devices: {
      desktop: { type: Number, default: 0, min: 0 },
      mobile: { type: Number, default: 0, min: 0 },
      tablet: { type: Number, default: 0, min: 0 },
    },
    sources: {
      direct: { type: Number, default: 0, min: 0 },
      search: { type: Number, default: 0, min: 0 },
      social: { type: Number, default: 0, min: 0 },
      referral: { type: Number, default: 0, min: 0 },
    },
    timeSlots: { type: [Number], default: () => [0, 0, 0, 0] },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

analyticsDailySchema.index({ date: 1, path: 1 }, { unique: true });
analyticsDailySchema.index({ date: 1 });

analyticsDailySchema.pre("validate", function () {
  while (this.timeSlots.length < 4) this.timeSlots.push(0);
  if (this.timeSlots.length > 4) this.timeSlots = this.timeSlots.slice(0, 4);
});

export const AnalyticsDaily = getModel<IAnalyticsDaily>("AnalyticsDaily", analyticsDailySchema);
