import { PublicContainer } from "@/components/ui/public-container";
import { EditorialProse } from "@/features/public-home/components/editorial-prose";
import { HomeProjectsFolder } from "@/features/public-home/components/home-projects-folder";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ProjectView } from "@/features/public-home/types";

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
  return (
    <section aria-labelledby="projects-heading" id="projects" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="projects-heading" title={title} />
        <div className="project-composition mt-4">
          <div className="project-copy-column">
            <div className="project-copy-first max-w-[34rem]" data-project-intro>
              <EditorialProse paragraphs={[PROJECT_PARAGRAPHS[0]]} />
            </div>
            <div className="project-copy-second max-w-[34rem]" data-project-outro>
              <EditorialProse paragraphs={[PROJECT_PARAGRAPHS[1]]} />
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
