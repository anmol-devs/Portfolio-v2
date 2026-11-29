"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const ROTATION_INTERVAL_MS = 2_000;

export function RotatingRole({ roles }: { roles: readonly string[] }) {
  const [index, setIndex] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const containerRef = useRef<HTMLSpanElement>(null);
  const cleanRoles = [...new Set(roles.map((role) => role.trim()).filter(Boolean))];

  useEffect(() => {
    const element = containerRef.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry?.isIntersecting ?? false),
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const syncVisibility = () => setIsPageVisible(document.visibilityState === "visible");
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => document.removeEventListener("visibilitychange", syncVisibility);
  }, []);

  useEffect(() => {
    if (cleanRoles.length < 2 || !isInView || !isPageVisible) return;

    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % cleanRoles.length);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [cleanRoles.length, isInView, isPageVisible]);

  const currentRole = cleanRoles[index % Math.max(cleanRoles.length, 1)] ?? roles[0] ?? "";
  const longestRole = cleanRoles.reduce((longest, role) => (role.length > longest.length ? role : longest), "");

  if (!currentRole) return null;

  return (
    <span ref={containerRef} aria-hidden="true" className="relative inline-grid h-[1.45em] align-bottom">
      <span className="invisible col-start-1 row-start-1 whitespace-nowrap">{longestRole}</span>
      <AnimatePresence initial={false}>
        <motion.span
          key={`${currentRole}-${index}`}
          className="absolute inset-0 flex items-center whitespace-nowrap text-ink"
          initial={{ opacity: 0, y: 5, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -5, filter: "blur(4px)" }}
          transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        >
          {currentRole}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
