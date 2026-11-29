import type { Metadata } from "next";
import { PublicContainer } from "@/components/ui/public-container";
import { ProjectsBrowser } from "@/features/public-home/components/projects-browser";
import { getAllProjectsView, getSiteView } from "@/server/portfolio/queries";

export const metadata: Metadata = {
  title: "Projects",
  description: "Published software projects by Anmol Singh.",
};

export default async function ProjectsPage() {
  const [site, projects] = await Promise.all([getSiteView(), getAllProjectsView()]);

  return (
    <section aria-labelledby="projects-heading" className="pb-16 pt-8 sm:pb-24 sm:pt-12">
      <PublicContainer>
        <ProjectsBrowser projects={projects} title={site.sectionCopy.projectsTitle} headingLevel="h1" priorityFirst />
      </PublicContainer>
    </section>
  );
}
