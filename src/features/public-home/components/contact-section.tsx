import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SectionHeading } from "@/features/public-home/components/section-heading";
import { SocialLinks } from "@/features/public-home/components/social-links";
import { ContactForm } from "@/features/public-home/components/contact-form";
import type { ProfileView } from "@/features/public-home/types";

type ContactSectionProps = {
  profile: ProfileView;
  title: string;
  cta: string;
};

export function ContactSection({ profile, title, cta }: ContactSectionProps) {
  return (
    <section aria-labelledby="contact-heading" id="contact" className="scroll-mt-6 pt-16 sm:pt-20">
      <PublicContainer>
        <SectionHeading id="contact-heading" icon={Mail} title={title} />
        <div className="mt-6">
          <a
            href={`mailto:${profile.email}`}
            className="group inline-flex items-start gap-2 font-display text-[2.8rem] italic leading-[0.92] tracking-[-0.045em] text-ink sm:text-[4.25rem]"
          >
            {cta}
            <ArrowUpRight aria-hidden="true" className="mt-1 size-6 text-ink-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 sm:size-8" strokeWidth={1.4} />
          </a>
          <p className="mt-4 max-w-[44ch] text-sm leading-6 text-ink-muted">
            {profile.availabilityNote} Email is the fastest way to reach me.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={`mailto:${profile.email}`} className="text-sm text-ink transition-colors hover:text-accent">
              {profile.email}
            </a>
            <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:block" />
            <SocialLinks links={profile.socials} className="-ml-2" />
            <Link href={profile.resumeUrl} className="text-sm text-ink-muted transition-colors hover:text-ink">
              Resume
            </Link>
          </div>
          <ContactForm />
        </div>
      </PublicContainer>
    </section>
  );
}
