"use server";

import { revalidatePath } from "next/cache";
import { isValidObjectId } from "mongoose";
import type { ContentActionState } from "@/server/admin/content/types";
import { readFormString } from "@/server/admin/content/form-data";
import { auditAdminMutation, beginAdminMutation } from "@/server/admin/content/mutation-context";
import { contactReplySchema } from "@/server/contact/validation";
import { connectDB } from "@/server/db/connection";
import { ContactMessage } from "@/server/db/models";
import { isEmailConfigured, sendContactReply } from "@/server/email/resend";

export async function setMessageReadAction(formData: FormData) {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) throw new Error(mutation.message);
  const id = readFormString(formData, "messageId");
  const read = readFormString(formData, "read") === "true";
  if (!isValidObjectId(id)) throw new Error("Message not found.");

  await connectDB();
  const message = await ContactMessage.findByIdAndUpdate(id, { $set: { isRead: read } });
  if (!message) throw new Error("Message not found.");
  await auditAdminMutation(mutation.context, {
    action: read ? "content.message.read" : "content.message.unread",
    targetType: "ContactMessage",
    targetId: id,
  });
  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath("/admin");
}

export async function replyToMessageAction(_previous: ContentActionState, formData: FormData): Promise<ContentActionState> {
  const mutation = await beginAdminMutation();
  if (!mutation.ok) return { status: "error", message: mutation.message };
  const parsed = contactReplySchema.safeParse({
    messageId: readFormString(formData, "messageId"),
    reply: readFormString(formData, "reply"),
  });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };
  if (!isEmailConfigured()) return { status: "error", message: "Resend is not configured yet." };

  await connectDB();
  const message = await ContactMessage.findById(parsed.data.messageId);
  if (!message) return { status: "error", message: "Message not found." };
  try {
    await sendContactReply({
      to: message.email,
      name: message.name,
      subject: message.subject || (message.type === "book_call" ? "Your call booking inquiry" : "Your message to Anmol Singh"),
      reply: parsed.data.reply,
    });
  } catch {
    return { status: "error", message: "The reply could not be sent." };
  }
  message.repliedAt = new Date();
  message.isRead = true;
  await message.save();
  await auditAdminMutation(mutation.context, {
    action: "content.message.replied",
    targetType: "ContactMessage",
    targetId: message._id.toString(),
  });
  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/inquiries/${message._id.toString()}`);
  revalidatePath("/admin");
  return { status: "success", message: "Reply sent." };
}
