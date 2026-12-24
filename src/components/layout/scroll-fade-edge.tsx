"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { DOCK_SCALE_CHANGE_EVENT, DOCK_SCALE_TRACK_MS } from "@/lib/dock-scale";
import { bottomScrollFade } from "@/lib/scroll-fade";

const DOCK_SELECTOR = 'nav[data-dock="liquid"]';
const SETTLE_MS = 200;
const SETTLE_EASE = { x1: 0.23, y1: 1, x2: 0.32, y2: 1 };

function cubicBezier(progress: number, x1: number, y1: number, x2: number, y2: number) {
  const sample = (t: number, a1: number, a2: number) => {
    const inverse = 1 - t;
    return 3 * inverse * inverse * t * a1 + 3 * inverse * t * t * a2 + t * t * t;
  };
  let low = 0;
  let high = 1;
  for (let index = 0; index < 14; index += 1) {
    const middle = (low + high) / 2;
    if (sample(middle, x1, x2) < progress) low = middle;
    else high = middle;
  }
  return sample((low + high) / 2, y1, y2);
}

export function ScrollFadeEdge() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let bandHeight = 0;
    let currentAmount = 0;
    let settleFrame = 0;
    let settleFrom = 0;
    let settleStart = 0;
    let bandSyncFrame = 0;
    let bandSyncUntil = 0;
    let initialized = false;

    const readBandHeight = () => {
      const dock = document.querySelector<HTMLElement>(DOCK_SELECTOR);
      if (!dock) return 0;
      const top = dock.getBoundingClientRect().top;
      return Math.max(0, window.innerHeight - Math.min(window.innerHeight, top));
    };

    const applyAmount = (amount: number) => {
      const active = bandHeight > 0.5 && amount > 0.001;
      overlay.style.setProperty("--scroll-fade-bottom", active ? amount.toFixed(4) : "0");
      if (active) overlay.dataset.active = "true";
      else delete overlay.dataset.active;
    };

    const cancelSettle = () => {
      if (settleFrame) window.cancelAnimationFrame(settleFrame);
      settleFrame = 0;
    };

    const writeAmount = (amount: number) => {
      currentAmount = amount;
      applyAmount(amount);
    };

    const settleTo = (next: number, animate: boolean) => {
      cancelSettle();
      if (!animate || reducedMotion.matches || Math.abs(next - currentAmount) <= 0.001) {
        writeAmount(next);
        return;
      }
      settleFrom = currentAmount;
      settleStart = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - settleStart) / SETTLE_MS);
        if (progress >= 1) {
          settleFrame = 0;
          writeAmount(next);
          return;
        }
        const eased = cubicBezier(
          progress,
          SETTLE_EASE.x1,
          SETTLE_EASE.y1,
          SETTLE_EASE.x2,
          SETTLE_EASE.y2,
        );
        writeAmount(settleFrom + (next - settleFrom) * eased);
        settleFrame = window.requestAnimationFrame(tick);
      };
      settleFrame = window.requestAnimationFrame(tick);
    };

    const updateAmount = (animate: boolean) => {
      const amount = bandHeight > 0.5
        ? bottomScrollFade({
            scrollY: window.scrollY,
            viewportHeight: window.innerHeight,
            scrollHeight: document.documentElement.scrollHeight,
            bandHeight,
          })
        : 0;
      settleTo(amount, animate);
    };

    const updateLayout = (animate: boolean) => {
      bandHeight = readBandHeight();
      overlay.style.setProperty("--scroll-fade-height", `${bandHeight}px`);
      updateAmount(animate);
    };

    const syncBandHeight = () => {
      bandSyncFrame = 0;
      const next = readBandHeight();
      if (Math.abs(next - bandHeight) > 0.01) {
        bandHeight = next;
        overlay.style.setProperty("--scroll-fade-height", `${bandHeight}px`);
        updateAmount(false);
      }
      if (performance.now() < bandSyncUntil) {
        bandSyncFrame = window.requestAnimationFrame(syncBandHeight);
      }
    };

    const onDockScaleChange = () => {
      bandSyncUntil = performance.now() + (reducedMotion.matches ? 0 : DOCK_SCALE_TRACK_MS);
      if (!bandSyncFrame) bandSyncFrame = window.requestAnimationFrame(syncBandHeight);
    };

    const onScroll = () => updateAmount(false);
    const onResize = () => updateLayout(initialized);

    updateLayout(false);
    initialized = true;

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);
    window.addEventListener(DOCK_SCALE_CHANGE_EVENT, onDockScaleChange);

    const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(document.body);
    const dock = document.querySelector(DOCK_SELECTOR);
    if (dock) resizeObserver?.observe(dock);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      window.removeEventListener(DOCK_SCALE_CHANGE_EVENT, onDockScaleChange);
      resizeObserver?.disconnect();
      cancelSettle();
      if (bandSyncFrame) window.cancelAnimationFrame(bandSyncFrame);
      overlay.style.removeProperty("--scroll-fade-bottom");
      overlay.style.removeProperty("--scroll-fade-height");
      delete overlay.dataset.active;
    };
  }, [pathname]);

  return (
    <div ref={overlayRef} aria-hidden="true" data-scroll-fade-edge className="scroll-fade-edge">
      <div aria-hidden="true" data-scroll-fade-blur className="scroll-fade-edge-blur" />
      <div aria-hidden="true" data-scroll-fade-tint className="scroll-fade-edge-tint" />
    </div>
  );
}
