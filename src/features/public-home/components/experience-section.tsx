import { BriefcaseBusiness } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { ExperienceTimeline } from "@/features/public-home/components/experience-timeline";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ExperienceView } from "@/features/public-home/types";

export function ExperienceSection({ experiences, title }: { experiences: readonly ExperienceView[]; title: string }) {
  return (
    <section aria-labelledby="experience-heading" id="experience" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="experience-heading" icon={BriefcaseBusiness} title={title} />
        <ExperienceTimeline experiences={experiences} />
      </PublicContainer>
    </section>
  );
}
