import { FolderKanban } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { HomeProjectsFolder } from "@/features/public-home/components/home-projects-folder";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ProjectView } from "@/features/public-home/types";

export function ProjectsSection({ projects, title }: { projects: readonly ProjectView[]; title: string }) {
  return (
    <section aria-labelledby="projects-heading" id="projects" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="projects-heading" icon={FolderKanban} title={title} />
        <HomeProjectsFolder projects={projects} />
      </PublicContainer>
    </section>
  );
}
