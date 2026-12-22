import { randomUUID } from "node:crypto";
import { getServerEnv } from "@/lib/env.server";
import { contactSubmissionSchema, shouldSilentlyAcceptHoneypot } from "@/server/contact/validation";
import { connectDB } from "@/server/db/connection";
import { ContactMessage, SiteSettings } from "@/server/db/models";
import { isEmailConfigured, sendContactNotification } from "@/server/email/resend";
import { getTrustedOrigins } from "@/server/auth/origins";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp, isSameOriginRequest, readLimitedJson } from "@/server/security/request";

function json(body: Record<string, unknown>, status = 200, headers?: HeadersInit) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function duplicateKey(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request.headers, ...getTrustedOrigins())) return json({ error: "Request rejected." }, 403);

  const body = await readLimitedJson(request, 32 * 1024);
  if (!body.ok) {
    return body.reason === "too_large"
      ? json({ error: "Request is too large." }, 413)
      : json({ error: "Invalid request." }, 400);
  }
  const parsed = contactSubmissionSchema.safeParse(body.data);
  if (!parsed.success) return json({ error: "Check the form fields.", fieldError: parsed.error.issues[0]?.message }, 400);

  const ip = getClientIp(request.headers);
  const burst = await consumeRateLimit(rateLimitSubject(`contact-burst:${ip}`), RATE_LIMIT_POLICIES.contactBurst);
  if (!burst.success) {
    const retryAfter = Math.max(1, Math.ceil((burst.resetAt - Date.now()) / 1000));
    return json({ error: "Too many messages. Try again later.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
  }
  if (shouldSilentlyAcceptHoneypot(parsed.data.website)) return json({ status: "received" });

  const limits = await Promise.all([
    consumeRateLimit(rateLimitSubject(`contact-daily:${ip}`), RATE_LIMIT_POLICIES.contactDaily),
    consumeRateLimit(rateLimitSubject("contact-global-daily"), RATE_LIMIT_POLICIES.contactGlobalDaily),
  ]);
  const blocked = limits.find((result) => !result.success);
  if (blocked) {
    const retryAfter = Math.max(1, Math.ceil((blocked.resetAt - Date.now()) / 1000));
    return json({ error: "Too many messages. Try again later.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
  }

  await connectDB();
  const inquiry = parsed.data;
  const isBooking = inquiry.type === "book_call";
  const storedSubject = isBooking
    ? inquiry.subject || `Book a Call — ${inquiry.preferredDate} at ${inquiry.preferredTime}`
    : inquiry.subject || undefined;
  const storedMessage = isBooking
    ? inquiry.message || `Booked a call for ${inquiry.preferredDate} at ${inquiry.preferredTime} (Asia/Kolkata).`
    : inquiry.message;
  let message;
  try {
    message = await ContactMessage.create({
      type: inquiry.type,
      name: inquiry.name,
      email: inquiry.email.toLowerCase(),
      subject: storedSubject,
      message: storedMessage,
      booking: isBooking
        ? { date: inquiry.preferredDate, time: inquiry.preferredTime, timezone: "Asia/Kolkata" }
        : undefined,
      notificationStatus: "pending",
      requestId: randomUUID(),
      submissionId: inquiry.submissionId,
    });
  } catch (error) {
    if (duplicateKey(error)) return json({ status: "received" });
    return json({ error: "The message could not be saved." }, 500);
  }

  try {
    const settings = await SiteSettings.findOne({ key: "site" }).select({ contact: 1 }).lean();
    const recipient = getServerEnv().CONTACT_NOTIFICATION_EMAIL ?? settings?.contact.email;
    if (!recipient || !isEmailConfigured()) throw new Error("Contact email delivery is not configured.");
    const booking = message.type === "book_call" && message.booking?.date && message.booking.time
      ? { date: message.booking.date, time: message.booking.time, timezone: message.booking.timezone ?? "Asia/Kolkata" }
      : undefined;
    await sendContactNotification({
      recipient,
      name: message.name,
      email: message.email,
      subject: message.subject ?? "",
      message: message.message,
      type: inquiry.type,
      booking,
    });
    message.notificationStatus = "sent";
    message.notificationError = undefined;
  } catch (error) {
    message.notificationStatus = "failed";
    message.notificationError = error instanceof Error ? error.message.slice(0, 500) : "Email delivery failed.";
  }
  await message.save();

  return json({ status: "received" });
}
