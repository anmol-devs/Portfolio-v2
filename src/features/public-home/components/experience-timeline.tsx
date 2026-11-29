"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { resolveTechnologyIcon } from "@/config/technology-icons";
import { TechnologyIcon } from "@/features/public-home/components/technology-icon";
import type { ExperienceView } from "@/features/public-home/types";
import { cn } from "@/lib/cn";

function ExperienceItem({ experience }: { experience: ExperienceView }) {
  const [open, setOpen] = useState(false);
  const contentId = useId();
  const technologies = experience.technologies.slice(0, 8);
  const remaining = experience.technologies.length - technologies.length;

  return (
    <article className="group relative py-2">
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-0 top-3.5 z-10 size-2.5 rounded-full ring-4 ring-canvas transition-colors duration-200",
          open ? "bg-ink" : "bg-ink-muted/70",
        )}
      />
      <div className="pl-8 sm:pl-9">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start sm:gap-6">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-semibold text-ink sm:text-[1.05rem]">{experience.role}</h3>
              <button
                type="button"
                aria-expanded={open}
                aria-controls={contentId}
                aria-label={`Toggle ${experience.role} at ${experience.company} details`}
                onClick={() => setOpen((value) => !value)}
                className="grid size-8 place-items-center rounded-md text-ink-muted opacity-100 transition-colors duration-200 hover:bg-surface hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
              >
                <ChevronDown
                  aria-hidden="true"
                  className={cn("size-4 transition-transform duration-200", open && "rotate-180")}
                  strokeWidth={1.8}
                />
              </button>
            </div>
            <p className="mt-1 text-sm font-medium text-ink-muted">{experience.company}</p>
          </div>
          <p className="text-sm text-ink-muted sm:text-right">{experience.period}</p>
        </div>

        <p className="mt-3 max-w-[60ch] text-sm leading-6 text-ink-muted">{experience.description}</p>

        <div
          id={contentId}
          aria-hidden={!open}
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
            open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="overflow-hidden">
            <div className="pt-6">
              {technologies.length > 0 ? (
                <div>
                  <p className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-ink-muted/80">Technologies &amp; Tools</p>
                  <ul className="mt-3 flex flex-wrap items-center gap-2" aria-label={`${experience.role} technologies`}>
                    {technologies.map((technology) => (
                      <li
                        key={technology}
                        title={technology}
                        aria-label={technology}
                        className="grid size-10 place-items-center rounded-lg border border-line bg-surface"
                      >
                        <TechnologyIcon iconKey={resolveTechnologyIcon(technology)} label={technology} className="size-5" />
                      </li>
                    ))}
                    {remaining > 0 ? (
                      <li className="grid size-10 place-items-center rounded-lg border border-line bg-surface font-mono text-[0.6rem] text-ink-muted">+{remaining}</li>
                    ) : null}
                  </ul>
                </div>
              ) : null}

              <div className={cn(technologies.length > 0 && "mt-6")}>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.13em] text-ink-muted/80">What I did</p>
                <ul className="mt-3 space-y-2.5">
                  {experience.contributions.map((contribution) => (
                    <li key={contribution} className="flex gap-2.5 text-sm leading-6 text-ink-muted">
                      <span aria-hidden="true" className="mt-[0.58rem] size-1 shrink-0 rounded-full bg-ink-muted/65" />
                      <span>{contribution}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ExperienceTimeline({ experiences }: { experiences: readonly ExperienceView[] }) {
  return (
    <div className="relative mt-8">
      <div aria-hidden="true" className="absolute -top-5 bottom-0 left-[4.5px] w-px bg-line" />
      <div className="flex flex-col gap-6">
        {experiences.map((experience) => (
          <ExperienceItem key={`${experience.company}-${experience.role}-${experience.period}`} experience={experience} />
        ))}
      </div>
    </div>
  );
}
