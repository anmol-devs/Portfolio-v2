"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { dockItems, type DockItem } from "@/config/navigation";
import { DockGlyph } from "@/components/layout/dock-glyph";
import { LensRefraction } from "@/components/layout/lens-refraction";
import { LiquidGlassEngine } from "@/components/layout/liquid-glass-engine";

function isCurrent(item: DockItem, pathname: string, hash: string) {
  if (item.sectionHash) return pathname === "/" && hash === item.sectionHash;
  if (item.currentPath === "/") return pathname === "/";
  return item.currentPath === pathname;
}

const DRAG_THRESHOLD = 6;

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  moved: boolean;
  index: number;
};

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const [hash, setHash] = useState("");
  const [intent, setIntent] = useState<{ index: number; sourcePathname: string; targetPathname: string } | null>(null);
  const [previewIndex, setPreviewIndex] = useState(-1);
  const [dragging, setDragging] = useState(false);
  const [pressed, setPressed] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLSpanElement>(null);
  const refractionRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const engineRef = useRef<LiquidGlassEngine | null>(null);
  const measureRef = useRef<() => void>(() => undefined);
  const activeIndexRef = useRef(-1);
  const previewIndexRef = useRef(-1);
  const draggingRef = useRef(false);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const intentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const routeIndex = dockItems.findIndex((item) => isCurrent(item, pathname, hash));
  const activeIndex = intent && (pathname === intent.sourcePathname || pathname === intent.targetPathname)
    ? intent.index
    : routeIndex;
  const showLens = activeIndex >= 0 || previewIndex >= 0;
  const highlightIndex = previewIndex >= 0 ? previewIndex : activeIndex;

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

  useLayoutEffect(() => {
    const nav = navRef.current;
    const canvas = canvasRef.current;
    const fallback = fallbackRef.current;
    if (!nav || !canvas || !fallback) return;

    const engine = new LiquidGlassEngine(nav, canvas, fallback, refractionRef.current);
    engineRef.current = engine;
    if (reduceMotion) nav.dataset.gl = "off";

    const measure = () => {
      engine.measureActive(nav, itemRefs.current[activeIndexRef.current] ?? null);
    };
    measureRef.current = measure;
    measure();

    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => measure());
    resizeObserver?.observe(nav);
    for (const item of itemRefs.current) if (item) resizeObserver?.observe(item);

    return () => {
      resizeObserver?.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, [reduceMotion]);

  useLayoutEffect(() => {
    activeIndexRef.current = activeIndex;
    if (!draggingRef.current && previewIndexRef.current < 0) measureRef.current();
  }, [activeIndex]);

  useEffect(() => () => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
  }, []);

  const setPreview = useCallback((index: number) => {
    if (draggingRef.current || previewIndexRef.current === index) return;
    previewIndexRef.current = index;
    setPreviewIndex(index);
    const nav = navRef.current;
    const engine = engineRef.current;
    if (!nav || !engine) return;
    if (index >= 0) engine.measureActive(nav, itemRefs.current[index] ?? null);
    else measureRef.current();
  }, []);

  const nearestIndex = useCallback((clientX: number) => {
    let nearest = -1;
    let distance = Number.POSITIVE_INFINITY;
    itemRefs.current.forEach((item, index) => {
      if (!item) return;
      const rect = item.getBoundingClientRect();
      const next = Math.abs(clientX - (rect.left + rect.width / 2));
      if (next < distance) {
        distance = next;
        nearest = index;
      }
    });
    return nearest;
  }, []);

  const handleSelect = useCallback((item: DockItem, index: number) => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
    const targetPathname = new URL(item.href, window.location.href).pathname;
    setHash(item.sectionHash ?? "");
    setIntent({ index, sourcePathname: pathname, targetPathname });
    intentTimer.current = setTimeout(() => setIntent(null), 1500);
    previewIndexRef.current = -1;
    setPreviewIndex(-1);
  }, [pathname]);

  const onDragMove = useCallback((event: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) <= Math.abs(dy)) return;
      drag.moved = true;
      const nav = navRef.current;
      const engine = engineRef.current;
      if (nav && engine) {
        draggingRef.current = true;
        setDragging(true);
        nav.dataset.dragging = "true";
        engine.beginDrag(event.clientX, nav.getBoundingClientRect());
      }
    }

    if (!draggingRef.current) return;
    event.preventDefault();
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityX = ((event.clientX - drag.lastX) / dt) * 1000;
    drag.lastX = event.clientX;
    drag.lastTime = now;
    engineRef.current?.dragTo(event.clientX, drag.velocityX);

    const nearest = nearestIndex(event.clientX);
    if (nearest >= 0 && nearest !== previewIndexRef.current) {
      previewIndexRef.current = nearest;
      setPreviewIndex(nearest);
    }
  }, [nearestIndex]);

  const onDragEnd = useCallback((event: PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    setPressed(false);

    if (!drag.moved) return;

    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);

    const nav = navRef.current;
    const engine = engineRef.current;
    const nearest = nearestIndex(event.clientX);
    if (nav && engine && nearest >= 0) {
      const item = dockItems[nearest];
      const itemEl = itemRefs.current[nearest];
      if (itemEl) {
        engine.measureActive(nav, itemEl);
        engine.releaseToItem(itemEl, drag.velocityX);
      }
      if (nearest !== activeIndexRef.current) {
        handleSelect(item, nearest);
        router.push(item.href);
      }
    } else {
      measureRef.current();
    }

    if (nav) delete nav.dataset.dragging;
    draggingRef.current = false;
    setDragging(false);
    previewIndexRef.current = -1;
    setPreviewIndex(-1);
  }, [handleSelect, nearestIndex, router]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest(".liquid-theme")) return;
    const item = target.closest<HTMLElement>(".liquid-item");
    const nav = navRef.current;
    if (!item || !nav) return;
    const index = Number(item.dataset.liquidItem);
    if (!Number.isInteger(index)) return;

    if (dragRef.current) return;

    const now = performance.now();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: now,
      velocityX: 0,
      moved: false,
      index,
    };
    setPressed(true);
    if (!reduceMotion) engineRef.current?.rippleAt(event.clientX, event.clientY, nav.getBoundingClientRect(), 0.65);
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragEnd);
    window.addEventListener("pointercancel", onDragEnd);
  }, [onDragEnd, onDragMove, reduceMotion]);

  useEffect(() => () => {
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragEnd);
    window.removeEventListener("pointercancel", onDragEnd);
  }, [onDragEnd, onDragMove]);

  return (
    <div
      className="fixed inset-x-0 z-50 flex justify-center px-3"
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
        data-active={showLens ? "true" : "false"}
        data-active-index={activeIndex}
        data-previewing={previewIndex >= 0 ? "true" : "false"}
        data-dragging={dragging ? "true" : "false"}
        data-pressed={pressed ? "true" : "false"}
        data-dock="liquid"
        onPointerDown={onPointerDown}
        onPointerLeave={() => {
          if (!draggingRef.current) setPreview(-1);
        }}
      >
        <span className="liquid-glass" aria-hidden="true" />
        <LensRefraction elementRef={refractionRef} />
        <canvas ref={canvasRef} className="liquid-water" aria-hidden="true" />
        <span ref={fallbackRef} className="liquid-drop" aria-hidden="true" />

        {dockItems.map((item, index) => {
          const current = index === activeIndex;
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
              onClick={(event) => {
                if (suppressClickRef.current) {
                  event.preventDefault();
                  return;
                }
                handleSelect(item, index);
              }}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && !draggingRef.current) setPreview(index);
              }}
              className="liquid-item"
              data-liquid-item={index}
              data-preview={previewIndex === index ? "true" : undefined}
            >
              {index === highlightIndex ? (
                <motion.span
                  layoutId="liquid-dock-highlight"
                  aria-hidden="true"
                  className="liquid-highlight"
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 38, mass: 0.55 }}
                />
              ) : null}
              <span className="liquid-icon">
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
