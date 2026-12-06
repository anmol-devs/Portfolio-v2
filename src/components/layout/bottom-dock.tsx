"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { dockItems, type DockItem } from "@/config/navigation";
import { DockGlyph } from "@/components/layout/dock-glyph";
import { LiquidGlassEngine } from "@/components/layout/liquid-glass-engine";
import { LensRefraction } from "@/components/layout/lens-refraction";

function isCurrent(item: DockItem, pathname: string, hash: string) {
  if (item.sectionHash) return pathname === "/" && hash === item.sectionHash;
  if (item.currentPath === "/") return pathname === "/";
  return item.currentPath === pathname;
}

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const [hash, setHash] = useState("");
  const [pressed, setPressed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const routeIndex = dockItems.findIndex((item) => isCurrent(item, pathname, hash));
  const [intent, setIntent] = useState<{ index: number; sourcePathname: string; targetPathname: string } | null>(null);
  const activeIndex = intent && (pathname === intent.sourcePathname || pathname === intent.targetPathname)
    ? intent.index
    : routeIndex;
  const [effect, setEffect] = useState({ index: -1, token: 0 });

  const navRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLSpanElement>(null);
  const refractionRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const iconRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const engineRef = useRef<LiquidGlassEngine | null>(null);
  const measureRef = useRef<() => void>(() => undefined);
  const activeIndexRef = useRef(activeIndex);
  const rippleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressClick = useRef(false);
  const pointerRects = useRef<{ nav: DOMRect; items: number[] } | null>(null);
  const previewIndexRef = useRef<number | null>(null);
  const pressRef = useRef<{
    pointerId: number;
    index: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
    held: boolean;
    dragging: boolean;
  } | null>(null);

  const measurePointerRects = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const centers = itemRefs.current.map((item) => {
      if (!item) return Number.NaN;
      const rect = item.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
    pointerRects.current = { nav: nav.getBoundingClientRect(), items: centers };
  }, []);

  const updatePreview = useCallback((next: number | null) => {
    if (previewIndexRef.current === next) return;
    previewIndexRef.current = next;
    setPreviewIndex(next);
  }, []);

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
    if (holdTimer.current) clearTimeout(holdTimer.current);
  }, []);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    if (!nav || !canvas || !fallback) return;

    const engine = new LiquidGlassEngine(nav, canvas, fallback, refractionRef.current);
    engineRef.current = engine;
    measureRef.current = () => {
      engine.measureActive(nav, itemRefs.current[activeIndexRef.current] ?? null);
    };
    measureRef.current();

    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(() => {
          measureRef.current();
          measurePointerRects();
        });
    resizeObserver?.observe(nav);
    for (const item of itemRefs.current) if (item) resizeObserver?.observe(item);

    return () => {
      resizeObserver?.disconnect();
      if (rippleTimer.current) clearTimeout(rippleTimer.current);
      engine.destroy();
      engineRef.current = null;
    };
  }, [measurePointerRects]);

  useLayoutEffect(() => {
    activeIndexRef.current = activeIndex;
    measureRef.current();
  }, [activeIndex]);

  const findNearestIndex = useCallback((clientX: number) => {
    const centers = pointerRects.current?.items;
    if (centers && centers.length === itemRefs.current.length && centers.every(Number.isFinite)) {
      let nearest = -1;
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (let index = 0; index < centers.length; index += 1) {
        const distance = Math.abs(clientX - centers[index]);
        if (distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      }
      return nearest;
    }

    measurePointerRects();
    let nearest = -1;
    let nearestDistance = Number.POSITIVE_INFINITY;
    for (let index = 0; index < itemRefs.current.length; index += 1) {
      const item = itemRefs.current[index];
      if (!item) continue;
      const bounds = item.getBoundingClientRect();
      const distance = Math.abs(clientX - (bounds.left + bounds.width / 2));
      if (distance < nearestDistance) {
        nearest = index;
        nearestDistance = distance;
      }
    }
    return nearest;
  }, [measurePointerRects]);

  const handlePointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const nav = navRef.current;
    if (!nav) return;

    const press = pressRef.current;
    if (!press || press.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - press.startX;
    const deltaY = event.clientY - press.startY;
    const moved = Math.hypot(deltaX, deltaY);
    if (!press.held && moved > 8) {
      if (holdTimer.current) clearTimeout(holdTimer.current);
      press.held = true;
      press.dragging = true;
      suppressClick.current = true;
      setDragging(true);
      nav.setPointerCapture(event.pointerId);
      engineRef.current?.beginDrag(event.clientX, pointerRects.current?.nav ?? nav.getBoundingClientRect());
    }

    if (!press.held) return;

    if (!press.dragging) {
      if (moved < 6) return;
      press.dragging = true;
      suppressClick.current = true;
      setDragging(true);
      engineRef.current?.beginDrag(event.clientX, pointerRects.current?.nav ?? nav.getBoundingClientRect());
    }

    const now = performance.now();
    const elapsed = Math.max(1, now - press.lastTime);
    const velocity = ((event.clientX - press.lastX) / elapsed) * 1000;
    press.lastX = event.clientX;
    press.lastTime = now;
    press.velocityX = velocity;
    engineRef.current?.dragTo(event.clientX, velocity);
    const nextIndex = findNearestIndex(event.clientX);
    if (nextIndex >= 0) updatePreview(nextIndex);
    if (press.dragging) event.preventDefault();
  }, [findNearestIndex, updatePreview]);

  const handlePointerLeave = useCallback(() => {
    const press = pressRef.current;
    if (press && !press.held) {
      if (holdTimer.current) {
        clearTimeout(holdTimer.current);
        holdTimer.current = null;
      }
      setPressed(false);
      updatePreview(null);
      pressRef.current = null;
    }
  }, [updatePreview]);

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as Element | null)?.closest(".liquid-theme")) return;
    const nav = navRef.current;
    const engine = engineRef.current;
    if (!nav || !engine) return;

    measurePointerRects();
    const index = findNearestIndex(event.clientX);
    if (index < 0) return;
    const item = itemRefs.current[index];
    if (item) engine.targetItem(item);

    setPressed(true);
    updatePreview(index);
    pressRef.current = {
      pointerId: event.pointerId,
      index,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      held: false,
      dragging: false,
    };
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      const press = pressRef.current;
      if (!press || press.pointerId !== event.pointerId) return;
      press.held = true;
      nav.setPointerCapture(event.pointerId);
      engine.setHeld(true);
    }, 150);

    engine.rippleAt(event.clientX, event.clientY, nav.getBoundingClientRect(), 0.8);
  }, [findNearestIndex, measurePointerRects, updatePreview]);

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

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const nav = navRef.current;
    const engine = engineRef.current;
    const press = pressRef.current;
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (!press || press.pointerId !== event.pointerId) return;

    const releaseX = press.dragging ? press.lastX : event.clientX;
    const targetIndex = findNearestIndex(releaseX);
    const nearestIndex = targetIndex >= 0 ? targetIndex : press.index;
    const releaseVelocity = performance.now() - press.lastTime > 100 ? 0 : press.velocityX;
    const flingDirection = releaseVelocity > 500 ? 1 : releaseVelocity < -500 ? -1 : 0;
    const crossed = nearestIndex !== press.index;
    const finalIndex = crossed
      ? nearestIndex
      : Math.max(0, Math.min(dockItems.length - 1, nearestIndex + flingDirection));
    const item = itemRefs.current[finalIndex];
    const wasHeld = press.held;

    if (wasHeld) {
      suppressClick.current = true;
      if (item && engine) engine.releaseToItem(item, releaseVelocity);
      if (finalIndex !== activeIndex) {
        const targetItem = dockItems[finalIndex];
        if (targetItem) {
          handleSelect(targetItem, finalIndex);
          router.push(targetItem.href);
        }
      }
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 120);
    }

    setPressed(false);
    setDragging(false);
    updatePreview(null);
    pressRef.current = null;
    if (nav?.hasPointerCapture(event.pointerId)) nav.releasePointerCapture(event.pointerId);
  }, [activeIndex, findNearestIndex, handleSelect, router, updatePreview]);

  const handlePointerCancel = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const nav = navRef.current;
    const engine = engineRef.current;
    const press = pressRef.current;
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (!press || press.pointerId !== event.pointerId) return;

    const item = itemRefs.current[press.index];
    if (item && engine) engine.releaseToItem(item, 0);
    setPressed(false);
    setDragging(false);
    updatePreview(null);
    pressRef.current = null;
    if (nav?.hasPointerCapture(event.pointerId)) nav.releasePointerCapture(event.pointerId);
  }, [updatePreview]);

  const handleClickCapture = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    if (!suppressClick.current) return;
    event.preventDefault();
    event.stopPropagation();
  }, []);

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
        ref={navRef}
        aria-label="Primary"
        className="liquid-nav"
        data-tone="dark"
        data-active={activeIndex >= 0 ? "true" : "false"}
        data-gl="off"
        data-pressed={pressed ? "true" : "false"}
        data-dragging={dragging ? "true" : "false"}
        data-previewing={previewIndex !== null ? "true" : "false"}
        onClickCapture={handleClickCapture}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
      >
        <span className="liquid-glass" aria-hidden="true" />
        <LensRefraction elementRef={refractionRef} />
        <canvas ref={canvasRef} className="liquid-water" aria-hidden="true" />
        <span ref={fallbackRef} className="liquid-drop" aria-hidden="true" />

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
              draggable={false}
              aria-label={item.label}
              aria-current={current ? (item.sectionHash ? "location" : "page") : undefined}
              title={item.label}
              onClick={() => handleSelect(item, index)}
              className="liquid-item"
              data-liquid-item={index}
              data-preview={previewIndex === index ? "true" : undefined}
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
