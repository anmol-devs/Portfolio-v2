import { BriefcaseBusiness } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { ExperienceView } from "@/features/public-home/types";

export function ExperienceSection({ experiences, title }: { experiences: readonly ExperienceView[]; title: string }) {
  return (
    <section aria-labelledby="experience-heading" id="experience" className="scroll-mt-6 pt-16 sm:pt-20">
      <PublicContainer>
        <SectionHeading id="experience-heading" icon={BriefcaseBusiness} title={title} />
        <div className="mt-6 border-y border-line/80">
          {experiences.map((experience) => (
            <article key={`${experience.company}-${experience.role}`} className="border-b border-line/80 py-5 last:border-b-0 sm:py-6">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start sm:gap-6">
                <div>
                  <h3 className="text-sm font-medium text-ink sm:text-[0.95rem]">{experience.role}</h3>
                  <p className="mt-1 text-xs text-ink-muted">{experience.company} · {experience.location}</p>
                </div>
                <p className="font-mono text-[0.6rem] uppercase tracking-[0.12em] text-ink-muted">{experience.period}</p>
              </div>
              <p className="mt-3 text-[0.72rem] uppercase tracking-[0.1em] text-accent">{experience.description}</p>
              <ul className="mt-3 space-y-2">
                {experience.contributions.map((contribution) => (
                  <li key={contribution} className="flex gap-2.5 text-sm leading-6 text-ink-muted">
                    <span aria-hidden="true" className="mt-[0.58rem] size-1 shrink-0 rounded-full bg-ink-muted/60" />
                    <span>{contribution}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {experience.technologies.map((technology) => (
                  <span key={technology} className="rounded-md bg-surface px-2 py-1 font-mono text-[0.54rem] uppercase tracking-[0.06em] text-ink-muted ring-1 ring-line/60">
                    {technology}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </PublicContainer>
    </section>
  );
}
