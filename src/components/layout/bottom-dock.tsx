"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { dockItems, type DockItem } from "@/config/navigation";
import { DockGlyph } from "@/components/layout/dock-glyph";
import { LiquidGlassEngine } from "@/components/layout/liquid-glass-engine";

function isCurrent(item: DockItem, pathname: string, hash: string) {
  if (item.sectionHash) return pathname === "/" && hash === item.sectionHash;
  if (item.currentPath === "/") return pathname === "/" && hash !== "#contact";
  return item.currentPath === pathname;
}

export function BottomDock() {
  const pathname = usePathname();
  const [hash, setHash] = useState("");
  const routeIndex = dockItems.findIndex((item) => isCurrent(item, pathname, hash));
  const [intent, setIntent] = useState<{ index: number; sourcePathname: string; targetPathname: string } | null>(null);
  const activeIndex = intent && (pathname === intent.sourcePathname || pathname === intent.targetPathname)
    ? intent.index
    : routeIndex;
  const [effect, setEffect] = useState({ index: -1, token: 0 });

  const navRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLSpanElement>(null);
  const cursorLinesRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const iconRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const engineRef = useRef<LiquidGlassEngine | null>(null);
  const measureRef = useRef<() => void>(() => undefined);
  const activeIndexRef = useRef(activeIndex);
  const rippleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  useLayoutEffect(() => {
    const nav = navRef.current;
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    if (!nav || !canvas || !fallback) return;

    const engine = new LiquidGlassEngine(nav, canvas, fallback);
    engineRef.current = engine;
    measureRef.current = () => {
      engine.measureActive(nav, itemRefs.current[activeIndexRef.current] ?? null);
    };
    measureRef.current();

    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => measureRef.current());
    resizeObserver?.observe(nav);
    for (const item of itemRefs.current) if (item) resizeObserver?.observe(item);

    return () => {
      resizeObserver?.disconnect();
      if (rippleTimer.current) clearTimeout(rippleTimer.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    activeIndexRef.current = activeIndex;
    measureRef.current();
  }, [activeIndex]);

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || !navRef.current || !cursorLinesRef.current) return;
    const nav = navRef.current;
    const lines = cursorLinesRef.current;
    const lineWidth = 132;
    const x = Math.max(0, Math.min(nav.clientWidth - lineWidth, event.clientX - nav.getBoundingClientRect().left - lineWidth / 2));
    lines.style.transform = `translate3d(${x}px,0,0)`;
    if (lines.dataset.visible !== "true") lines.dataset.visible = "true";
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (cursorLinesRef.current) cursorLinesRef.current.dataset.visible = "false";
  }, []);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!navRef.current || !engineRef.current) return;
    engineRef.current.rippleAt(event.clientX, event.clientY, navRef.current.getBoundingClientRect(), 0.8);
  }, []);

  const handleSelect = useCallback((item: DockItem, index: number) => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
    const targetPathname = new URL(item.href, window.location.href).pathname;
    setHash(item.sectionHash ?? "");
    setIntent({ index, sourcePathname: pathname, targetPathname });
    intentTimer.current = setTimeout(() => setIntent(null), 1500);
    setEffect((current) => ({ index, token: current.token + 1 }));

    const icon = iconRefs.current[index];
    const engine = engineRef.current;
    if (!icon || !engine) return;

    if (rippleTimer.current) clearTimeout(rippleTimer.current);
    if (item.effect === "drop") {
      rippleTimer.current = setTimeout(() => engine.rippleAtElement(icon, 1.4), 430);
    }
  }, [pathname]);

  return (
    <div
      className="fixed inset-x-0 z-50 flex justify-center px-2"
      style={{ bottom: "max(0.9rem, env(safe-area-inset-bottom))" }}
    >
      <nav
        ref={navRef}
        aria-label="Primary"
        className="liquid-nav"
        data-tone="dark"
        data-active={activeIndex >= 0 ? "true" : "false"}
        data-gl="off"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
      >
        <span className="liquid-glass" aria-hidden="true" />
        <canvas ref={canvasRef} className="liquid-water" aria-hidden="true" />
        <span ref={fallbackRef} className="liquid-drop" aria-hidden="true" />
        <span ref={cursorLinesRef} className="liquid-cursor-lines" data-visible="false" aria-hidden="true" />

        {dockItems.map((item, index) => {
          const current = index === activeIndex;
          const clickedEffect = effect.index === index ? item.effect : undefined;
          return (
            <Link
              key={item.label}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              href={item.href}
              aria-label={item.label}
              aria-current={current ? (item.sectionHash ? "location" : "page") : undefined}
              title={item.label}
              onClick={() => handleSelect(item, index)}
              className="liquid-item"
              data-liquid-item={index}
            >
              <span
                key={clickedEffect ? effect.token : "idle"}
                ref={(node) => {
                  iconRefs.current[index] = node;
                }}
                className="liquid-icon"
                data-fx={clickedEffect}
              >
                <DockGlyph name={item.glyph} />
              </span>
              <span className="liquid-label">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          aria-label="Switch to light theme"
          aria-disabled="true"
          title="Light theme switching will be enabled later"
          className="liquid-theme"
          data-theme-toggle="dark"
          onClick={(event) => event.preventDefault()}
        >
          <span className="liquid-theme-track" aria-hidden="true">
            <Sun className="liquid-theme-sun" strokeWidth={1.8} />
            <span className="liquid-theme-knob">
              <Moon className="liquid-theme-moon" fill="currentColor" strokeWidth={0} />
            </span>
          </span>
          <span className="sr-only">Theme switching is not enabled yet.</span>
        </button>
      </nav>
    </div>
  );
}
