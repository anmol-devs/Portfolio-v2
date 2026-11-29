import { getAuthRuntimeEnv } from "@/lib/env.server";

export function getTrustedOrigins() {
  const runtime = getAuthRuntimeEnv();
  const origins = new Set<string>([new URL(runtime.baseUrl).origin, new URL(runtime.siteUrl).origin]);
  if (!runtime.isProduction) {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return [...origins];
}
