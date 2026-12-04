import type { Metadata } from "next";
import { PublicContainer } from "@/components/ui/public-container";
import { ContactTabs } from "@/features/contact/components/contact-tabs";
import { getSiteView } from "@/server/portfolio/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Anmol Singh about software engineering roles, freelance work, or collaborations.",
};

export default async function ContactPage() {
  const site = await getSiteView();

  return (
    <section aria-labelledby="contact-heading" className="pb-28 pt-10 sm:pb-32">
      <h1 id="contact-heading" className="sr-only">Contact</h1>
      <PublicContainer className="max-w-[72rem]">
        <ContactTabs profile={site.profile} portrait={site.hero.portrait} />
      </PublicContainer>
    </section>
  );
}
