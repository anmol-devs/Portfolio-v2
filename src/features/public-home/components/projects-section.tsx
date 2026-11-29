import { PublicContainer } from "@/components/ui/public-container";
import { ProjectsBrowser } from "@/features/public-home/components/projects-browser";
import type { ProjectView } from "@/features/public-home/types";

export function ProjectsSection({ projects, title }: { projects: readonly ProjectView[]; title: string }) {
  return (
    <section aria-labelledby="projects-heading" id="projects" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <ProjectsBrowser projects={projects} title={title} showAll />
      </PublicContainer>
    </section>
  );
}
