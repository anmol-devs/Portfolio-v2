import { PublicContainer } from "@/components/ui/public-container";
import { EmptyTestimonials } from "@/features/public-home/components/empty-testimonials";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import { TestimonialCards } from "@/features/public-home/components/testimonial-cards";
import type { TestimonialView } from "@/features/public-home/types";

export function TestimonialsSection({ testimonials }: { testimonials: readonly TestimonialView[] }) {
  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="scroll-mt-6 pb-8 pt-10 sm:pb-10 sm:pt-12"
    >
      <PublicContainer>
        <SectionHeading id="testimonials-heading" title="Kind words" />
        <div className="mt-6 sm:mt-8">
          {testimonials.length > 0 ? <TestimonialCards testimonials={testimonials} /> : <EmptyTestimonials />}
        </div>
      </PublicContainer>
    </section>
  );
}
