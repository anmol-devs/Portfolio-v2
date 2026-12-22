import { describe, expect, it } from "vitest";
import { formatAdminLoginIdentifier, isValidAdminLoginIdentifier, normalizeAdminLoginEmail } from "@/lib/admin-login";
import {
  changePasswordSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  passwordSchema,
  twoFactorSchema,
} from "@/server/auth/validation";

describe("authentication validation", () => {
  it("accepts username-style admin IDs and valid emails at login", () => {
    expect(loginSchema.safeParse({ email: "anmol.creates", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "person@example.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "not an id", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "..bad", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "person@example.com", password: "" }).success).toBe(false);
    expect(isValidAdminLoginIdentifier("anmol.creates")).toBe(true);
    expect(normalizeAdminLoginEmail("Anmol.Creates")).toBe("anmol.creates@admin.portfolio.local");
    expect(normalizeAdminLoginEmail("person@example.com")).toBe("person@example.com");
    expect(formatAdminLoginIdentifier("anmol.creates@admin.portfolio.local")).toBe("anmol.creates");
  });

  it("accepts only bounded second-factor codes", () => {
    expect(twoFactorSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(twoFactorSchema.safeParse({ code: "123" }).success).toBe(false);
    expect(twoFactorSchema.safeParse({ code: "x".repeat(33) }).success).toBe(false);
  });

  it("requires an email for reset requests", () => {
    expect(passwordResetRequestSchema.safeParse({ email: "admin@example.com" }).success).toBe(true);
    expect(passwordResetRequestSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("requires eight characters and matching confirmation", () => {
    const token = "a".repeat(24);
    expect(passwordResetSchema.safeParse({ token, password: "short", confirmPassword: "short" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ token, password: "Anmol#27", confirmPassword: "Anmol#28" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ token, password: "Anmol#27", confirmPassword: "Anmol#27" }).success).toBe(true);
  });

  it("requires uppercase, lowercase, number and symbol in new passwords", () => {
    expect(passwordSchema.safeParse("Anmol#27").success).toBe(true);
    expect(passwordSchema.safeParse("abcdefgh").success).toBe(false);
    expect(passwordSchema.safeParse("Abcdefg1").success).toBe(false);
    expect(passwordSchema.safeParse("ABCDEFG1!").success).toBe(false);
    expect(passwordSchema.safeParse("Abcdef1!").success).toBe(true);
  });

  it("enforces matching new passwords on account change", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "current-password",
        newPassword: "Anmol#28",
        confirmPassword: "Anmol#28",
      }).success,
    ).toBe(true);
  });
});
