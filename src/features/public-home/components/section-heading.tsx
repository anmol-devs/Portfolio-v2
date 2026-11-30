import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type SectionHeadingProps = {
  icon: LucideIcon;
  title: string;
  id: string;
  aside?: ReactNode;
};

export function SectionHeading({ icon: Icon, title, id, aside }: SectionHeadingProps) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <div className="flex items-center gap-2 sm:gap-2.5">
        <Icon aria-hidden="true" className="size-5 shrink-0 text-ink-muted sm:size-6" strokeWidth={1.8} />
        <h2 id={id} className="font-display text-3xl italic tracking-[-0.02em] text-balance sm:text-4xl">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
