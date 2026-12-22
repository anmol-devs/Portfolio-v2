import { isIP } from "node:net";

function normalizedIp(value: string | null) {
  if (!value) return null;
  const candidate = value.trim().replace(/^\[|\]$/g, "").split("%")[0];
  return candidate && isIP(candidate) ? candidate : null;
}

function firstValidIp(value: string | null) {
  if (!value) return null;
  for (const entry of value.split(",")) {
    const candidate = normalizedIp(entry);
    if (candidate) return candidate;
  }
  return null;
}

export function getClientIp(headers: Headers) {
  return firstValidIp(headers.get("x-vercel-forwarded-for"))
    ?? firstValidIp(headers.get("x-real-ip"))
    ?? firstValidIp(headers.get("x-forwarded-for"))
    ?? "unknown";
}

export function isSameOriginRequest(headers: Headers, ...expectedOrigins: string[]) {
  const origin = headers.get("origin");
  if (!origin) return false;

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  if (parsedOrigin.origin !== origin) return false;

  if (expectedOrigins.some((expected) => {
    try {
      return new URL(expected).origin === parsedOrigin.origin;
    } catch {
      return false;
    }
  })) return true;

  const forwardedHost = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || headers.get("host")?.trim();
  if (!host) return false;
  const forwardedProtocol = headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const protocol = forwardedProtocol === "https" ? "https:" : forwardedProtocol === "http" ? "http:" : parsedOrigin.protocol;
  try {
    return new URL(`${protocol}//${host}`).origin === parsedOrigin.origin;
  } catch {
    return false;
  }
}

export type LimitedJsonResult = { ok: true; data: unknown } | { ok: false; reason: "invalid" | "too_large" };

export async function readLimitedJson(request: Request, maxBytes: number): Promise<LimitedJsonResult> {
  const limit = Math.max(1, Math.floor(maxBytes));
  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const length = Number(declaredLength);
    if (!Number.isFinite(length) || length < 0) return { ok: false, reason: "invalid" };
    if (length > limit) return { ok: false, reason: "too_large" };
  }
  if (!request.body) return { ok: false, reason: "invalid" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, reason: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, data: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { ok: false, reason: "invalid" };
  }
}
