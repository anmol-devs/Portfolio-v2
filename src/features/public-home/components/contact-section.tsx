import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import { SocialLinks } from "@/features/public-home/components/social-links";
import { previewProfile } from "@/features/public-home/data/preview-content";

export function ContactSection() {
  return (
    <section aria-labelledby="contact-heading" id="contact" className="scroll-mt-6 pt-16 sm:pt-20">
      <PublicContainer>
        <SectionHeading id="contact-heading" icon={Mail} title="Contact" />
        <div className="mt-6">
          <a
            href={`mailto:${previewProfile.email}`}
            className="group inline-flex items-start gap-2 font-display text-[2.8rem] italic leading-[0.92] tracking-[-0.045em] text-ink sm:text-[4.25rem]"
          >
            Let&apos;s talk
            <ArrowUpRight aria-hidden="true" className="mt-1 size-6 text-ink-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 sm:size-8" strokeWidth={1.4} />
          </a>
          <p className="mt-4 max-w-[44ch] text-sm leading-6 text-ink-muted">
            Open to internships, entry-level roles and freelance engineering. Email is the fastest way to reach me.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={`mailto:${previewProfile.email}`} className="text-sm text-ink transition-colors hover:text-accent">
              {previewProfile.email}
            </a>
            <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:block" />
            <SocialLinks links={previewProfile.socials} className="-ml-2" />
            <Link href={previewProfile.resumeUrl} className="text-sm text-ink-muted transition-colors hover:text-ink">
              Resume
            </Link>
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
