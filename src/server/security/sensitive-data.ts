import { createHmac } from "node:crypto";

const SENSITIVE_KEY = /pass(?:word)?|token|cookie|secret|authorization|credential|api[-_]?key/i;
const MAX_STRING_LENGTH = 240;
const MAX_ARRAY_LENGTH = 20;
const MAX_DEPTH = 3;

export function hashIdentifier(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function sanitizeValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > MAX_STRING_LENGTH ? `${value.slice(0, MAX_STRING_LENGTH)}...` : value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_LENGTH).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    if (depth >= MAX_DEPTH) return "[truncated]";
    return sanitizeAuditMetadata(value as Record<string, unknown>, depth + 1);
  }
  return String(value);
}

export function sanitizeAuditMetadata(input: Record<string, unknown>, depth = 0) {
  const output: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input)) {
    output[key] = SENSITIVE_KEY.test(key) ? "[redacted]" : sanitizeValue(value, depth);
  }

  return output;
}
