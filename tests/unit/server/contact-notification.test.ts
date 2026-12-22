import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { buildContactNotificationContent } from "@/server/email/resend";

describe("contact notification email", () => {
  it("formats a direct contact without leaking an empty booking block", () => {
    const content = buildContactNotificationContent({
      name: "Anmol Recruiter",
      email: "recruiter@example.com",
      subject: "Website contact",
      message: "I would like to discuss a new project.",
      type: "direct_contact",
      booking: { date: undefined, time: undefined, timezone: "Asia/Kolkata" },
    });
    expect(content.subject).toBe("Portfolio contact: Website contact");
    expect(content.text).toContain("I would like to discuss a new project.");
    expect(content.text).not.toContain("Preferred date");
    expect(content.html).toContain("I would like to discuss a new project.");
  });

  it("includes the booking slot for book-a-call notifications", () => {
    const content = buildContactNotificationContent({
      name: "Anmol Recruiter",
      email: "recruiter@example.com",
      subject: "Book a Call — 2026-12-23 at 9:30 AM",
      message: "Booked a call.",
      type: "book_call",
      booking: { date: "2026-12-23", time: "9:30 AM", timezone: "Asia/Kolkata" },
    });
    expect(content.subject).toBe("Portfolio call booking: Book a Call — 2026-12-23 at 9:30 AM");
    expect(content.text).toContain("Preferred date: 2026-12-23");
    expect(content.text).toContain("Preferred time: 9:30 AM (Asia/Kolkata)");
  });
});
