import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { SocialLinks } from "@/features/public-home/components/social-links";
import { previewProfile } from "@/features/public-home/data/preview-content";

function HeroArtworkPlaceholder() {
  return (
    <div aria-hidden="true" className="relative h-full w-full overflow-hidden bg-[#090909]">
      <div className="absolute left-[8%] top-[12%] h-[64%] w-[52%] border border-white/20" />
      <div className="absolute -right-[3%] top-[15%] size-[34%] rounded-full border-[18px] border-accent/80" />
      <div className="absolute bottom-[14%] right-[20%] h-[36%] w-px bg-white/20" />
      <div className="absolute bottom-[14%] right-[12%] h-px w-[18%] bg-white/20" />
      <p className="absolute left-1/2 top-1/2 w-[58%] -translate-x-1/2 -translate-y-1/2 text-center font-display text-3xl italic leading-[0.92] tracking-[-0.04em] text-white sm:text-5xl">
        Build with intent.
      </p>
      <span className="absolute right-4 top-4 font-mono text-[0.52rem] uppercase tracking-[0.18em] text-white/65 sm:right-6 sm:top-6 sm:text-[0.58rem]">
        Artwork placeholder
      </span>
    </div>
  );
}

export function ProfileHero() {
  return (
    <section aria-labelledby="intro-title" className="pt-3 sm:pt-5">
      <PublicContainer>
        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-surface sm:aspect-[2.45/1]">
            <HeroArtworkPlaceholder />
            <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-2.5 py-1.5 text-[0.62rem] font-medium text-white backdrop-blur-sm sm:bottom-4 sm:right-4 sm:text-[0.68rem]">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
              {previewProfile.availability}
            </div>
          </div>

          <div className="absolute -bottom-9 left-5 flex size-20 items-center justify-center rounded-full border-[5px] border-canvas bg-paper text-lg font-semibold tracking-[-0.04em] text-paper-ink shadow-lg sm:-bottom-11 sm:left-7 sm:size-24 sm:text-xl">
            AS
          </div>

          <div className="absolute -left-24 top-[38%] hidden flex-col items-center text-ink-muted lg:flex" aria-hidden="true">
            <span className="whitespace-nowrap font-display text-lg italic">Let&apos;s talk</span>
            <svg viewBox="0 0 52 72" className="mt-1 h-16 w-12 overflow-visible">
              <path d="M4 64c10-20 20-32 38-45" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
              <path d="M31 15l12 2-4 11" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>

        <div className="mt-12 sm:mt-14">
          <h1 id="intro-title" className="font-display text-[2rem] italic leading-none tracking-[-0.035em] sm:text-[2.25rem]">
            {previewProfile.name}
          </h1>

          <p className="mt-2 text-sm leading-6 text-ink-muted sm:text-[0.95rem]">
            I&apos;m a{" "}
            <span className="inline-block border border-accent/40 px-1.5 py-0.5 font-medium text-ink">
              {previewProfile.role}
            </span>{" "}
            turning product ideas into fast, maintainable web applications.
          </p>

          <p className="mt-4 max-w-[51ch] text-sm leading-6 text-ink-muted sm:text-[0.95rem]">{previewProfile.tagline}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <SocialLinks links={previewProfile.socials} className="-ml-2" />
            <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:block" />
            <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
              <MapPin aria-hidden="true" className="size-3.5" strokeWidth={1.8} />
              {previewProfile.location}
            </span>
          </div>

          <div className="mt-5 flex items-center justify-between gap-4 border-t border-line/70 pt-4">
            <p className="flex items-center gap-2 text-xs text-ink-muted">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
              {previewProfile.focus}
            </p>
            <Link href={previewProfile.resumeUrl} className="group inline-flex items-center gap-1 text-xs font-medium text-ink transition-colors hover:text-accent">
              Resume
              <ArrowUpRight aria-hidden="true" className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.8} />
            </Link>
          </div>
        </div>
      </PublicContainer>
    </section>
  );
}
