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
}: {
  recipient: string;
  name: string;
  email: string;
  subject: string;
  message: string;
}) {
  const resend = getResend();
  if (!resend) throw new Error("Resend is not configured.");

  const emailSubject = subject || "New portfolio contact message";
  const { error } = await resend.client.emails.send({
    from: resend.from,
    to: recipient,
    replyTo: email,
    subject: `Portfolio contact: ${emailSubject}`.slice(0, 180),
    text: `Name: ${name}\nEmail: ${email}\nSubject: ${emailSubject}\n\n${message}`,
    html: `<p><strong>Name:</strong> ${escapeHtml(name)}</p><p><strong>Email:</strong> ${escapeHtml(email)}</p><p><strong>Subject:</strong> ${escapeHtml(emailSubject)}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
  });
  if (error) throw new Error(`Resend rejected the contact notification: ${error.message}`);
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
  const { error } = await resend.client.emails.send({
    from: resend.from,
    to,
    subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`.slice(0, 180),
    text: `Hi ${name},\n\n${reply}\n\n— Anmol Singh`,
    html: `<p>Hi ${safeName},</p><p style="white-space:pre-wrap">${safeReply}</p><p>— Anmol Singh</p>`,
  });
  if (error) throw new Error(`Resend rejected the contact reply: ${error.message}`);
}
