"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Sun } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { dockItems, type DockItem } from "@/config/navigation";
import { DockGlyph } from "@/components/layout/dock-glyph";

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
  moved: boolean;
};

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const [hash, setHash] = useState("");
  const [intent, setIntent] = useState<{ index: number; sourcePathname: string; targetPathname: string } | null>(null);
  const [dragIndex, setDragIndex] = useState(-1);
  const [dragging, setDragging] = useState(false);
  const [pressed, setPressed] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const intentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const routeIndex = dockItems.findIndex((item) => isCurrent(item, pathname, hash));
  const activeIndex = intent && (pathname === intent.sourcePathname || pathname === intent.targetPathname)
    ? intent.index
    : routeIndex;
  const highlightIndex = dragIndex >= 0 ? dragIndex : activeIndex;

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

  const handleSelect = useCallback((item: DockItem, index: number) => {
    if (intentTimer.current) clearTimeout(intentTimer.current);
    const targetPathname = new URL(item.href, window.location.href).pathname;
    setHash(item.sectionHash ?? "");
    setIntent({ index, sourcePathname: pathname, targetPathname });
    intentTimer.current = setTimeout(() => setIntent(null), 1500);
  }, [pathname]);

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

  const endDrag = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    setPressed(false);
    setDragging(false);
    try {
      navRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // The pointer may already have been released.
    }

    if (!drag.moved) {
      setDragIndex(-1);
      return;
    }

    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
    const nearest = nearestIndex(event.clientX);
    setDragIndex(-1);
    if (nearest >= 0 && nearest !== activeIndex) {
      const item = dockItems[nearest];
      handleSelect(item, nearest);
      router.push(item.href);
    }
  }, [activeIndex, handleSelect, nearestIndex, router]);

  const cancelDrag = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    dragRef.current = null;
    setPressed(false);
    setDragging(false);
    setDragIndex(-1);
    try {
      navRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      // The pointer may already have been released.
    }
  }, []);

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || dragRef.current) return;
    const target = event.target as Element;
    if (target.closest(".liquid-dock-theme")) return;
    if (!target.closest(".liquid-dock-item")) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    setPressed(true);
  };

  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;

    if (!drag.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD || Math.abs(dx) <= Math.abs(dy)) return;
      drag.moved = true;
      setDragging(true);
      try {
        navRef.current?.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is a nicety; the shared handlers still work without it.
      }
    }

    event.preventDefault();
    const nearest = nearestIndex(event.clientX);
    if (nearest >= 0) setDragIndex(nearest);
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
      <nav
        ref={navRef}
        aria-label="Primary"
        data-dock="liquid"
        data-active={activeIndex >= 0 ? "true" : "false"}
        data-active-index={activeIndex}
        data-dragging={dragging ? "true" : "false"}
        data-pressed={pressed ? "true" : "false"}
        className="liquid-dock relative isolate"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
      >
        {dockItems.map((item, index) => {
          const current = index === activeIndex;
          const highlighted = index === highlightIndex;
          return (
            <Link
              key={item.label}
              ref={(node) => {
                itemRefs.current[index] = node;
              }}
              href={item.href}
              prefetch
              draggable={false}
              aria-label={item.label}
              aria-current={current ? (item.sectionHash ? "location" : "page") : undefined}
              data-highlighted={highlighted ? "true" : undefined}
              data-liquid-item={index}
              title={item.label}
              onClick={(event) => {
                if (suppressClickRef.current) {
                  event.preventDefault();
                  return;
                }
                handleSelect(item, index);
              }}
              onPointerEnter={() => router.prefetch(item.href)}
              onFocus={() => router.prefetch(item.href)}
              className="liquid-dock-item"
            >
              {highlighted ? (
                <motion.span
                  layoutId="liquid-dock-highlight"
                  aria-hidden="true"
                  className="liquid-dock-highlight"
                  transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 38, mass: 0.5 }}
                />
              ) : null}
              <span className="liquid-dock-icon">
                <DockGlyph name={item.glyph} />
              </span>
              <span className="liquid-dock-label">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          aria-label="Switch to light theme"
          aria-disabled="true"
          title="Light theme switching will be enabled later"
          className="liquid-dock-theme"
          data-theme-toggle="dark"
          onClick={(event) => event.preventDefault()}
        >
          <Sun aria-hidden="true" className="liquid-dock-theme-icon" strokeWidth={1.8} />
          <span className="sr-only">Theme switching is not enabled yet.</span>
        </button>
      </nav>
    </div>
  );
}
