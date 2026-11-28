import Link from "next/link";
import { PublicContainer } from "@/components/ui/public-container";
import { SocialLinks } from "@/features/public-home/components/social-links";
import { previewProfile } from "@/features/public-home/data/preview-content";

export function SiteFooter() {
  return (
    <footer className="border-t border-line/60 pb-28 pt-8">
      <PublicContainer className="flex flex-col gap-6 text-sm text-ink-muted sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-medium text-ink">{previewProfile.name}</p>
          <p className="mt-1 font-mono text-[0.62rem] uppercase tracking-[0.15em]">Designed &amp; built with intent</p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <Link className="transition-colors hover:text-ink" href="/about">About</Link>
          <Link className="transition-colors hover:text-ink" href="/privacy">Privacy</Link>
          <SocialLinks links={previewProfile.socials} className="-my-2" />
        </div>
      </PublicContainer>
    </footer>
  );
}
