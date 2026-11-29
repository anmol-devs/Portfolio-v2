import "server-only";
import { isValidObjectId } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { ContactMessage } from "@/server/db/models";
import type { ContactMessageAdminData } from "@/server/contact/types";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

type MessageRecord = {
  _id: { toString(): string };
  name: string;
  email: string;
  subject?: string;
  message: string;
  isRead: boolean;
  repliedAt?: Date | string;
  notificationStatus: "pending" | "sent" | "failed";
  notificationError?: string;
  createdAt: Date | string;
};

function mapMessage(message: MessageRecord): ContactMessageAdminData {
  return {
    id: message._id.toString(),
    name: message.name,
    email: message.email,
    subject: message.subject ?? "",
    message: message.message,
    isRead: message.isRead,
    repliedAt: message.repliedAt ? new Date(message.repliedAt).toISOString() : undefined,
    notificationStatus: message.notificationStatus,
    notificationError: message.notificationError,
    createdAt: new Date(message.createdAt).toISOString(),
  };
}

export async function getMessagesForAdmin({ query = "", filter = "all" }: { query?: string; filter?: "all" | "unread" | "replied" }) {
  await connectDB();
  const clauses: Array<Record<string, unknown>> = [];
  if (filter === "unread") clauses.push({ isRead: false });
  if (filter === "replied") clauses.push({ repliedAt: { $exists: true } });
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

export async function getMessageCounts() {
  await connectDB();
  const [total, unread, replied] = await Promise.all([
    ContactMessage.countDocuments(),
    ContactMessage.countDocuments({ isRead: false }),
    ContactMessage.countDocuments({ repliedAt: { $exists: true } }),
  ]);
  return { total, unread, replied };
}
