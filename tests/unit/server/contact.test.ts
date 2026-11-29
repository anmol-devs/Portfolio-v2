import { describe, expect, it } from "vitest";
import { contactSubmissionSchema, shouldSilentlyAcceptHoneypot } from "@/server/contact/validation";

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
});
