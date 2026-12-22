import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { getAuthRuntimeEnv } from "@/lib/env.server";
import { getPasswordPolicyIssue } from "@/lib/password-policy";
import { getAuthMongoClient, getAuthMongoDb } from "@/server/auth/mongo";
import { getTrustedOrigins } from "@/server/auth/origins";
import {
  ADMIN_SESSION_EXPIRES_IN_SECONDS,
  ADMIN_SESSION_UPDATE_AGE_SECONDS,
} from "@/server/auth/session-policy";
import { enforceSessionLimit } from "@/server/auth/session-store";
import { sendPasswordResetEmail } from "@/server/email/resend";
import { tryRecordAuditEvent } from "@/server/security/audit";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { getClientIp } from "@/server/security/request";
import { hashIdentifier } from "@/server/security/sensitive-data";
import { getAuthSecondaryStorage } from "@/server/security/upstash";

const globalForAuth = globalThis as typeof globalThis & {
  __portfolioAuth?: ReturnType<typeof createAuth>;
  __portfolioAdminBootstrap?: boolean;
};

function createAuth() {
  const runtime = getAuthRuntimeEnv();
  const secondaryStorage = getAuthSecondaryStorage();
  const useMongoTransactions = process.env.AUTH_MONGODB_TRANSACTIONS
    ? process.env.AUTH_MONGODB_TRANSACTIONS === "true"
    : runtime.isProduction;

  return betterAuth({
    appName: "Anmol Singh Portfolio",
    baseURL: runtime.baseUrl,
    secret: runtime.secret,
    database: mongodbAdapter(getAuthMongoDb(), {
      client: getAuthMongoClient(),
      transaction: useMongoTransactions,
    }),
    secondaryStorage,
    trustedOrigins: getTrustedOrigins(),
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      disableSignUp: globalForAuth.__portfolioAdminBootstrap !== true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: false,
      resetPasswordTokenExpiresIn: 60 * 60,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, url }) {
        await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl: url });
        await tryRecordAuditEvent({
          actorId: user.id,
          action: "auth.password-reset.requested",
          targetType: "user",
          targetId: user.id,
        });
      },
      async onPasswordReset({ user }) {
        await tryRecordAuditEvent({
          actorId: user.id,
          action: "auth.password-reset.completed",
          targetType: "user",
          targetId: user.id,
        });
      },
    },
    session: {
      expiresIn: ADMIN_SESSION_EXPIRES_IN_SECONDS,
      updateAge: ADMIN_SESSION_UPDATE_AGE_SECONDS,
      freshAge: 60 * 60 * 24,
      cookieCache: { enabled: false },
    },
    user: {
      changeEmail: { enabled: false },
      deleteUser: { enabled: false },
    },
    rateLimit: {
      enabled: true,
      storage: secondaryStorage ? "secondary-storage" : "memory",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 15 * 60, max: 5 },
        "/two-factor/verify-totp": { window: 15 * 60, max: 5 },
        "/two-factor/verify-backup-code": { window: 15 * 60, max: 5 },
        "/request-password-reset": { window: 60 * 60, max: 3 },
        "/reset-password": { window: 60 * 60, max: 3 },
      },
    },
    advanced: {
      cookiePrefix: "portfolio",
      useSecureCookies: runtime.isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: runtime.isProduction,
        path: "/",
      },
      ipAddress: {
        ipv6Subnet: 64,
        ipAddressHeaders: ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"],
      },
    },
    databaseHooks: {
      session: {
        create: {
          async before(session) {
            await enforceSessionLimit(String(session.userId));
          },
          async after(session) {
            await enforceSessionLimit(String(session.userId));
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/two-factor/disable") {
          throw APIError.from("FORBIDDEN", {
            message: "Disabling two-factor authentication is not permitted.",
            code: "TWO_FACTOR_DISABLE_FORBIDDEN",
          });
        }

        if (ctx.path === "/sign-up/email" || ctx.path === "/change-password" || ctx.path === "/reset-password") {
          const body = ctx.body as { password?: unknown; newPassword?: unknown } | undefined;
          const password = ctx.path === "/sign-up/email" ? body?.password : body?.newPassword;
          if (typeof password === "string") {
            const issue = getPasswordPolicyIssue(password);
            if (issue) throw APIError.from("BAD_REQUEST", { message: issue, code: "INVALID_PASSWORD" });
          }
        }

        if (
          ctx.path === "/two-factor/verify-totp" ||
          ctx.path === "/two-factor/verify-backup-code" ||
          ctx.path === "/two-factor/verify-otp"
        ) {
          const headers = ctx.request?.headers;
          if (headers) {
            const decision = await consumeRateLimit(
              rateLimitSubject(`auth-totp:${ctx.path}:${getClientIp(headers)}`),
              RATE_LIMIT_POLICIES.totp,
            );
            if (!decision.success) {
              throw APIError.from("TOO_MANY_REQUESTS", {
                message: "Too many verification attempts. Try again later.",
                code: "TOO_MANY_REQUESTS",
              });
            }
          }
          return;
        }

        if (
          ctx.path === "/change-password" ||
          ctx.path === "/reset-password" ||
          ctx.path === "/two-factor/enable" ||
          ctx.path === "/two-factor/generate-backup-codes"
        ) {
          const headers = ctx.request?.headers;
          if (headers) {
            const policy = ctx.path === "/reset-password"
              ? RATE_LIMIT_POLICIES.passwordReset
              : RATE_LIMIT_POLICIES.adminMutation;
            const decision = await consumeRateLimit(
              rateLimitSubject(`auth-sensitive:${ctx.path}:${getClientIp(headers)}`),
              policy,
            );
            if (!decision.success) {
              throw APIError.from("TOO_MANY_REQUESTS", {
                message: "Too many authentication attempts. Try again later.",
                code: "TOO_MANY_REQUESTS",
              });
            }
          }
          return;
        }

        if (ctx.path !== "/sign-in/email" && ctx.path !== "/request-password-reset") return;
        const email = (ctx.body as { email?: unknown } | undefined)?.email;
        if (typeof email !== "string") return;
        const policy = ctx.path === "/sign-in/email" ? RATE_LIMIT_POLICIES.login : RATE_LIMIT_POLICIES.passwordReset;
        const accountKey = hashIdentifier(email.trim().toLowerCase(), runtime.secret);
        const decision = await consumeRateLimit(rateLimitSubject(`auth-account:${ctx.path}:${accountKey}`), policy);
        if (!decision.success) {
          throw APIError.from("TOO_MANY_REQUESTS", {
            message: "Too many authentication attempts. Try again later.",
            code: "TOO_MANY_REQUESTS",
          });
        }
      }),
    },
    plugins: [
      twoFactor({
        issuer: "Anmol Singh",
        twoFactorCookieMaxAge: 10 * 60,
        accountLockout: { enabled: true, maxFailedAttempts: 5, durationSeconds: 15 * 60 },
        backupCodeOptions: { amount: 10, length: 10, storeBackupCodes: "encrypted" },
      }),
      nextCookies(),
    ],
  });
}

export function getAuth() {
  globalForAuth.__portfolioAuth ??= createAuth();
  return globalForAuth.__portfolioAuth;
}
