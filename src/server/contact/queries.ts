import "server-only";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { ContactMessage } from "@/server/db/models";
import type { ContactMessageAdminData } from "@/server/contact/types";

export type MessageFilter = "all" | "unread" | "replied";
export type MessageTypeFilter = "all" | "book_call" | "direct_contact";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type MessageRecord = {
  _id: { toString(): string };
  type?: "direct_contact" | "book_call";
  name: string;
  email: string;
  subject?: string;
  message: string;
  booking?: {
    date?: string;
    time?: string;
    timezone?: string;
  };
  isRead: boolean;
  repliedAt?: Date | string;
  notificationStatus: "pending" | "sent" | "failed";
  notificationError?: string;
  createdAt: Date | string;
};

function mapMessage(message: MessageRecord): ContactMessageAdminData {
  return {
    id: message._id.toString(),
    type: message.type ?? "direct_contact",
    name: message.name,
    email: message.email,
    subject: message.subject ?? "",
    message: message.message ?? "",
    booking: message.booking?.date && message.booking.time
      ? { date: message.booking.date, time: message.booking.time, timezone: message.booking.timezone ?? "Asia/Kolkata" }
      : undefined,
    isRead: message.isRead,
    repliedAt: message.repliedAt ? new Date(message.repliedAt).toISOString() : undefined,
    notificationStatus: message.notificationStatus,
    notificationError: message.notificationError,
    createdAt: new Date(message.createdAt).toISOString(),
  };
}

export async function getMessagesForAdmin({
  query = "",
  filter = "all",
  type = "all",
}: {
  query?: string;
  filter?: MessageFilter;
  type?: MessageTypeFilter;
}) {
  await connectDB();
  const clauses: Array<Record<string, unknown>> = [];
  if (filter === "unread") clauses.push({ isRead: false });
  if (filter === "replied") clauses.push({ repliedAt: { $exists: true } });
  if (type !== "all") {
    clauses.push(type === "direct_contact" ? { $or: [{ type: "direct_contact" }, { type: { $exists: false } }] } : { type });
  }
  const search = query.trim().slice(0, 80);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    clauses.push({ $or: [{ name: pattern }, { email: pattern }, { subject: pattern }, { message: pattern }] });
  }
  const where = clauses.length === 0 ? {} : clauses.length === 1 ? clauses[0] : { $and: clauses };
  const messages = await ContactMessage.find(where).sort({ createdAt: -1 }).limit(100).lean();
  return messages.map(mapMessage);
}

export async function getMessageForAdmin(id: string): Promise<ContactMessageAdminData | null> {
  if (!isValidObjectId(id)) return null;
  await connectDB();
  const message = await ContactMessage.findById(id).lean();
  return message ? mapMessage(message) : null;
}

export async function getMessagesForInquiries(args: { query?: string; filter?: MessageFilter; type?: MessageTypeFilter }) {
  return getMessagesForAdmin(args);
}

export async function getMessageCounts() {
  await connectDB();
  const [total, unread, replied, bookCall, directContact, bookCallUnread, directContactUnread] = await Promise.all([
    ContactMessage.countDocuments(),
    ContactMessage.countDocuments({ isRead: false }),
    ContactMessage.countDocuments({ repliedAt: { $exists: true } }),
    ContactMessage.countDocuments({ type: "book_call" }),
    ContactMessage.countDocuments({ $or: [{ type: "direct_contact" }, { type: { $exists: false } }] }),
    ContactMessage.countDocuments({ type: "book_call", isRead: false }),
    ContactMessage.countDocuments({ $or: [{ type: "direct_contact" }, { type: { $exists: false } }], isRead: false }),
  ]);
  return { total, unread, replied, bookCall, directContact, bookCallUnread, directContactUnread };
}
