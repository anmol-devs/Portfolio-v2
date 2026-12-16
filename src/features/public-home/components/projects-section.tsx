"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { PublicContainer } from "@/components/ui/public-container";
import { RichText } from "@/components/ui/rich-text";
import { EditorialProse } from "@/features/public-home/components/editorial-prose";
import { HomeProjectsFolder } from "@/features/public-home/components/home-projects-folder";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ProjectView } from "@/features/public-home/types";
import type { RichText as RichTextValue } from "@/lib/rich-text";
import { cn } from "@/lib/cn";

export function ProjectsSection({
  projects,
  title,
  paragraphs,
}: {
  projects: readonly ProjectView[];
  title: string;
  paragraphs: readonly RichTextValue[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <section aria-labelledby="projects-heading" id="projects" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading
          id="projects-heading"
          title={title}
          titleAction={
            <button
              type="button"
              aria-expanded={open}
              aria-controls="projects-details"
              aria-label={open ? "Hide project details" : "Show project details"}
              onClick={() => setOpen((value) => !value)}
              className="grid size-8 shrink-0 place-items-center rounded-md text-ink-muted transition-colors duration-200 hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <ChevronDown
                aria-hidden="true"
                className={cn("size-4 transition-transform duration-[300ms] ease-[cubic-bezier(0.45,0,0.15,1)]", open && "rotate-180")}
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
                  <EditorialProse paragraphs={[<RichText key="project-copy-first" value={paragraphs[0] ?? []} />]} />
                </div>
              </div>
            </div>
            <div className="project-copy-reveal project-copy-second" data-project-outro>
              <div className="project-copy-inner">
                <div className="max-w-[34rem]">
                  <EditorialProse paragraphs={[<RichText key="project-copy-second" value={paragraphs[1] ?? []} />]} />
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
