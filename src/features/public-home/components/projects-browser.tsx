"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FolderKanban, LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { resolveTechnologyIcon } from "@/config/technology-icons";
import { TechnologyIcon } from "@/features/public-home/components/technology-icon";
import type { ProjectView } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

type ViewMode = "grid" | "list";

function ProjectStatus({ status }: { status: ProjectView["status"] }) {
  const live = status === "Live";
  return (
    <span
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-2 rounded-md border px-2.5 text-sm",
        live ? "border-success/60 bg-success/5 text-success" : "border-red-400/60 bg-red-400/5 text-red-300",
      )}
    >
      <span aria-hidden="true" className={cn("size-2 rounded-full", live ? "bg-success" : "bg-red-400")} />
      {status}
    </span>
  );
}

function TechnologyBubbles({ technologies }: { technologies: readonly string[] }) {
  if (technologies.length === 0) return null;
  const visible = technologies.slice(0, 4);
  const remaining = technologies.length - visible.length;

  return (
    <ul className="flex items-center pl-2" aria-label="Technologies">
      {visible.map((technology, index) => (
        <li
          key={technology}
          title={technology}
          aria-label={technology}
          className={cn(
            "grid size-9 place-items-center rounded-full border border-line bg-surface shadow-sm",
            index > 0 && "-ml-2",
          )}
        >
          <TechnologyIcon iconKey={resolveTechnologyIcon(technology)} label={technology} className="size-[1.1rem]" />
        </li>
      ))}
      {remaining > 0 ? (
        <li className="-ml-2 grid size-9 place-items-center rounded-full border border-line bg-surface font-mono text-[0.58rem] text-ink-muted">
          +{remaining}
        </li>
      ) : null}
    </ul>
  );
}

function ProjectCoverImage({ project, sizes, priority = false }: { project: ProjectView; sizes: string; priority?: boolean }) {
  if (!project.cover) {
    return (
      <div className="grid size-full place-items-center bg-surface font-display text-3xl italic text-ink-muted">
        {project.title.slice(0, 1)}
      </div>
    );
  }

  return (
    <Image
      src={project.cover.src}
      alt={project.cover.alt}
      fill
      loading={priority ? "eager" : undefined}
      fetchPriority={priority ? "high" : undefined}
      sizes={sizes}
      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
    />
  );
}

function ProjectLinks({ project, compact = false }: { project: ProjectView; compact?: boolean }) {
  const primaryUrl = project.liveUrl ?? project.githubUrl;
  if (!primaryUrl) return null;

  return (
    <Link
      href={primaryUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${project.title}`}
      className={cn(
        "text-ink-muted transition-all duration-200 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-ink",
        compact ? "mt-0.5" : "mt-7",
      )}
    >
      <ArrowUpRight aria-hidden="true" className="size-5" strokeWidth={1.8} />
    </Link>
  );
}

function GridProjectCard({ project, priority = false }: { project: ProjectView; priority?: boolean }) {
  return (
    <article className="group min-w-0" data-project-view="grid">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-surface">
        <ProjectCoverImage project={project} sizes="(max-width: 768px) 100vw, 400px" priority={priority} />
        {project.liveUrl ? (
          <Link
            href={project.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${project.title} live`}
            className="absolute bottom-3 right-3 grid size-10 translate-y-1.5 place-items-center rounded-full border border-white/25 bg-white text-black opacity-0 shadow-lg transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
          >
            <ArrowUpRight aria-hidden="true" className="size-5" />
          </Link>
        ) : null}
      </div>

      <div className="mt-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-[1.75rem] italic leading-none tracking-[-0.025em] sm:text-[2rem]">{project.title}</h3>
            <p className="mt-2 text-xs font-medium tracking-wide text-ink-muted">{project.category}</p>
          </div>
          <ProjectLinks project={project} />
        </div>
        <p className="mt-3 line-clamp-2 max-w-[44ch] text-sm leading-6 text-ink-muted">{project.description}</p>
        <div className="mt-5 flex items-center justify-between gap-4">
          <TechnologyBubbles technologies={project.technologies} />
          <ProjectStatus status={project.status} />
        </div>
      </div>
    </article>
  );
}

function ListProjectCard({ project, priority = false }: { project: ProjectView; priority?: boolean }) {
  return (
    <article className="group flex flex-col gap-4 rounded-xl p-3 transition-colors duration-200 hover:bg-surface/60 sm:flex-row sm:items-center" data-project-view="list">
      <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg border border-line bg-surface sm:w-40">
        <ProjectCoverImage project={project} sizes="(max-width: 640px) 100vw, 160px" priority={priority} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl italic leading-none tracking-[-0.02em] sm:text-3xl">{project.title}</h3>
            <p className="mt-1.5 text-xs font-medium tracking-wide text-ink-muted">{project.category}</p>
          </div>
          <ProjectLinks project={project} compact />
        </div>
        <p className="mt-2 line-clamp-2 max-w-[60ch] text-sm leading-6 text-ink-muted">{project.description}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <TechnologyBubbles technologies={project.technologies} />
          <ProjectStatus status={project.status} />
        </div>
      </div>
    </article>
  );
}

export function ProjectsBrowser({
  projects,
  title,
  headingLevel = "h2",
  showAll = false,
  priorityFirst = false,
}: {
  projects: readonly ProjectView[];
  title: string;
  headingLevel?: "h1" | "h2";
  showAll?: boolean;
  priorityFirst?: boolean;
}) {
  const [view, setView] = useState<ViewMode>("grid");
  const Heading = headingLevel;

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <FolderKanban aria-hidden="true" className={cn("shrink-0 text-ink-muted", headingLevel === "h1" ? "size-6 sm:size-7" : "size-5 sm:size-6")} strokeWidth={1.8} />
          <Heading id="projects-heading" className={cn("font-display italic tracking-[-0.02em] text-balance", headingLevel === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl")}>
            {title}
          </Heading>
        </div>
        <div className="flex items-center gap-1" aria-label="Project view">
          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
            className={cn("grid size-11 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink", view === "list" && "bg-surface text-ink")}
          >
            <List aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
            className={cn("grid size-11 place-items-center rounded-lg text-ink-muted transition-colors hover:bg-surface hover:text-ink", view === "grid" && "bg-surface text-ink")}
          >
            <LayoutGrid aria-hidden="true" className="size-5" />
          </button>
        </div>
      </div>

      <div key={view} className="project-view-enter mt-7">
        {projects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">No published projects yet.</p>
        ) : view === "grid" ? (
          <div className="grid gap-x-6 gap-y-12 md:grid-cols-2">
            {projects.map((project, index) => (
              <div key={project.id} className="project-card-enter" style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}>
                <GridProjectCard project={project} priority={priorityFirst && index === 0} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {projects.map((project, index) => (
              <div key={project.id} className="project-card-enter" style={{ animationDelay: `${Math.min(index, 6) * 35}ms` }}>
                <ListProjectCard project={project} priority={priorityFirst && index === 0} />
              </div>
            ))}
          </div>
        )}
      </div>

      {showAll ? (
        <div className="mt-10 flex justify-center">
          <Link href="/projects" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:bg-surface-raised">
            Show all projects
          </Link>
        </div>
      ) : null}
    </>
  );
}
