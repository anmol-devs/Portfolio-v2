import { AboutSection } from "@/features/public-home/components/about-section";
import { ExperienceSection } from "@/features/public-home/components/experience-section";
import { GitHubSection } from "@/features/public-home/components/github-section";
import { MusicWatchSection } from "@/features/public-home/components/music-watch-section";
import { ProfileHero } from "@/features/public-home/components/profile-hero";
import { ProjectsSection } from "@/features/public-home/components/projects-section";
import { TestimonialsSection } from "@/features/public-home/components/testimonials-section";
import { getHomePageData } from "@/server/portfolio/queries";

export default async function HomePage() {
  const { site, projects, experiences, githubActivity, music, testimonials } = await getHomePageData();

  return (
    <>
      <ProfileHero profile={site.profile} hero={site.hero} />
      <AboutSection title={site.sectionCopy.aboutTitle} paragraphs={site.homepageCopy.aboutParagraphs} />
      <ProjectsSection projects={projects} title={site.sectionCopy.projectsTitle} paragraphs={site.homepageCopy.projectParagraphs} />
      <ExperienceSection experiences={experiences} title={site.sectionCopy.experienceTitle} />
      <GitHubSection title={site.sectionCopy.githubTitle} activity={githubActivity} />
      <MusicWatchSection title={site.sectionCopy.musicTitle} intro={site.sectionCopy.musicIntroRich} playlists={music} />
      <TestimonialsSection testimonials={testimonials} />
    </>
  );
}
