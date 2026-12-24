"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { RichText } from "@/components/ui/rich-text";
import type { TestimonialView } from "@/features/public-home/types";

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";
}

export function TestimonialCards({ testimonials }: { testimonials: readonly TestimonialView[] }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
      {testimonials.map((testimonial, index) => {
        const meta = [testimonial.authorRole, testimonial.authorCompany].filter(Boolean).join(" · ");
        const reveal = reduceMotion
          ? {}
          : {
              initial: { opacity: 0, y: 14 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, amount: 0.2 },
              transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const, delay: index * 0.06 },
            };

        return (
          <motion.article
            key={testimonial.id}
            {...reveal}
            className="flex h-full min-w-0 flex-col rounded-[24px] border border-line bg-surface p-5 sm:p-6"
          >
            <blockquote className="flex-1 break-words text-[0.95rem] leading-7 text-ink/80">
              <RichText value={testimonial.quoteRich} />
            </blockquote>
            <footer className="mt-5 flex items-center gap-3 border-t border-line/70 pt-4">
              {testimonial.avatar ? (
                <span className="relative size-10 shrink-0 overflow-hidden rounded-full border border-line bg-surface-raised">
                  <Image
                    src={testimonial.avatar.src}
                    alt={testimonial.avatar.alt}
                    fill
                    sizes="40px"
                    className="object-cover object-center"
                  />
                </span>
              ) : (
                <span className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface-raised font-geist text-xs font-semibold text-ink-muted">
                  {initialsOf(testimonial.authorName)}
                </span>
              )}
              <div className="min-w-0">
                <p className="break-words font-geist text-sm font-semibold tracking-[-0.01em] text-ink">{testimonial.authorName}</p>
                {meta ? <p className="mt-0.5 break-words text-xs leading-5 text-ink-muted">{meta}</p> : null}
              </div>
            </footer>
          </motion.article>
        );
      })}
    </div>
  );
}
