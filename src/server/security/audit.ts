import "server-only";
import { randomUUID } from "node:crypto";
import { getServerEnv } from "@/lib/env.server";
import { connectDB } from "@/server/db/connection";
import { AdminAuditLog } from "@/server/db/models";
import { getClientIp } from "@/server/security/request";
import { hashIdentifier, sanitizeAuditMetadata } from "@/server/security/sensitive-data";

type AuditEvent = {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  requestHeaders?: Headers;
};

export async function recordAuditEvent(event: AuditEvent) {
  const env = getServerEnv();
  const metadata = sanitizeAuditMetadata({
    ...event.metadata,
    ...(event.requestHeaders
      ? {
          ipHash: hashIdentifier(
            getClientIp(event.requestHeaders),
            env.BETTER_AUTH_SECRET ?? "local-development-audit",
          ),
          userAgentHash: hashIdentifier(
            event.requestHeaders.get("user-agent") ?? "unknown",
            env.BETTER_AUTH_SECRET ?? "local-development-audit",
          ),
        }
      : {}),
  });

  await connectDB();
  await AdminAuditLog.create({
    actorId: event.actorId,
    action: event.action,
    targetType: event.targetType,
    targetId: event.targetId,
    metadata,
    requestId: randomUUID(),
  });
}

export async function tryRecordAuditEvent(event: AuditEvent) {
  try {
    await recordAuditEvent(event);
  } catch (error) {
    console.error("Admin audit write failed", error);
  }
}
