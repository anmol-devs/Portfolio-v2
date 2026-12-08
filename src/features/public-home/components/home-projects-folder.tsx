"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import GlassFolder, { type FolderFile } from "@/components/motion/glass-folder";
import type { ProjectView } from "@/features/public-home/types";

function projectCountLabel(count: number) {
  return `${count} ${count === 1 ? "project" : "projects"}`;
}

export function HomeProjectsFolder({ projects }: { projects: readonly ProjectView[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => setWidth(Math.min(340, Math.max(248, Math.floor(container.clientWidth))));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  if (projects.length === 0) {
    return <p className="mt-7 rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No published projects yet.</p>;
  }

  const files: FolderFile[] = projects.map((project) => ({
    name: project.title,
    meta: project.category,
    image: project.cover?.src,
    href: `/projects/${project.id}`,
    viewTransitionName: `project-${project.id}`,
  }));

  return (
    <div className="mt-7" data-home-projects-folder>
      <div ref={containerRef} className="flex w-full justify-center overflow-x-clip">
        <GlassFolder
          label="Selected work"
          meta={projectCountLabel(projects.length)}
          tone="dark"
          art="none"
          image={projects[0]?.cover?.src}
          files={files}
          labelPlacement="top-right"
          width={width}
          appear
          className="project-folder-real"
        />
      </div>

      <div className="mt-8 flex justify-center sm:mt-10">
        <Link href="/projects" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-raised">
          Show all projects
        </Link>
      </div>
    </div>
  );
}
