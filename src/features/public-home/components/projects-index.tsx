"use client";

import Image from "next/image";
import Link from "next/link";
import { FolderKanban } from "lucide-react";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import type { ProjectView } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

const IMAGE_WIDTH = 320;
const IMAGE_HEIGHT = 200;
const VIEWPORT_PADDING = 16;
const MAX_TILT = 10;
const POINTER_SPRING = { stiffness: 160, damping: 22, mass: 0.5 } as const;
const TILT_SPRING = { stiffness: 200, damping: 25 } as const;
const CARD_TRANSITION = { type: "spring", stiffness: 300, damping: 26 } as const;
const TITLE_TRANSITION = { type: "spring", stiffness: 400, damping: 30 } as const;
const IMAGE_EASE = [0.23, 1, 0.32, 1] as const;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return reduced;
}

function clampPreviewX(localX: number, rect: DOMRect, scale: number) {
  if (typeof window === "undefined") return localX;
  const min = (VIEWPORT_PADDING - rect.left) / scale + IMAGE_WIDTH / 2;
  const max = (window.innerWidth - VIEWPORT_PADDING - rect.left) / scale - IMAGE_WIDTH / 2;
  return max >= min ? Math.min(max, Math.max(min, localX)) : (min + max) / 2;
}

function ProjectStatus({ status }: { status: ProjectView["status"] }) {
  const live = status === "Live";
  return (
    <span className={cn("inline-flex items-center gap-2 text-[0.68rem] font-medium uppercase tracking-[0.12em]", live ? "text-success" : "text-red-300")}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", live ? "bg-success" : "bg-red-400")} />
      {status}
    </span>
  );
}

