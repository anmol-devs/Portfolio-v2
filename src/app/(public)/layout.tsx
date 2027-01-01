import type { Metadata } from "next";
import { BottomDock } from "@/components/layout/bottom-dock";
import { AnalyticsBeacon } from "@/components/layout/analytics-beacon";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicShell } from "@/components/layout/public-shell";
import { ScrollFadeEdge } from "@/components/layout/scroll-fade-edge";
import { SiteFooter } from "@/components/layout/site-footer";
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

  return (
    <PublicShell>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <PublicHeader />
      <BottomDock />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter profile={site.profile} />
      <ScrollFadeEdge />
      <AnalyticsBeacon />
    </PublicShell>
  );
}
