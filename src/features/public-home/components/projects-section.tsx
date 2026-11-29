import Link from "next/link";
import { ArrowUpRight, FolderKanban } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { ProjectCover } from "@/features/public-home/components/project-cover";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ProjectView } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

function ProjectCard({ project, wide = false }: { project: ProjectView; wide?: boolean }) {
  const badgeItems = project.technologies.length > 0 ? project.technologies : project.features;
  const primaryUrl = project.liveUrl ?? project.githubUrl;

  return (
    <article className={cn("group", wide && "md:col-span-2 md:grid md:grid-cols-[1.1fr_0.9fr] md:items-center md:gap-7")}>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="transition-transform duration-500 ease-out group-hover:scale-[1.02]">
          <ProjectCover project={project} />
        </div>
      </div>

      <div className={cn("mt-4", wide && "md:mt-0")}>
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-[1.65rem] leading-none tracking-[-0.025em]">{project.title}</h3>
          {primaryUrl ? (
            <Link
              href={primaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Visit ${project.title}`}
              className="mt-0.5 text-ink-muted transition-colors hover:text-ink"
            >
              <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.7} />
            </Link>
          ) : null}
        </div>

        <p className="mt-2 max-w-[46ch] text-sm leading-6 text-ink-muted">{project.description}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {badgeItems.slice(0, 5).map((item) => (
            <span key={item} className="rounded-md bg-surface px-2 py-1 font-mono text-[0.56rem] uppercase tracking-[0.06em] text-ink-muted ring-1 ring-line/70">
              {item}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3 text-[0.66rem] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            {project.status}
          </span>
          {project.githubUrl ? (
            <Link href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-ink">
              GitHub
            </Link>
          ) : null}
          {project.liveUrl ? (
            <Link href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-ink">
              Live site
            </Link>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ProjectsSection({ projects, title }: { projects: readonly ProjectView[]; title: string }) {
  return (
    <section aria-labelledby="projects-heading" id="projects" className="scroll-mt-6 pt-16 sm:pt-20">
      <PublicContainer>
        <SectionHeading id="projects-heading" icon={FolderKanban} title={title} />
        <div className="mt-6 grid gap-x-6 gap-y-10 md:grid-cols-2">
          {projects.map((project, index) => (
            <ProjectCard key={project.id} project={project} wide={index === 2} />
          ))}
        </div>
      </PublicContainer>
    </section>
  );
}
