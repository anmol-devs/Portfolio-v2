"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import GlassFolder, { type FolderFile } from "@/components/motion/glass-folder";
import type { ProjectView } from "@/features/public-home/types";

function projectCountLabel(count: number) {
  return `${count} ${count === 1 ? "project" : "projects"}`;
}

export function HomeProjectsFolder({ projects }: { projects: readonly ProjectView[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(216);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => setWidth(Math.min(216, Math.max(180, Math.floor(container.clientWidth))));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  if (projects.length === 0) {
    return <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No published projects yet.</p>;
  }

  const files: FolderFile[] = projects.map((project) => ({
    name: project.cover ? "" : project.title,
    meta: project.cover ? undefined : project.category,
    ariaLabel: project.title,
    image: project.cover?.src,
    href: `/projects/${project.id}`,
    viewTransitionName: `project-${project.id}`,
  }));

  return (
    <div
      data-home-projects-folder
      style={{ "--project-folder-width": `${width}px` } as CSSProperties}
    >
      <div ref={containerRef} className="flex w-full justify-center lg:justify-end">
        <GlassFolder
          label="Selected work"
          meta={projectCountLabel(projects.length)}
          showMeta={false}
          tone="dark"
          art="cobalt"
          seed={11}
          files={files}
          labelPlacement="top-right"
          width={width}
          appear
          className="project-folder-real"
        />
      </div>

    </div>
  );
}
