import { ArrowUpRight } from "lucide-react";
import { siGithub } from "simple-icons";
import { PublicContainer } from "@/components/ui/public-container";
import ContributionSkyline from "@/features/public-home/components/contribution-skyline";
import type { GitHubActivityView } from "@/features/public-home/types";

const BLUE_PALETTE = {
  light: ["#c7e4ff", "#73b7f5", "#2b86dc", "#7cc7ff"],
  dark: ["#123b6b", "#1b5fae", "#2f8fe8", "#7cc7ff"],
};

export function GitHubSection({ title, activity }: { title: string; activity: GitHubActivityView }) {
  return (
    <section aria-labelledby="github-heading" id="github" className="scroll-mt-6 pb-16 pt-10 sm:pb-24 sm:pt-12">
      <PublicContainer>
        <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <h2 id="github-heading" className="flex items-center gap-2 font-display text-3xl italic tracking-[-0.025em] text-balance sm:gap-2.5 sm:text-4xl">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0 fill-current sm:size-7">
              <path d={siGithub.path} />
            </svg>
            {title}
          </h2>
          <a
            href={activity.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-ink transition-colors hover:text-ink-muted"
          >
            <span className="relative after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-200 group-hover:after:origin-left group-hover:after:scale-x-100">
              View Profile
            </span>
            <ArrowUpRight aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-1" strokeWidth={1.8} />
          </a>
        </div>

        <div className="mt-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <p className="text-sm text-ink-muted sm:text-base">
            <strong className="font-semibold text-ink">{activity.username}</strong>&apos;s proof of progress
          </p>
          <div className="text-sm text-ink-muted sm:text-right">
            <p className="font-semibold text-ink">Public GitHub activity</p>
            <p>{activity.available ? `${activity.days.length} days · updated every 6 hours` : "Live contribution feed unavailable"}</p>
          </div>
        </div>

        <div className="mt-5">
          {activity.available ? (
            <ContributionSkyline
              data={activity.days}
              palette={BLUE_PALETTE}
            />
          ) : (
            <div role="status" className="rounded-xl border border-line bg-surface p-8 text-center">
              <p className="font-medium text-ink">Contribution data is temporarily unavailable.</p>
              <p className="mt-2 text-sm leading-6 text-ink-muted">The live chart will return automatically after GitHub responds.</p>
              <a href={activity.profileUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center text-sm text-ink underline underline-offset-4">
                View GitHub profile
              </a>
            </div>
          )}
        </div>
      </PublicContainer>
    </section>
  );
}
