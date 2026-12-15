"use client";

import { usePathname } from "next/navigation";
import { SiteMark } from "@/components/layout/site-mark";

export function PublicHeader() {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/contact" || pathname === "/projects" || pathname.startsWith("/projects/") || pathname === "/resume") return null;

  return (
    <header>
      <div className="flex items-center justify-between px-4 py-4 sm:px-5 sm:py-5">
        <SiteMark />
        <span className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-ink-muted">Portfolio / 2026</span>
      </div>
    </header>
  );
}
