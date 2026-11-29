import "server-only";
import { headers } from "next/headers";
import { getAdminSession } from "@/server/auth/access";
import { getTrustedOrigins } from "@/server/auth/origins";
import { tryRecordAuditEvent } from "@/server/security/audit";
import { consumeRateLimit, rateLimitSubject } from "@/server/security/rate-limit";
import { RATE_LIMIT_POLICIES } from "@/server/security/rate-limit/policies";
import { isSameOriginRequest } from "@/server/security/request";

type MutationFailure = { ok: false; message: string };

export type AdminMutationContext = {
  requestHeaders: Headers;
  session: NonNullable<Awaited<ReturnType<typeof getAdminSession>>>;
};

export async function beginAdminMutation(): Promise<{ ok: true; context: AdminMutationContext } | MutationFailure> {
  const requestHeaders = await headers();
  if (!isSameOriginRequest(requestHeaders, ...getTrustedOrigins())) {
    return { ok: false, message: "Request rejected." };
  }

  const session = await getAdminSession();
  if (!session || !session.user.twoFactorEnabled) {
    return { ok: false, message: "Your admin session is no longer valid. Sign in again." };
  }

  const decision = await consumeRateLimit(
    rateLimitSubject(`admin-mutation:${session.session.id}`),
    RATE_LIMIT_POLICIES.adminMutation,
  );
  if (!decision.success) return { ok: false, message: "Too many admin changes. Wait a moment and try again." };

  return { ok: true, context: { requestHeaders, session } };
}

export async function auditAdminMutation(
  context: AdminMutationContext,
  event: { action: string; targetType: string; targetId?: string; metadata?: Record<string, unknown> },
) {
  await tryRecordAuditEvent({
    actorId: context.session.user.id,
    action: event.action,
    targetType: event.targetType,
    targetId: event.targetId,
    metadata: event.metadata,
    requestHeaders: context.requestHeaders,
  });
}
