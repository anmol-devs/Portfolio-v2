import type { ReactNode } from "react";

type SectionHeadingProps = {
  title: string;
  id: string;
  aside?: ReactNode;
};

export function SectionHeading({ title, id, aside }: SectionHeadingProps) {
  return (
    <div className="flex min-h-7 items-center justify-between gap-4">
      <h2 id={id} className="font-geist font-semibold text-[0.9375rem] leading-tight tracking-[-0.02em] text-balance sm:text-[1.125rem]">{title}</h2>
      {aside}
    </div>
  );
}
