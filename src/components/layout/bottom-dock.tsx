"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { dockItems, type DockItem } from "@/config/navigation";
import { DockGlyph } from "@/components/layout/dock-glyph";

function isCurrent(item: DockItem, pathname: string, hash: string) {
  if (item.sectionHash) return pathname === "/" && hash === item.sectionHash;
  if (item.currentPath === "/") return pathname === "/";
  return item.currentPath === pathname;
}

export function BottomDock() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion() ?? false;
  const [hash, setHash] = useState("");
  const [intent, setIntent] = useState<{ index: number; sourcePathname: string; targetPathname: string } | null>(null);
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
      className="fixed inset-x-0 z-50 flex justify-center px-3"
      style={{
        bottom: "max(0.9rem, env(safe-area-inset-bottom))",
        left: "env(safe-area-inset-left, 0px)",
        right: "env(safe-area-inset-right, 0px)",
      }}
    >
      <motion.nav
        aria-label="Primary"
        className="orbit-dock"
        data-tone="dark"
        data-active={activeIndex >= 0 ? "true" : "false"}
        data-dock="orbit"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30, mass: 0.72, delay: 0.08 }}
      >
        {dockItems.map((item, index) => {
          const current = index === activeIndex;
          return (
            <Link
              key={item.label}
              href={item.href}
              draggable={false}
              aria-label={item.label}
              aria-current={current ? (item.sectionHash ? "location" : "page") : undefined}
              title={item.label}
              onClick={() => handleSelect(item, index)}
              className="orbit-item"
              data-dock-item={index}
            >
              {current ? (
                <motion.span
                  layoutId="primary-orbit-active-disc"
                  className="orbit-active-disc"
                  aria-hidden="true"
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38, mass: 0.55 }}
                />
              ) : null}
              <span className="orbit-icon">
                <DockGlyph name={item.glyph} />
              </span>
              <span className="orbit-label" aria-hidden="true">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          aria-label="Switch to light theme"
          aria-disabled="true"
          title="Light theme switching will be enabled later"
          className="orbit-theme"
          data-theme-toggle="dark"
          onClick={(event) => event.preventDefault()}
        >
          <Sun aria-hidden="true" className="orbit-theme-icon" strokeWidth={1.8} />
          <span className="sr-only">Theme switching is not enabled yet.</span>
        </button>
      </motion.nav>
    </div>
  );
}