export function ProjectIndex({ projects, title }: { projects: readonly ProjectView[]; title: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const previewActiveRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const reduceMotion = usePrefersReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, POINTER_SPRING);
  const smoothY = useSpring(pointerY, POINTER_SPRING);
  const velocityX = useVelocity(smoothX);
  const tiltTarget = useTransform(velocityX, [-1500, 0, 1500], [-MAX_TILT, 0, MAX_TILT], { clamp: true });
  const tilt = useSpring(tiltTarget, TILT_SPRING);
  const activeProject = activeIndex === null ? null : projects[activeIndex] ?? null;

  const localPoint = (clientX: number, clientY: number) => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return null;
    const rect = wrapper.getBoundingClientRect();
    const scale = rect.width / (wrapper.offsetWidth || rect.width || 1) || 1;
    return {
      rect,
      scale,
      x: clampPreviewX((clientX - rect.left) / scale, rect, scale),
      y: (clientY - rect.top) / scale,
    };
  };

  const movePointer = (clientX: number, clientY: number) => {
    const point = localPoint(clientX, clientY);
    if (!point) return;
    pointerX.set(point.x);
    pointerY.set(point.y);
    if (!previewActiveRef.current || reduceMotion) {
      smoothX.jump(point.x);
      smoothY.jump(point.y);
    }
  };

  const showPreview = (index: number, event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse") return;
    movePointer(event.clientX, event.clientY);
    previewActiveRef.current = true;
    setActiveIndex(index);
  };

  const hidePreview = () => {
    previewActiveRef.current = false;
    setActiveIndex(null);
  };

  const showFocusedPreview = (index: number, event: React.FocusEvent<HTMLAnchorElement>) => {
    if (!event.currentTarget.matches(":focus-visible")) return;
    const wrapper = wrapperRef.current;
    const label = event.currentTarget.querySelector<HTMLElement>("[data-project-label]") ?? event.currentTarget;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const scale = rect.width / (wrapper.offsetWidth || rect.width || 1) || 1;
    const labelRect = label.getBoundingClientRect();
    const x = clampPreviewX((labelRect.right - rect.left) / scale + IMAGE_WIDTH / 2 + 24, rect, scale);
    const y = (labelRect.top + labelRect.height / 2 - rect.top) / scale;
    pointerX.set(x);
    pointerY.set(y);
    smoothX.jump(x);
    smoothY.jump(y);
    previewActiveRef.current = true;
    setActiveIndex(index);
  };

  const blurPreview = (event: React.FocusEvent<HTMLAnchorElement>) => {
    const next = event.relatedTarget;
    if (next instanceof Node && wrapperRef.current?.contains(next)) return;
    hidePreview();
  };

  return (
    <>
      <div className="flex items-center gap-2 sm:gap-2.5">
        <FolderKanban aria-hidden="true" className="size-6 shrink-0 text-ink-muted sm:size-7" strokeWidth={1.8} />
        <h1 id="projects-heading" className="font-display text-4xl italic tracking-[-0.02em] text-balance sm:text-5xl">
          {title}
        </h1>
      </div>

      <div
        ref={wrapperRef}
        data-project-index
        data-active-project={activeProject?.id ?? "none"}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") movePointer(event.clientX, event.clientY);
        }}
        onPointerLeave={hidePreview}
        className="relative isolate mt-8 sm:mt-10"
      >
        {projects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No published projects yet.</p>
        ) : (
          <>
            <ul className="flex flex-col">
              {projects.map((project, index) => {
                const dimmed = activeIndex !== null && activeIndex !== index;
                return (
                  <li key={project.id} data-project-row className="border-b border-line first:border-t">
                    <Link
                      href={`/projects/${project.id}`}
                      onPointerEnter={(event) => showPreview(index, event)}
                      onFocus={(event) => showFocusedPreview(index, event)}
                      onBlur={blurPreview}
                      style={{ opacity: dimmed ? 0.35 : 1 }}
                      className="group flex flex-col gap-2 py-5 outline-none transition-opacity duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:py-6"
                    >
                      <motion.span
                        data-project-label
                        initial={false}
                        animate={{ x: activeIndex === index && !reduceMotion ? 10 : 0 }}
                        transition={TITLE_TRANSITION}
                        className="font-display text-[2rem] italic leading-none tracking-[-0.025em] text-ink sm:text-[2.65rem]"
                      >
                        {project.title}
                      </motion.span>
                      <span className="flex items-center gap-4 text-sm text-ink-muted sm:flex-col sm:items-end sm:gap-1.5">
                        <span>{project.category}</span>
                        <ProjectStatus status={project.status} />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <motion.div
              aria-hidden="true"
              data-project-hover-card
              className="pointer-events-none absolute left-0 top-0 z-20 select-none"
              style={{ x: smoothX, y: smoothY, rotate: reduceMotion ? 0 : tilt }}
            >
              <motion.div
                initial={false}
                animate={activeProject ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduceMotion ? 1 : 0.7 }}
                transition={CARD_TRANSITION}
                style={{ width: IMAGE_WIDTH, height: IMAGE_HEIGHT, marginLeft: -IMAGE_WIDTH / 2, marginTop: -IMAGE_HEIGHT / 2 }}
                className="relative overflow-hidden rounded-xl border border-white/15 bg-surface shadow-[0_18px_42px_-20px_rgba(0,0,0,0.92)] ring-1 ring-white/5"
              >
                {projects.map((project, index) => (
                  <ViewTransition key={project.id} name={`project-${project.id}`} share="project-morph" default="none">
                    <motion.div
                      data-project-cover={project.id}
                      data-active={activeIndex === index ? "true" : "false"}
                      initial={false}
                      animate={{ opacity: activeIndex === index ? 1 : 0, scale: activeIndex === index || reduceMotion ? 1 : 1.12 }}
                      transition={{ duration: 0.35, ease: IMAGE_EASE }}
                      className="absolute inset-0"
                    >
                      {project.cover ? (
                        <Image
                          src={project.cover.src}
                          alt={project.cover.alt}
                          fill
                          sizes="320px"
                          loading="lazy"
                          fetchPriority="low"
                          draggable={false}
                          className="object-cover"
                        />
                      ) : (
                        <div className="grid size-full place-items-center bg-surface font-display text-4xl italic text-ink-muted">
                          {project.title.slice(0, 1)}
                        </div>
                      )}
                    </motion.div>
                  </ViewTransition>
                ))}
              </motion.div>
            </motion.div>
          </>
        )}
      </div>
    </>
  );
}
