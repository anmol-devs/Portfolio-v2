import { z } from "zod";

export const emailSchema = z.string().trim().min(1, "Enter your email address.").max(254).email("Enter a valid email address.");
export const passwordSchema = z.string().min(12, "Use at least 12 characters.").max(128, "Password is too long.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128),
});

export const twoFactorSchema = z.object({
  code: z.string().trim().min(6, "Enter the six-digit code.").max(32, "That code is too long."),
});

export const passwordResetRequestSchema = z.object({ email: emailSchema });

export const passwordResetSchema = z
  .object({
    token: z.string().min(16, "This reset link is invalid."),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const totpSetupStartSchema = z.object({ password: z.string().min(1, "Enter your current password.").max(128) });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(128),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
