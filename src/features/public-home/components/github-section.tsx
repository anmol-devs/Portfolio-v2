import { GitBranch } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import { previewGitHub } from "@/features/public-home/data/preview-content";
import { cn } from "@/lib/cn";

const levelClasses = ["bg-surface-raised", "bg-success/20", "bg-success/40", "bg-success/65", "bg-success"] as const;

function contributionLevel(index: number) {
  return (index * 7 + Math.floor(index / 9) * 3) % 5;
}

export function GitHubSection() {
  return (
    <section aria-labelledby="github-heading" id="github" className="scroll-mt-6 pt-16 sm:pt-20">
      <PublicContainer>
        <SectionHeading
          id="github-heading"
          icon={GitBranch}
          title="GitHub Activity"
          aside={<span className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{previewGitHub.username}</span>}
        />
        <div className="mt-6 rounded-xl border border-line bg-surface/55 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-ink-muted">{previewGitHub.label}</p>
            <span className="rounded-md bg-surface-raised px-2 py-1 font-mono text-[0.55rem] uppercase tracking-[0.1em] text-ink-muted">Preview</span>
          </div>
          <div aria-hidden="true" className="mt-4 grid grid-flow-col grid-rows-7 gap-1 overflow-hidden">
            {Array.from({ length: 119 }, (_, index) => (
              <span key={index} className={cn("size-2.5 rounded-[2px] sm:size-3", levelClasses[contributionLevel(index)])} />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-line/70 pt-3 text-[0.62rem] text-ink-muted">
            <span>Live contribution data will replace this preview.</span>
            <span className="flex items-center gap-1.5">Less <span className="flex gap-1">{[0, 1, 2, 3, 4].map((level) => <span key={level} className={cn("size-2 rounded-[1px]", levelClasses[level])} />)}</span> More</span>
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
