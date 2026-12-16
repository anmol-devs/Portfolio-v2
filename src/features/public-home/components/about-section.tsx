import { PublicContainer } from "@/components/ui/public-container";
import { RichText } from "@/components/ui/rich-text";
import { EditorialProse } from "@/features/public-home/components/editorial-prose";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import type { RichText as RichTextValue } from "@/lib/rich-text";

export function AboutSection({ title = "About", paragraphs }: { title?: string; paragraphs: readonly RichTextValue[] }) {
  return (
    <section aria-labelledby="about-heading" id="about" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="about-heading" title={title} />
        <EditorialProse
          paragraphs={paragraphs.map((paragraph, index) => <RichText key={index} value={paragraph} />)}
          className="mt-4 max-w-[48rem] space-y-3"
        />
      </PublicContainer>
    </section>
  );
}
