import type { Metadata } from "next";
import { BottomDock } from "@/components/layout/bottom-dock";
import { HalftoneWordmarkFooter } from "@/components/layout/halftone-wordmark-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { wordmarkFont } from "@/lib/fonts";
import { getSiteView } from "@/server/portfolio/queries";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteView();

  return {
    metadataBase: new URL(site.seo.canonicalBaseUrl),
    title: {
      default: site.seo.title,
      template: `%s | ${site.profile.name}`,
    },
    description: site.seo.description,
    applicationName: site.profile.name,
    authors: [{ name: site.profile.name }],
    creator: site.profile.name,
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getSiteView();
  const wordmark = site.profile.name.trim().split(/\s+/)[0]?.toLowerCase() ?? "anmol";

  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <PublicHeader />
      <BottomDock />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <HalftoneWordmarkFooter
        wordmark={wordmark}
        fontFamily={wordmarkFont.style.fontFamily}
      />
    </>
  );
}
