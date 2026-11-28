import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpLeft } from "lucide-react";
import { PublicContainer } from "@/components/ui/public-container";
import { previewAbout, previewProfile } from "@/features/public-home/data/preview-content";

export const metadata: Metadata = {
  title: "About",
  description: "About Anmol Singh, a Full Stack Developer based in Jaipur.",
};

export default function AboutPage() {
  return (
    <PublicContainer className="pb-16 pt-4 sm:pt-6">
      <p className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-ink-muted">About</p>
      <h1 className="mt-4 max-w-[13ch] font-display text-[2.8rem] italic leading-[0.94] tracking-[-0.045em] sm:text-[4.4rem]">
        {previewAbout.headline}
      </h1>
      <p className="mt-6 max-w-[52ch] text-base leading-7 text-ink-muted">{previewAbout.introduction}</p>

      <div className="mt-10 space-y-4 border-t border-line/80 pt-6">
        {previewAbout.paragraphs.map((paragraph) => (
          <p key={paragraph} className="max-w-[58ch] text-sm leading-7 text-ink-muted">{paragraph}</p>
        ))}
      </div>

      <div className="mt-12 grid gap-8 border-y border-line/80 py-7 sm:grid-cols-2 sm:gap-12">
        <section>
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">Education</p>
          <h2 className="mt-3 text-sm font-medium text-ink">{previewAbout.education.degree}</h2>
          <p className="mt-1 text-sm text-ink-muted">{previewAbout.education.institution}</p>
          <p className="mt-2 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-ink-muted">{previewAbout.education.detail} · {previewAbout.education.period}</p>
        </section>
        <section>
          <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">Current focus</p>
          <p className="mt-3 max-w-[38ch] text-sm leading-6 text-ink-muted">{previewAbout.focus}</p>
        </section>
      </div>

      <section className="mt-12" aria-labelledby="principles-heading">
        <h2 id="principles-heading" className="font-display text-3xl italic tracking-[-0.03em]">Working principles</h2>
        <div className="mt-5 divide-y divide-line/80 border-t border-line/80">
          {previewAbout.principles.map((principle, index) => (
            <article key={principle.title} className="grid gap-3 py-5 sm:grid-cols-[2rem_1fr] sm:gap-5">
              <span className="font-mono text-[0.6rem] text-ink-muted">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-sm font-medium text-ink">{principle.title}</h3>
                <p className="mt-1 max-w-[58ch] text-sm leading-6 text-ink-muted">{principle.description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-10 flex flex-wrap items-center gap-5 border-t border-line/80 pt-5 text-sm">
        <Link href="/" className="inline-flex items-center gap-1.5 text-ink-muted transition-colors hover:text-ink">
          <ArrowUpLeft aria-hidden="true" className="size-4" strokeWidth={1.7} />
          Home
        </Link>
        <a href={`mailto:${previewProfile.email}`} className="text-ink-muted transition-colors hover:text-ink">Email</a>
        <Link href={previewProfile.resumeUrl} className="text-ink-muted transition-colors hover:text-ink">Resume</Link>
      </div>
    </PublicContainer>
  );
}
