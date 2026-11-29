import { isIP } from "node:net";

function normalizedIp(value: string | null) {
  if (!value) return null;
  const candidate = value.trim().replace(/^\[|\]$/g, "").split("%")[0];
  return candidate && isIP(candidate) ? candidate : null;
}

export function getClientIp(headers: Headers) {
  const direct = normalizedIp(headers.get("x-real-ip")) ?? normalizedIp(headers.get("x-vercel-forwarded-for"));
  if (direct) return direct;

  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return "unknown";

  for (const value of forwarded.split(",")) {
    const candidate = normalizedIp(value);
    if (candidate) return candidate;
  }

  return "unknown";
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

  return expectedOrigins.some((expected) => {
    try {
      return new URL(expected).origin === parsedOrigin.origin;
    } catch {
      return false;
    }
  });
}
