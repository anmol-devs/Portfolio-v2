import { Schema, type Document } from "mongoose";
import { getModel } from "@/server/db/model";
import { isEmailAddress } from "@/server/db/validation";

export type NotificationStatus = "pending" | "sent" | "failed";

export interface IContactMessage extends Document {
  name: string;
  email: string;
  subject?: string;
  message: string;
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
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      validate: { validator: isEmailAddress, message: "Visitor email must be valid" },
    },
    subject: { type: String, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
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

export const ContactMessage = getModel<IContactMessage>("ContactMessage", contactMessageSchema);
