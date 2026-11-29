import { describe, expect, it } from "vitest";
import { isResendSenderAddress } from "@/lib/sender-address";

describe("Resend sender address", () => {
  it("accepts a plain email address", () => {
    expect(isResendSenderAddress("portfolio@example.com")).toBe(true);
  });

  it("accepts a display name with an email address", () => {
    expect(isResendSenderAddress("Anmol Singh <portfolio@example.com>")).toBe(true);
  });

  it("rejects malformed sender values", () => {
    expect(isResendSenderAddress("Anmol Singh portfolio@example.com")).toBe(false);
    expect(isResendSenderAddress("Anmol <not-an-email>")).toBe(false);
    expect(isResendSenderAddress("")).toBe(false);
  });
});
