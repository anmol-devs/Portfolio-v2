"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { dockItems, type DockItem } from "@/config/navigation";
import { DockGlyph } from "@/components/layout/dock-glyph";
import { GlassLens } from "@/components/liquid-glass/glass-lens";
import { DOCK_MOBILE_COMPACT_SCALE, DOCK_MOBILE_QUERY, DOCK_SCALE_CHANGE_EVENT } from "@/lib/dock-scale";

const SCROLL_DIRECTION_THRESHOLD = 8;

function isCurrent(item: DockItem, pathname: string, hash: string) {
  if (item.sectionHash) return pathname === "/" && hash === item.sectionHash;
  if (item.currentPath === "/") return pathname === "/";
  return item.currentPath === pathname;
}

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const [hash, setHash] = useState("");
  const [intent, setIntent] = useState<{ index: number; sourcePathname: string; targetPathname: string } | null>(null);
  const [lensReady, setLensReady] = useState(false);
  const [compact, setCompact] = useState(false);
  const intentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routeIndex = dockItems.findIndex((item) => isCurrent(item, pathname, hash));
  const activeIndex = intent && (pathname === intent.sourcePathname || pathname === intent.targetPathname)
    ? intent.index
    : routeIndex;

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("popstate", syncHash);
    };
  }, [pathname]);

  useEffect(() => {
    let idle = 0;
    const enable = () => setLensReady(true);
    const timer = window.setTimeout(enable, 350);
    if (typeof window.requestIdleCallback === "function") {
      idle = window.requestIdleCallback(enable, { timeout: 800 });
    }
    return () => {
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mobile = window.matchMedia(DOCK_MOBILE_QUERY);
    let compactNow = false;
    let lastY = Math.max(0, window.scrollY || 0);
    let distance = 0;

    const apply = (next: boolean) => {
      if (compactNow === next) return;
      compactNow = next;
      setCompact(next);
      window.dispatchEvent(new Event(DOCK_SCALE_CHANGE_EVENT));
    };

    const onScroll = () => {
      if (!mobile.matches) {
        distance = 0;
        lastY = Math.max(0, window.scrollY || 0);
        apply(false);
        return;
      }
      const y = Math.max(0, window.scrollY || 0);
      const delta = y - lastY;
      lastY = y;
      if (y <= 0) {
        distance = 0;
        apply(false);
        return;
      }
      if (delta === 0) return;
      if (delta < 0 && compactNow) {
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (y >= maxY) {
          distance = 0;
          return;
        }
      }
      if (distance !== 0 && Math.sign(distance) !== Math.sign(delta)) distance = 0;
      distance += delta;
      if (distance >= SCROLL_DIRECTION_THRESHOLD) {
        distance = 0;
        apply(true);
      } else if (distance <= -SCROLL_DIRECTION_THRESHOLD) {
        distance = 0;
        apply(false);
      }
    };

    const onViewportChange = () => {
      distance = 0;
      lastY = Math.max(0, window.scrollY || 0);
      if (!mobile.matches) apply(false);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", onViewportChange);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mobile.removeEventListener("change", onViewportChange);
    };
  }, []);

  useEffect(() => () => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
  }, []);

  const handleSelect = (item: DockItem, index: number) => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
    const targetPathname = new URL(item.href, window.location.href).pathname;
    setHash(item.sectionHash ?? "");
    setIntent({ index, sourcePathname: pathname, targetPathname });
    intentTimer.current = setTimeout(() => setIntent(null), 1500);
  };

  return (
    <div
      className="fixed inset-x-0 z-50 flex justify-center px-2"
      style={{
        bottom: "max(0.9rem, env(safe-area-inset-bottom))",
        left: "env(safe-area-inset-left, 0px)",
        right: "env(safe-area-inset-right, 0px)",
      }}
    >
      <nav
        aria-label="Primary"
        data-dock="liquid"
        data-compact={compact ? "true" : "false"}
        data-active={activeIndex >= 0 ? "true" : "false"}
        data-active-index={activeIndex}
        className="flex origin-bottom items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={compact ? { transform: `scale(${DOCK_MOBILE_COMPACT_SCALE})` } : undefined}
      >
        <div
          data-glass-host
          className="relative isolate inline-flex select-none items-center gap-1 rounded-full bg-[#252627] p-1"
          onContextMenu={(event) => event.preventDefault()}
        >
          {lensReady ? <GlassLens value={activeIndex >= 0 ? String(activeIndex) : null} orientation="horizontal" /> : null}
          {dockItems.map((item, index) => {
            const selected = index === activeIndex;
            return (
              <Link
                key={item.label}
                href={item.href}
                data-glass-option
                prefetch
                draggable={false}
                aria-label={item.label}
                aria-current={selected ? (item.sectionHash ? "location" : "page") : undefined}
                title={item.label}
                onClick={() => handleSelect(item, index)}
                onPointerEnter={() => router.prefetch(item.href)}
                onFocus={() => router.prefetch(item.href)}
                className={`relative inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap outline-none select-none transition-colors duration-200 [[data-glass-moving]_&]:transition-none [&_svg]:size-4 [&_svg]:shrink-0 max-[520px]:h-12 max-[520px]:min-w-[clamp(3.25rem,17vw,4.35rem)] max-[520px]:flex-col max-[520px]:gap-0.5 max-[520px]:px-[clamp(0.55rem,calc(6.4vw_-_0.7rem),0.95rem)] max-[520px]:text-[11px] max-[520px]:leading-none max-[520px]:[&_svg]:size-[18px] ${
                  selected
                    ? "text-white [[data-glass-traveling]_&]:text-neutral-400"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                {selected ? (
                  <span
                    data-glass-highlight
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-neutral-700 [[data-glass-moving]_&]:opacity-0"
                  />
                ) : null}
                <span className="relative z-20 flex">
                  <DockGlyph name={item.glyph} />
                </span>
                <span className="relative z-20">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            aria-label="Switch to light theme"
            aria-disabled="true"
            title="Light theme switching will be enabled later"
            className="relative z-20 grid size-10 cursor-default place-items-center rounded-full text-neutral-400 transition-colors duration-200 hover:text-white max-[520px]:h-12 max-[520px]:w-8"
            data-theme-toggle="dark"
            onClick={(event) => event.preventDefault()}
          >
            <Sun aria-hidden="true" className="size-4" strokeWidth={1.8} />
            <span className="sr-only">Theme switching is not enabled yet.</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
