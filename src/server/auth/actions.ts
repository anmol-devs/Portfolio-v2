"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { normalizeAdminLoginEmail } from "@/lib/admin-login";
import { getAuthRuntimeEnv } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getAuth } from "@/server/auth/auth";
import type { AuthFormState } from "@/server/auth/form-state";
import { getTrustedOrigins } from "@/server/auth/origins";
import { ADMIN_SESSION_REMEMBER_ME } from "@/server/auth/session-policy";
import {
  changePasswordSchema,
  loginSchema,
  passwordResetRequestSchema,
  passwordResetSchema,
  totpSetupStartSchema,
  twoFactorSchema,
} from "@/server/auth/validation";
import { isEmailConfigured } from "@/server/email/resend";
import { tryRecordAuditEvent } from "@/server/security/audit";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp, isSameOriginRequest } from "@/server/security/request";
import { hashIdentifier } from "@/server/security/sensitive-data";

function formString(formData: FormData, key: string) {
  return String(formData.get(key) ?? "");
}

async function mutationHeaders() {
  const requestHeaders = await headers();
  return isSameOriginRequest(requestHeaders, ...getTrustedOrigins()) ? requestHeaders : null;
}

async function limited(
  requestHeaders: Headers,
  entries: Array<{ key: string; policy: (typeof RATE_LIMIT_POLICIES)[keyof typeof RATE_LIMIT_POLICIES] }>,
) {
  const results = await Promise.all(
    entries.map(({ key, policy }) => consumeRateLimit(rateLimitSubject(key), policy)),
  );
  return results.some((result) => !result.success);
}

function secret() {
  return getAuthRuntimeEnv().secret;
}

function requestAudit(requestHeaders: Headers) {
  return { requestHeaders };
}

export async function loginAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };

  const parsed = loginSchema.safeParse({
    email: formString(formData, "email"),
    password: formString(formData, "password"),
  });
  if (!parsed.success) {
    return { status: "error", fieldError: parsed.error.issues[0]?.message ?? "Check your details." };
  }

  const loginEmail = normalizeAdminLoginEmail(parsed.data.email);
  const emailHash = hashIdentifier(loginEmail, secret());
  if (
    await limited(requestHeaders, [
      { key: `login-ip:${getClientIp(requestHeaders)}`, policy: RATE_LIMIT_POLICIES.login },
    ])
  ) {
    await tryRecordAuditEvent({
      actorId: "anonymous",
      action: "auth.login.rate-limited",
      targetType: "auth",
      metadata: { emailHash },
      ...requestAudit(requestHeaders),
    });
    return { status: "error", message: "Too many attempts. Try again in 15 minutes." };
  }

  let result: Awaited<ReturnType<ReturnType<typeof getAuth>["api"]["signInEmail"]>> | { twoFactorRedirect: true; twoFactorMethods?: string[] };
  try {
    result = await getAuth().api.signInEmail({
      body: { email: loginEmail, password: parsed.data.password, rememberMe: ADMIN_SESSION_REMEMBER_ME },
      headers: requestHeaders,
    });
  } catch (error) {
    await tryRecordAuditEvent({
      actorId: "anonymous",
      action: "auth.login.failed",
      targetType: "auth",
      metadata: { emailHash },
      ...requestAudit(requestHeaders),
    });
    return {
      status: "error",
      message:
        error instanceof APIError && error.statusCode === 429
          ? "Too many attempts. Try again in 15 minutes."
          : "Invalid admin ID or password.",
    };
  }

  const signedInUser = "user" in result ? result.user : null;
  const twoFactorRedirect = "twoFactorRedirect" in result && result.twoFactorRedirect === true;
  await tryRecordAuditEvent({
    actorId: signedInUser?.id ?? "pending-2fa",
    action: twoFactorRedirect ? "auth.login.password-verified" : "auth.login.succeeded",
    targetType: signedInUser ? "user" : "auth",
    targetId: signedInUser?.id,
    ...requestAudit(requestHeaders),
  });

  if (twoFactorRedirect) redirect("/admin/two-factor");
  if (!signedInUser) return { status: "error", message: "Sign-in could not be completed." };
  if (!signedInUser.twoFactorEnabled) redirect("/admin/setup-2fa");
  redirect("/admin");
}

export async function verifyLoginTotpAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  if (await limited(requestHeaders, [{ key: `totp-ip:${getClientIp(requestHeaders)}`, policy: RATE_LIMIT_POLICIES.totp }])) {
    return { status: "error", message: "Too many verification attempts. Try again later." };
  }

  const parsed = twoFactorSchema.safeParse({ code: formString(formData, "code") });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };

  let user: { id: string } | undefined;
  try {
    const result = await getAuth().api.verifyTOTP({ body: { code: parsed.data.code }, headers: requestHeaders });
    user = result.user;
  } catch (error) {
    await tryRecordAuditEvent({
      actorId: "pending-2fa",
      action: "auth.totp.failed",
      targetType: "auth",
      ...requestAudit(requestHeaders),
    });
    return {
      status: "error",
      message: error instanceof APIError && error.statusCode === 429
        ? "Too many verification attempts. Try again later."
        : "The code is invalid or expired.",
    };
  }

  await tryRecordAuditEvent({
    actorId: user?.id ?? "unknown",
    action: "auth.totp.succeeded",
    targetType: "user",
    targetId: user?.id,
    ...requestAudit(requestHeaders),
  });
  redirect("/admin");
}

export async function verifyLoginBackupCodeAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  if (await limited(requestHeaders, [{ key: `totp-ip:${getClientIp(requestHeaders)}`, policy: RATE_LIMIT_POLICIES.totp }])) {
    return { status: "error", message: "Too many verification attempts. Try again later." };
  }

  const parsed = twoFactorSchema.safeParse({ code: formString(formData, "code") });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };

  let user: { id: string } | undefined;
  try {
    const result = await getAuth().api.verifyBackupCode({ body: { code: parsed.data.code }, headers: requestHeaders });
    user = result.user;
  } catch (error) {
    await tryRecordAuditEvent({
      actorId: "pending-2fa",
      action: "auth.recovery-code.failed",
      targetType: "auth",
      ...requestAudit(requestHeaders),
    });
    return {
      status: "error",
      message: error instanceof APIError && error.statusCode === 429
        ? "Too many verification attempts. Try again later."
        : "That recovery code is invalid or already used.",
    };
  }

  await tryRecordAuditEvent({
    actorId: user?.id ?? "unknown",
    action: "auth.recovery-code.used",
    targetType: "user",
    targetId: user?.id,
    ...requestAudit(requestHeaders),
  });
  redirect("/admin");
}

export async function requestPasswordResetAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };

  const parsed = passwordResetRequestSchema.safeParse({ email: formString(formData, "email") });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };
  if (!isEmailConfigured()) return { status: "error", message: "Password reset email is not configured yet." };

  if (
    await limited(requestHeaders, [
      { key: `reset-ip:${getClientIp(requestHeaders)}`, policy: RATE_LIMIT_POLICIES.passwordReset },
    ])
  ) {
    return { status: "error", message: "Too many reset requests. Try again later." };
  }

  try {
    await getAuth().api.requestPasswordReset({
      body: { email: parsed.data.email, redirectTo: `${getAuthRuntimeEnv().baseUrl}/admin/reset-password` },
      headers: requestHeaders,
    });
  } catch (error) {
    if (error instanceof APIError && error.statusCode === 429) {
      return { status: "error", message: "Too many reset requests. Try again later." };
    }
    return { status: "error", message: "Could not send the reset email. Try again later." };
  }
  return { status: "success", message: "If the address is registered, a one-hour reset link has been sent." };
}

export async function resetPasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  const parsed = passwordResetSchema.safeParse({
    token: formString(formData, "token"),
    password: formString(formData, "password"),
    confirmPassword: formString(formData, "confirmPassword"),
  });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };
  if (await limited(requestHeaders, [{ key: `reset-ip:${getClientIp(requestHeaders)}`, policy: RATE_LIMIT_POLICIES.passwordReset }])) {
    return { status: "error", message: "Too many reset attempts. Try again later." };
  }

  try {
    await getAuth().api.resetPassword({ body: { newPassword: parsed.data.password, token: parsed.data.token }, headers: requestHeaders });
  } catch {
    return { status: "error", message: "This reset link is invalid or expired." };
  }

  return { status: "success", message: "Password updated. All old sessions were revoked." };
}

export async function startTotpSetupAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  const session = await requireAdmin({ allowPendingTwoFactor: true });
  if (await limited(requestHeaders, [{ key: `admin:${session.session.id}`, policy: RATE_LIMIT_POLICIES.adminMutation }])) {
    return { status: "error", message: "Too many requests. Wait a moment and try again." };
  }

  const parsed = totpSetupStartSchema.safeParse({ password: formString(formData, "password") });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };

  try {
    const result = await getAuth().api.enableTwoFactor({
      body: { password: parsed.data.password, method: "totp" },
      headers: requestHeaders,
    });
    if (result.method !== "totp") return { status: "error", message: "TOTP enrollment is unavailable." };

    await tryRecordAuditEvent({
      actorId: session.user.id,
      action: "auth.totp.enrollment-started",
      targetType: "user",
      targetId: session.user.id,
      ...requestAudit(requestHeaders),
    });
    return { status: "success", setup: { totpUri: result.totpURI, backupCodes: result.backupCodes } };
  } catch {
    return { status: "error", message: "Could not start TOTP enrollment. Check your password and try again." };
  }
}

