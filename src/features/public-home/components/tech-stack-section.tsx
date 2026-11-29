import { CodeXml } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import { TechnologyIcon } from "@/features/public-home/components/technology-icon";
import type { TechnologyView } from "@/features/public-home/types";

export function TechStackSection({ items, title }: { items: readonly TechnologyView[]; title: string }) {
  if (items.length === 0) return null;
  const repeated = [...items, ...items];

  return (
    <section aria-labelledby="tech-stack-heading" id="tech-stack" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="tech-stack-heading" icon={CodeXml} title={title} />
        <div className="tech-stack-marquee relative mt-7 overflow-hidden py-2 sm:mt-9">
          <div className="tech-marquee-track flex w-max items-center" aria-hidden="true">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center gap-3 pr-3">
                {repeated.map((item, index) => (
                  <div
                    key={`${copy}-${index}-${item.id}`}
                    className="flex h-11 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink-muted"
                  >
                    <TechnologyIcon iconKey={item.iconKey} label={item.label} className="size-5" />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <ul className="sr-only">
          {items.map((item) => <li key={item.id}>{item.label}</li>)}
        </ul>
      </PublicContainer>
    </section>
  );
}
