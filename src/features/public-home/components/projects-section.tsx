import { PublicContainer } from "@/components/ui/public-container";
import { EditorialProse } from "@/features/public-home/components/editorial-prose";
import { HomeProjectsFolder } from "@/features/public-home/components/home-projects-folder";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ProjectView } from "@/features/public-home/types";

const PROJECT_PARAGRAPHS = [
  <>
    <span className="text-ink">I build products around a real problem,</span>{" "}
    then carry them through to something <span className="text-ink underline decoration-white/25 decoration-dotted underline-offset-4">people can use</span>. The work starts with listening closely, then narrowing the idea until the first version feels clear.
  </>,
  <>
    <span className="text-ink">The system stays understandable, the interface</span>{" "}
    stays clear, and the <span className="text-ink underline decoration-white/25 decoration-dotted underline-offset-4">details hold up</span> after the first impression. I care about the quiet decisions that make a product feel steady when it grows.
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
