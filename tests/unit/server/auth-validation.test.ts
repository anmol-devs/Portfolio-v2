import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  twoFactorSchema,
} from "@/server/auth/validation";

describe("authentication validation", () => {
  it("requires valid login fields", () => {
    expect(loginSchema.safeParse({ email: "person@example.com", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "person@example.com", password: "" }).success).toBe(false);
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

  it("requires twelve characters and matching confirmation", () => {
    const token = "a".repeat(24);
    expect(passwordResetSchema.safeParse({ token, password: "short-pass", confirmPassword: "short-pass" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ token, password: "long-enough-password", confirmPassword: "different-password" }).success).toBe(false);
    expect(passwordResetSchema.safeParse({ token, password: "long-enough-password", confirmPassword: "long-enough-password" }).success).toBe(true);
  });

  it("enforces matching new passwords on account change", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "current-password",
        newPassword: "replacement-password",
        confirmPassword: "replacement-password",
      }).success,
    ).toBe(true);
  });
});