export async function verifyTotpSetupAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  const session = await requireAdmin({ allowPendingTwoFactor: true });
  if (await limited(requestHeaders, [{ key: `admin-totp:${session.user.id}`, policy: RATE_LIMIT_POLICIES.totp }])) {
    return { status: "error", message: "Too many attempts. Try again later." };
  }
  const parsed = twoFactorSchema.safeParse({ code: formString(formData, "code") });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };

  try {
    await getAuth().api.verifyTOTP({ body: { code: parsed.data.code }, headers: requestHeaders });
  } catch (error) {
    return {
      status: "error",
      message: error instanceof APIError && error.statusCode === 429
        ? "Too many attempts. Try again later."
        : "That code is not valid. Check the authenticator time and try again.",
    };
  }

  await tryRecordAuditEvent({
    actorId: session.user.id,
    action: "auth.totp.enabled",
    targetType: "user",
    targetId: session.user.id,
    ...requestAudit(requestHeaders),
  });
  redirect("/admin");
}

export async function signOutAction() {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) throw new Error("Request rejected.");
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  await getAuth().api.signOut({ headers: requestHeaders });
  if (session) {
    await tryRecordAuditEvent({
      actorId: session.user.id,
      action: "auth.sign-out",
      targetType: "user",
      targetId: session.user.id,
      requestHeaders,
    });
  }
  redirect("/admin/login");
}

export async function changePasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  const session = await requireAdmin();
  if (await limited(requestHeaders, [{ key: `admin:${session.session.id}`, policy: RATE_LIMIT_POLICIES.adminMutation }])) {
    return { status: "error", message: "Too many requests. Try again later." };
  }
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formString(formData, "currentPassword"),
    newPassword: formString(formData, "newPassword"),
    confirmPassword: formString(formData, "confirmPassword"),
  });
  if (!parsed.success) return { status: "error", fieldError: parsed.error.issues[0]?.message };

  try {
    await getAuth().api.changePassword({
      body: { currentPassword: parsed.data.currentPassword, newPassword: parsed.data.newPassword, revokeOtherSessions: true },
      headers: requestHeaders,
    });
  } catch {
    return { status: "error", message: "Current password is incorrect." };
  }

  await tryRecordAuditEvent({
    actorId: session.user.id,
    action: "auth.password.changed",
    targetType: "user",
    targetId: session.user.id,
    ...requestAudit(requestHeaders),
  });
  return { status: "success", message: "Password changed. Every other session was revoked." };
}

export async function regenerateBackupCodesAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) return { status: "error", message: "Request rejected." };
  const session = await requireAdmin();
  if (await limited(requestHeaders, [{ key: `admin:${session.session.id}`, policy: RATE_LIMIT_POLICIES.adminMutation }])) {
    return { status: "error", message: "Too many requests. Try again later." };
  }
  const password = formString(formData, "password");
  if (!password) return { status: "error", fieldError: "Enter your current password." };

  try {
    const result = await getAuth().api.generateBackupCodes({ body: { password }, headers: requestHeaders });
    await tryRecordAuditEvent({
      actorId: session.user.id,
      action: "auth.recovery-codes.regenerated",
      targetType: "user",
      targetId: session.user.id,
      ...requestAudit(requestHeaders),
    });
    return { status: "success", backupCodes: result.backupCodes };
  } catch {
    return { status: "error", message: "Could not generate recovery codes. Check your password." };
  }
}

export async function revokeSessionByIdAction(formData: FormData) {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) throw new Error("Request rejected.");
  const session = await requireAdmin();
  if (await limited(requestHeaders, [{ key: `admin:${session.session.id}`, policy: RATE_LIMIT_POLICIES.adminMutation }])) {
    throw new Error("Too many requests.");
  }
  const sessionId = formString(formData, "sessionId");
  const sessions = await getAuth().api.listSessions({ headers: requestHeaders });
  const target = sessions.find((item) => item.id === sessionId);
  if (!target || target.id === session.session.id) throw new Error("Session cannot be revoked.");

  await getAuth().api.revokeSession({ body: { token: target.token }, headers: requestHeaders });
  await tryRecordAuditEvent({
    actorId: session.user.id,
    action: "auth.session.revoked",
    targetType: "session",
    targetId: target.id,
    ...requestAudit(requestHeaders),
  });
  redirect("/admin/security");
}

export async function revokeOtherSessionsAction() {
  const requestHeaders = await mutationHeaders();
  if (!requestHeaders) throw new Error("Request rejected.");
  const session = await requireAdmin();
  if (await limited(requestHeaders, [{ key: `admin:${session.session.id}`, policy: RATE_LIMIT_POLICIES.adminMutation }])) {
    throw new Error("Too many requests.");
  }
  await getAuth().api.revokeOtherSessions({ headers: requestHeaders });
  await tryRecordAuditEvent({
    actorId: session.user.id,
    action: "auth.sessions.revoked-other",
    targetType: "user",
    targetId: session.user.id,
    ...requestAudit(requestHeaders),
  });
  redirect("/admin/security");
}
