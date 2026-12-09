import { ExperienceSection } from "@/features/public-home/components/experience-section";
import { GitHubSection } from "@/features/public-home/components/github-section";
import { MusicWatchSection } from "@/features/public-home/components/music-watch-section";
import { ProfileHero } from "@/features/public-home/components/profile-hero";
import { ProjectsSection } from "@/features/public-home/components/projects-section";
import { TechStackSection } from "@/features/public-home/components/tech-stack-section";
import { getHomePageData } from "@/server/portfolio/queries";

export default async function HomePage() {
  const { site, projects, techStack, experiences, githubActivity, music } = await getHomePageData();

  return (
    <>
      <ProfileHero profile={site.profile} hero={site.hero} />
      <TechStackSection items={techStack} title={site.sectionCopy.techStackTitle} />
      <ProjectsSection projects={projects} title={site.sectionCopy.projectsTitle} />
      <ExperienceSection experiences={experiences} title={site.sectionCopy.experienceTitle} />
      <GitHubSection title={site.sectionCopy.githubTitle} activity={githubActivity} />
      <MusicWatchSection title={site.sectionCopy.musicTitle} intro={site.sectionCopy.musicIntro} playlists={music} />
    </>
  );
}
