"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { getDeviceClassForWidth, normalizeAnalyticsPath } from "@/lib/analytics";

let lastSent = { path: "", at: 0 };

export function AnalyticsBeacon() {
  const pathname = usePathname();
  const previousPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || navigator.webdriver) return;
    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
    if (typeof document === "undefined" || document.visibilityState !== "visible") return;

    const path = normalizeAnalyticsPath(pathname);
    if (!path) return;
    const now = Date.now();
    if (lastSent.path === path && now - lastSent.at < 1000) return;

    const initialPage = previousPathRef.current === null;
    previousPathRef.current = pathname;
    let referrer = "";
    if (initialPage && document.referrer) {
      try {
        referrer = new URL(document.referrer).toString();
      } catch {
        referrer = "";
      }
    }

    const body = JSON.stringify({
      path,
      device: getDeviceClassForWidth(window.innerWidth),
      referrer,
    });

    const send = () => {
      lastSent = { path, at: Date.now() };
      const blob = new Blob([body], { type: "application/json" });
      const sent = typeof navigator.sendBeacon === "function" && navigator.sendBeacon("/api/analytics/pageview", blob);
      if (!sent) {
        void fetch("/api/analytics/pageview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          keepalive: true,
          cache: "no-store",
        }).catch(() => undefined);
      }
    };

    const requestIdle = (window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }).requestIdleCallback;
    const cancelIdle = (window as Window & { cancelIdleCallback?: (handle: number) => void }).cancelIdleCallback;
    if (typeof requestIdle === "function" && typeof cancelIdle === "function") {
      const idle = requestIdle(send, { timeout: 1200 });
      return () => cancelIdle(idle);
    }
    const timer = globalThis.setTimeout(send, 0);
    return () => globalThis.clearTimeout(timer);
  }, [pathname]);

  return null;
}
