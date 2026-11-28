import { ContactSection } from "@/features/public-home/components/contact-section";
import { ExperienceSection } from "@/features/public-home/components/experience-section";
import { GitHubSection } from "@/features/public-home/components/github-section";
import { ProfileHero } from "@/features/public-home/components/profile-hero";
import { ProjectsSection } from "@/features/public-home/components/projects-section";

export default function HomePage() {
  return (
    <>
      <ProfileHero />
      <ProjectsSection />
      <ExperienceSection />
      <GitHubSection />
      <ContactSection />
    </>
  );
}
