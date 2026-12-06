import { HalftoneWordmarkFooter } from "@/components/layout/halftone-wordmark-footer";
import { SocialLinks } from "@/features/public-home/components/social-links";
import type { ProfileView } from "@/features/public-home/types";

const COPYRIGHT_YEAR = 2026;

export function SiteFooter({
  profile,
  wordmark,
  fontFamily,
}: {
  profile: ProfileView;
  wordmark: string;
  fontFamily: string;
}) {
  return (
    <footer aria-label="Site footer" className="site-footer">
      <div className="mx-auto w-[calc(100%_-_2rem)] max-w-[71rem] border-t border-line/70 py-4 sm:py-5 lg:max-w-[62rem]">
        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[1fr_auto]">
          <p className="flex items-center justify-between gap-3 font-geist text-[0.67rem] uppercase leading-5 tracking-[0.14em] text-ink-muted sm:justify-start sm:gap-0">
            <span className="text-ink/85">© <time dateTime={String(COPYRIGHT_YEAR)}>{COPYRIGHT_YEAR}</time> ANMOL S</span>
            <span aria-hidden="true" className="hidden text-line sm:mx-2 sm:inline">/</span>
            <span className="text-right sm:text-left">All rights reserved.</span>
          </p>
          <SocialLinks links={profile.socials} className="justify-self-center sm:-mr-2 sm:justify-self-end" />
        </div>
      </div>

      <HalftoneWordmarkFooter
        wordmark={wordmark}
        fontFamily={fontFamily}
        className="lg:mx-auto lg:w-[calc(100%_-_2rem)] lg:max-w-[62rem]"
      />
    </footer>
  );
}
