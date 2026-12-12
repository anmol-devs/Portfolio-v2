import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EditorialProse({ paragraphs, className }: { paragraphs: readonly ReactNode[]; className?: string }) {
  return (
    <div className={cn("editorial-prose space-y-6", className)}>
      {paragraphs.map((paragraph, index) => (
        <p key={index} className="text-[1.06rem] leading-[1.66]">{paragraph}</p>
      ))}
    </div>
  );
}
