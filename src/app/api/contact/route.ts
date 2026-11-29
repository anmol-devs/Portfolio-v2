import { randomUUID } from "node:crypto";
import { getServerEnv } from "@/lib/env.server";
import { contactSubmissionSchema, shouldSilentlyAcceptHoneypot } from "@/server/contact/validation";
import { connectDB } from "@/server/db/connection";
import { ContactMessage, SiteSettings } from "@/server/db/models";
import { isEmailConfigured, sendContactNotification } from "@/server/email/resend";
import { getTrustedOrigins } from "@/server/auth/origins";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp, isSameOriginRequest } from "@/server/security/request";

function json(body: Record<string, unknown>, status = 200, headers?: HeadersInit) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function duplicateKey(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === 11000;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request.headers, ...getTrustedOrigins())) return json({ error: "Request rejected." }, 403);
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 32 * 1024) return json({ error: "Request is too large." }, 413);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const parsed = contactSubmissionSchema.safeParse(payload);
  if (!parsed.success) return json({ error: "Check the form fields.", fieldError: parsed.error.issues[0]?.message }, 400);
  if (shouldSilentlyAcceptHoneypot(parsed.data.website)) return json({ status: "received" });

  const ip = getClientIp(request.headers);
  const limits = await Promise.all([
    consumeRateLimit(rateLimitSubject(`contact-burst:${ip}`), RATE_LIMIT_POLICIES.contactBurst),
    consumeRateLimit(rateLimitSubject(`contact-daily:${ip}`), RATE_LIMIT_POLICIES.contactDaily),
    consumeRateLimit(rateLimitSubject("contact-global-daily"), RATE_LIMIT_POLICIES.contactGlobalDaily),
  ]);
  const blocked = limits.find((result) => !result.success);
  if (blocked) {
    const retryAfter = Math.max(1, Math.ceil((blocked.resetAt - Date.now()) / 1000));
    return json({ error: "Too many messages. Try again later.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
  }

  await connectDB();
  let message;
  try {
    message = await ContactMessage.create({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      subject: parsed.data.subject || undefined,
      message: parsed.data.message,
      notificationStatus: "pending",
      requestId: randomUUID(),
      submissionId: parsed.data.submissionId,
    });
  } catch (error) {
    if (duplicateKey(error)) return json({ status: "received" });
    return json({ error: "The message could not be saved." }, 500);
  }

  try {
    const settings = await SiteSettings.findOne({ key: "site" }).select({ contact: 1 }).lean();
    const recipient = getServerEnv().CONTACT_NOTIFICATION_EMAIL ?? settings?.contact.email;
    if (!recipient || !isEmailConfigured()) throw new Error("Contact email delivery is not configured.");
    await sendContactNotification({
      recipient,
      name: message.name,
      email: message.email,
      subject: message.subject ?? "",
      message: message.message,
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
