import { ContactSection } from "@/features/public-home/components/contact-section";
import { ExperienceSection } from "@/features/public-home/components/experience-section";
import { GitHubSection } from "@/features/public-home/components/github-section";
import { ProfileHero } from "@/features/public-home/components/profile-hero";
import { ProjectsSection } from "@/features/public-home/components/projects-section";
import { getHomePageData } from "@/server/portfolio/queries";

export default async function HomePage() {
  const { site, projects, experiences, githubUsername } = await getHomePageData();

  return (
    <>
      <ProfileHero profile={site.profile} />
      <ProjectsSection projects={projects} title={site.sectionCopy.projectsTitle} />
      <ExperienceSection experiences={experiences} title={site.sectionCopy.experienceTitle} />
      <GitHubSection title={site.sectionCopy.githubTitle} username={githubUsername} />
      <ContactSection profile={site.profile} title={site.sectionCopy.contactTitle} cta={site.sectionCopy.contactCta} />
    </>
  );
}
