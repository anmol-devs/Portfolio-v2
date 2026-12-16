import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";
import { isEmailAddress } from "@/server/db/validation";

export type NotificationStatus = "pending" | "sent" | "failed";
export type ContactInquiryType = "direct_contact" | "book_call";

export interface IContactMessage extends Document {
  type: ContactInquiryType;
  name: string;
  email: string;
  subject?: string;
  message: string;
  booking?: {
    date: string;
    time: string;
    timezone: "Asia/Kolkata";
  };
  isRead: boolean;
  repliedAt?: Date;
  notificationStatus: NotificationStatus;
  notificationError?: string;
  requestId?: string;
  submissionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contactMessageSchema = new Schema<IContactMessage>(
  {
    type: { type: String, enum: ["direct_contact", "book_call"], default: "direct_contact", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      validate: { validator: isEmailAddress, message: "Visitor email must be valid" },
    },
    subject: { type: String, trim: true, maxlength: 160 },
    message: { type: String, trim: true, maxlength: 5000, default: "" },
    booking: {
      date: { type: String, trim: true, match: [/^\d{4}-\d{2}-\d{2}$/, "Booking date must be YYYY-MM-DD"] },
      time: { type: String, trim: true, maxlength: 20 },
      timezone: { type: String, enum: ["Asia/Kolkata"], default: "Asia/Kolkata" },
    },
    isRead: { type: Boolean, default: false, index: true },
    repliedAt: { type: Date },
    notificationStatus: { type: String, enum: ["pending", "sent", "failed"], default: "pending", index: true },
    notificationError: { type: String, trim: true, maxlength: 500 },
    requestId: { type: String, trim: true, maxlength: 100 },
    submissionId: { type: String, trim: true, maxlength: 100 },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ isRead: 1, createdAt: -1 });
contactMessageSchema.index({ notificationStatus: 1, createdAt: -1 });
contactMessageSchema.index({ submissionId: 1 }, { unique: true, sparse: true });
contactMessageSchema.index({ type: 1, createdAt: -1 });
contactMessageSchema.index({ type: 1, isRead: 1, createdAt: -1 });

contactMessageSchema.pre("validate", function () {
  if (this.type === "book_call") {
    if (!this.booking?.date) this.invalidate("booking.date", "Booking date is required");
    if (!this.booking?.time) this.invalidate("booking.time", "Booking time is required");
  } else if (!this.message.trim()) {
    this.invalidate("message", "Message is required");
  }
});

export const ContactMessage = getModel<IContactMessage>("ContactMessage", contactMessageSchema);
