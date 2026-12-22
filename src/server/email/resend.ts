import "server-only";
import { Resend } from "resend";
import { getServerEnv } from "@/lib/env.server";

const globalForResend = globalThis as typeof globalThis & {
  __portfolioResend?: Resend;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function singleLine(value: string) {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
}

function getResend() {
  const env = getServerEnv();
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) return null;
  globalForResend.__portfolioResend ??= new Resend(env.RESEND_API_KEY);
  return { client: globalForResend.__portfolioResend, from: env.RESEND_FROM_EMAIL };
}

export function isEmailConfigured() {
  return Boolean(getResend());
}

export async function sendPasswordResetEmail({ to, name, resetUrl }: { to: string; name: string; resetUrl: string }) {
  const resend = getResend();
  if (!resend) throw new Error("Resend is not configured.");

  const env = getServerEnv();
  const parsedResetUrl = new URL(resetUrl);
  const trustedOrigins = new Set(
    [env.NEXT_PUBLIC_SITE_URL, env.BETTER_AUTH_URL].filter((value): value is string => Boolean(value)).map((value) => new URL(value).origin),
  );
  if (!trustedOrigins.has(parsedResetUrl.origin)) {
    throw new Error("Rejected password reset URL with an untrusted origin.");
  }

  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);
  const { error } = await resend.client.emails.send({
    from: resend.from,
    to,
    subject: "Reset your portfolio admin password",
    text: `Hi ${name},\n\nUse this single-use link to reset your portfolio admin password. It expires in one hour:\n${resetUrl}\n\nIf you did not request this, ignore this email.`,
    html: `<p>Hi ${safeName},</p><p>Use this single-use link to reset your portfolio admin password. It expires in one hour:</p><p><a href="${safeUrl}">Reset password</a></p><p>If you did not request this, ignore this email.</p>`,
  });

  if (error) throw new Error(`Resend rejected the password reset email: ${error.message}`);
}

export async function sendContactNotification({
  recipient,
  name,
  email,
  subject,
  message,
  type = "direct_contact",
  booking,
}: {
  recipient: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  type?: "direct_contact" | "book_call";
  booking?: { date: string; time: string; timezone: string };
}) {
  const resend = getResend();
  if (!resend) throw new Error("Resend is not configured.");
  const content = buildContactNotificationContent({ name, email, subject, message, type, booking });
  const { error } = await resend.client.emails.send({
    from: resend.from,
    to: recipient,
    replyTo: email,
    ...content,
  });
  if (error) throw new Error(`Resend rejected the contact notification: ${error.message}`);
}

export function buildContactNotificationContent({
  name,
  email,
  subject,
  message,
  type = "direct_contact",
  booking,
}: {
  name: string;
  email: string;
  subject: string;
  message: string;
  type?: "direct_contact" | "book_call";
  booking?: { date?: string; time?: string; timezone?: string };
}) {
  const hasBooking = Boolean(booking?.date && booking.time);
  const bookingLines = hasBooking && booking
    ? `Preferred date: ${booking.date}\nPreferred time: ${booking.time} (${booking.timezone ?? "Asia/Kolkata"})`
    : "";
  const emailSubject = singleLine(subject) || (type === "book_call" ? "New Book a Call inquiry" : "New portfolio contact message");
  const bodyText = [bookingLines, bookingLines ? "" : null, message].filter((line) => line !== null).join("\n");
  const bodyHtml = `${hasBooking && booking
    ? `<p><strong>Type:</strong> Book a Call</p><p><strong>Preferred date:</strong> ${escapeHtml(booking.date ?? "")}</p><p><strong>Preferred time:</strong> ${escapeHtml(booking.time ?? "")} (${escapeHtml(booking.timezone ?? "Asia/Kolkata")})</p>`
    : ""}${message ? `<p style="white-space:pre-wrap">${escapeHtml(message)}</p>` : ""}`;
  return {
    subject: `${type === "book_call" ? "Portfolio call booking" : "Portfolio contact"}: ${emailSubject}`.slice(0, 180),
    text: `Type: ${type === "book_call" ? "Book a Call" : "Direct Contact"}\nName: ${name}\nEmail: ${email}\nSubject: ${emailSubject}\n\n${bodyText}`,
    html: `<p><strong>Type:</strong> ${type === "book_call" ? "Book a Call" : "Direct Contact"}</p><p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Subject:</strong> ${escapeHtml(emailSubject)}</p>${bodyHtml}`,
  };
}

export async function sendContactReply({
  to,
  name,
  subject,
  reply,
}: {
  to: string;
  name: string;
  subject: string;
  reply: string;
}) {
  const resend = getResend();
  if (!resend) throw new Error("Resend is not configured.");

  const safeName = escapeHtml(name);
  const safeReply = escapeHtml(reply);
  const cleanSubject = singleLine(subject);
  const replySubject = cleanSubject.toLowerCase().startsWith("re:")
    ? cleanSubject.slice(0, 180)
    : `Re: ${cleanSubject}`.slice(0, 180);
  const { error } = await resend.client.emails.send({
    from: resend.from,
    to,
    subject: replySubject,
    text: `Hi ${name},\n\n${reply}\n\n— Anmol Singh`,
    html: `<p>Hi ${safeName},</p><p style="white-space:pre-wrap">${safeReply}</p><p>— Anmol Singh</p>`,
  });
  if (error) throw new Error(`Resend rejected the contact reply: ${error.message}`);
}
