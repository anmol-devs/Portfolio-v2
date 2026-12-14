"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { PublicContainer } from "@/components/ui/public-container";
import { EditorialProse } from "@/features/public-home/components/editorial-prose";
import { HomeProjectsFolder } from "@/features/public-home/components/home-projects-folder";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ProjectView } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

const PROJECT_PARAGRAPHS = [
  <>
    <span className="prose-emphasis">I build products around a real problem, then carry them through to something <span className="underline decoration-white/35 decoration-dashed decoration-1 underline-offset-4">people can use</span>.</span>{" "}
    The work starts with <span className="prose-emphasis">listening closely</span>, then narrowing the idea until the <span className="prose-emphasis underline decoration-white/35 decoration-dashed decoration-1 underline-offset-4">first version feels clear</span>.
  </>,
  <>
    <span className="prose-emphasis">The system stays understandable, the interface stays clear, and the <span className="underline decoration-white/35 decoration-dashed decoration-1 underline-offset-4">details hold up</span> after the first impression.</span>{" "}
    I care about the <span className="prose-emphasis">quiet decisions</span> that make a product feel <span className="prose-emphasis underline decoration-white/35 decoration-dashed decoration-1 underline-offset-4">steady when it grows</span>.
  </>,
] as const;

export function ProjectsSection({ projects, title }: { projects: readonly ProjectView[]; title: string }) {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="projects-heading" id="projects" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading
          id="projects-heading"
          title={title}
          aside={
            <button
              type="button"
              aria-expanded={open}
              aria-controls="projects-details"
              aria-label={open ? "Hide project details" : "Show project details"}
              onClick={() => setOpen((value) => !value)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-surface/50 text-ink-muted transition-[color,background-color,border-color] duration-200 hover:border-white/20 hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
            >
              <ChevronDown
                aria-hidden="true"
                className={cn("size-4 transition-transform duration-[260ms] ease-out", open && "rotate-180")}
                strokeWidth={1.8}
              />
            </button>
          }
        />
        <div className="project-composition mt-4" data-open={open ? "true" : "false"}>
          <div
            id="projects-details"
            className="project-copy-column"
            aria-hidden={!open}
            inert={!open}
          >
            <div className="project-copy-reveal project-copy-first" data-project-intro>
              <div className="project-copy-inner">
                <div className="max-w-[34rem]">
                  <EditorialProse paragraphs={[PROJECT_PARAGRAPHS[0]]} />
                </div>
              </div>
            </div>
            <div className="project-copy-reveal project-copy-second" data-project-outro>
              <div className="project-copy-inner">
                <div className="max-w-[34rem]">
                  <EditorialProse paragraphs={[PROJECT_PARAGRAPHS[1]]} />
                </div>
              </div>
            </div>
          </div>
          <div className="project-folder-column">
            <HomeProjectsFolder projects={projects} />
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
