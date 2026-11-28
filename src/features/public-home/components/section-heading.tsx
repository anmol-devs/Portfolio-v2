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
    <div className="flex min-h-8 items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 text-ink-muted" strokeWidth={1.8} />
        <h2 id={id} className="font-display text-2xl italic leading-none tracking-[-0.02em] sm:text-[1.7rem]">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
