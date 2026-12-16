import { describe, expect, it } from "vitest";
import { contactSubmissionSchema, shouldSilentlyAcceptHoneypot } from "@/server/contact/validation";
import { isBookableDateString, isBookingTimeSlot } from "@/lib/contact-booking";
import { addDateStringDays, getIndiaDateString, isWeekendDateString } from "@/lib/ist-date";

describe("contact submission validation", () => {
  it("accepts a valid message with an idempotency key", () => {
    const result = contactSubmissionSchema.safeParse({
      name: "Anmol Recruiter",
      email: "recruiter@example.com",
      subject: "Internship opportunity",
      message: "I would like to discuss a full-stack internship with you.",
      website: "",
      submissionId: "123e4567-e89b-42d3-a456-426614174000",
    });
    expect(result.success).toBe(true);
  });

  it("rejects invalid email, short messages and malformed idempotency keys", () => {
    expect(contactSubmissionSchema.safeParse({ name: "A", email: "bad", message: "short", website: "", submissionId: "bad" }).success).toBe(false);
  });

  it("silently accepts honeypot submissions", () => {
    expect(shouldSilentlyAcceptHoneypot("bot-filled")).toBe(true);
    expect(shouldSilentlyAcceptHoneypot("")).toBe(false);
  });

  it("accepts typed Book a Call submissions and rejects invalid booking slots", () => {
    const today = getIndiaDateString();
    let candidate = addDateStringDays(today, 1);
    for (let offset = 1; offset < 40 && isWeekendDateString(candidate); offset += 1) candidate = addDateStringDays(today, offset + 1);
    expect(isBookableDateString(candidate, today)).toBe(true);
    expect(isBookableDateString(today, today)).toBe(false);
    expect(isBookingTimeSlot("9:30 AM")).toBe(true);
   expect(isBookingTimeSlot("10:13 AM")).toBe(false);
    const result = contactSubmissionSchema.safeParse({
      type: "book_call",
      name: "Anmol Recruiter",
      email: "recruiter@example.com",
      preferredDate: candidate,
      preferredTime: "9:30 AM",
      website: "",
      submissionId: "123e4567-e89b-42d3-a456-426614174000",
    });
    expect(result.success).toBe(true);
    expect(contactSubmissionSchema.safeParse({
      type: "book_call",
      name: "Anmol Recruiter",
      email: "recruiter@example.com",
      preferredDate: today,
      preferredTime: "10:13 AM",
      website: "",
      submissionId: "123e4567-e89b-42d3-a456-426614174000",
    }).success).toBe(false);
  });
});
