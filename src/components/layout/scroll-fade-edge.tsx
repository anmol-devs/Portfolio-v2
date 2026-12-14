"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { bottomScrollFade } from "@/lib/scroll-fade";

const DOCK_SELECTOR = 'nav[data-dock="liquid"]';
const SETTLE_MS = 200;
const SETTLE_EASE = "cubic-bezier(0.23, 1, 0.32, 1)";

export function ScrollFadeEdge() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let bandHeight = 0;
    let settleTimer = 0;
    let hideTimer = 0;
    let initialized = false;

    const readBandHeight = () => {
      const dock = document.querySelector<HTMLElement>(DOCK_SELECTOR);
      if (!dock) return 0;
      const top = dock.getBoundingClientRect().top;
      return Math.max(0, window.innerHeight - Math.min(window.innerHeight, top));
    };

    const writeAmount = (amount: number, animate: boolean) => {
      if (settleTimer) window.clearTimeout(settleTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      const canAnimate = animate && !reducedMotion.matches;
      const active = bandHeight > 0.5 && amount > 0.001;

      if (canAnimate) {
        overlay.style.transition = `opacity ${SETTLE_MS}ms ${SETTLE_EASE}`;
        settleTimer = window.setTimeout(() => {
          overlay.style.transition = "none";
        }, SETTLE_MS + 40);
      } else {
        overlay.style.transition = "none";
      }

      overlay.style.setProperty("--scroll-fade-bottom", active ? amount.toFixed(4) : "0");
      if (active) {
        overlay.dataset.active = "true";
      } else if (canAnimate) {
        hideTimer = window.setTimeout(() => {
          delete overlay.dataset.active;
        }, SETTLE_MS + 40);
      } else {
        delete overlay.dataset.active;
      }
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
      writeAmount(amount, animate);
    };

    const updateLayout = (animate: boolean) => {
      bandHeight = readBandHeight();
      overlay.style.setProperty("--scroll-fade-height", `${bandHeight}px`);
      overlay.style.setProperty("--scroll-fade-bottom-offset", `${bandHeight}px`);
      updateAmount(animate);
    };

    const onScroll = () => updateAmount(false);
    const onResize = () => updateLayout(initialized);

    updateLayout(false);
    initialized = true;

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.visualViewport?.addEventListener("resize", onResize);

    const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(document.body);
    const dock = document.querySelector(DOCK_SELECTOR);
    if (dock) resizeObserver?.observe(dock);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.visualViewport?.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      if (settleTimer) window.clearTimeout(settleTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
      overlay.style.transition = "none";
      overlay.style.removeProperty("--scroll-fade-bottom");
      overlay.style.removeProperty("--scroll-fade-height");
      overlay.style.removeProperty("--scroll-fade-bottom-offset");
      delete overlay.dataset.active;
    };
  }, [pathname]);

  return <div ref={overlayRef} aria-hidden="true" data-scroll-fade-edge className="scroll-fade-edge" />;
}
