import { Schema, type Document, type Types } from "mongoose";
import { richTextToPlain, type RichTextSpan } from "@/lib/rich-text";
import { getModel } from "@/server/db/model";
import { richTextSpanSchema } from "@/server/db/models/richText";

export interface ITestimonial extends Document {
  authorName: string;
  authorRole?: string;
  authorCompany?: string;
  quote: string;
  quoteRich: RichTextSpan[];
  avatarMediaId?: Types.ObjectId;
  isVisible: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const testimonialSchema = new Schema<ITestimonial>(
  {
    authorName: { type: String, required: true, trim: true, maxlength: 100 },
    authorRole: { type: String, trim: true, maxlength: 120 },
    authorCompany: { type: String, trim: true, maxlength: 120 },
    quote: { type: String, required: true, trim: true, maxlength: 600 },
    quoteRich: {
      type: [richTextSpanSchema],
      required: true,
      validate: {
        validator: (spans: RichTextSpan[]) => {
          const length = richTextToPlain(spans).length;
          return spans.length <= 240 && length >= 10 && length <= 600;
        },
        message: "Testimonial quote must be 10 to 600 characters across at most 240 spans",
      },
    },
    avatarMediaId: { type: Schema.Types.ObjectId, ref: "MediaAsset" },
    isVisible: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

testimonialSchema.index({ isVisible: 1, order: 1 });
testimonialSchema.index({ avatarMediaId: 1 });

export const Testimonial = getModel<ITestimonial>("Testimonial", testimonialSchema);
