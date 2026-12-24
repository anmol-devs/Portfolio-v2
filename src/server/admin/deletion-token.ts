import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export const DELETE_ENTITY_TYPES = [
  "project",
  "experience",
  "music-track",
  "music-language",
  "social-link",
  "inquiry",
  "media",
  "testimonial",
] as const;

export type DeleteEntityType = (typeof DELETE_ENTITY_TYPES)[number];

export type DeleteApprovalPayload = {
  v: 1;
  type: DeleteEntityType;
  id: string;
  version: string;
  title: string;
  actorId: string;
  exp: number;
  nonce: string;
};

const TOKEN_TTL_MS = 5 * 60 * 1000;

function approvalSecret(override?: string) {
  if (override) return override;
  const configured = process.env.BETTER_AUTH_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === "test") return "portfolio-test-deletion-approval-secret";
  throw new Error("BETTER_AUTH_SECRET is not configured for deletion approval.");
}

function encodePayload(payload: DeleteApprovalPayload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function sign(encoded: string, secret: string) {
  return createHmac("sha256", secret).update(encoded).digest("base64url");
}

export function createDeleteApprovalToken(payload: DeleteApprovalPayload, secretOverride?: string) {
  const encoded = encodePayload(payload);
  return `${encoded}.${sign(encoded, approvalSecret(secretOverride))}`;
}

export function createDeleteApprovalPayload(input: {
  type: DeleteEntityType;
  id: string;
  version: string;
  title: string;
  actorId: string;
  now?: number;
  nonce?: string;
}): DeleteApprovalPayload {
  const now = input.now ?? Date.now();
  return {
    v: 1,
    type: input.type,
    id: input.id,
    version: input.version,
    title: input.title,
    actorId: input.actorId,
    exp: now + TOKEN_TTL_MS,
    nonce: input.nonce ?? randomUUID(),
  };
}

export function verifyDeleteApprovalToken(
  token: string,
  expected: {
    type: DeleteEntityType;
    id: string;
    version: string;
    title: string;
    actorId: string;
  },
  options: { now?: number; secret?: string } = {},
) {
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra) return { ok: false as const, reason: "invalid" as const };
  const expectedSignature = sign(encoded, approvalSecret(options.secret));
  const expectedBuffer = Buffer.from(expectedSignature);
  const actualBuffer = Buffer.from(signature);
  if (expectedBuffer.length !== actualBuffer.length || !timingSafeEqual(expectedBuffer, actualBuffer)) {
    return { ok: false as const, reason: "invalid" as const };
  }

  let payload: DeleteApprovalPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as DeleteApprovalPayload;
  } catch {
    return { ok: false as const, reason: "invalid" as const };
  }

  const now = options.now ?? Date.now();
  if (!payload || payload.v !== 1 || typeof payload.exp !== "number" || payload.exp <= now) {
    return { ok: false as const, reason: "expired" as const };
  }
  if (
    payload.type !== expected.type ||
    payload.id !== expected.id ||
    payload.version !== expected.version ||
    payload.title !== expected.title ||
    payload.actorId !== expected.actorId
  ) {
    return { ok: false as const, reason: "mismatch" as const };
  }
  return { ok: true as const, payload };
}
