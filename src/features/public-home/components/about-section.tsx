import { PublicContainer } from "@/components/ui/public-container";
import { EditorialProse } from "@/features/public-home/components/editorial-prose";
import { SectionHeading } from "@/features/public-home/components/section-heading";

const ABOUT_PARAGRAPHS = [
  <>
    <span className="text-ink">I like the part where a problem is still</span>{" "}
    messy. I ask questions, test the edges, and keep shaping an idea until it becomes something <span className="text-ink underline decoration-white/25 decoration-dotted underline-offset-4">real</span>. The best work usually starts before the brief is clear, when the shape is still open and there is room to think.
  </>,
  <>
    <span className="text-ink">Most of what I build starts with</span>{" "}
    curiosity. I enjoy learning a new API, pulling apart a system, and following an idea until it becomes something people can actually use. The stack matters, but the <span className="text-ink underline decoration-white/25 decoration-dotted underline-offset-4">decisions</span> behind it matter more. I would rather understand the problem deeply than reach for the familiar answer.
  </>,
] as const;

export function AboutSection() {
  return (
    <section aria-labelledby="about-heading" id="about" className="scroll-mt-6 pt-10 sm:pt-12">
      <PublicContainer>
        <SectionHeading id="about-heading" title="About" />
        <EditorialProse paragraphs={ABOUT_PARAGRAPHS} className="mt-4 max-w-[48rem] space-y-3" />
      </PublicContainer>
    </section>
  );
}
