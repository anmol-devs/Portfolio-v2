import type { Metadata } from "next";
import { PublicContainer } from "@/components/ui/public-container";
import { ContactMasthead } from "@/features/contact/components/contact-masthead";
import { ContactTabs } from "@/features/contact/components/contact-tabs";
import { getSiteView } from "@/server/portfolio/queries";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact Anmol Singh about software engineering roles, freelance work, or collaborations.",
};

export default async function ContactPage() {
  const site = await getSiteView();

  return (
    <section aria-labelledby="contact-heading" className="pb-28 pt-[6.5rem] sm:pb-32">
      <PublicContainer className="max-w-[72rem]">
        <ContactMasthead profile={site.profile} />
        <div className="mt-8 sm:mt-10">
          <ContactTabs profile={site.profile} portrait={site.hero.portrait} />
        </div>
      </PublicContainer>
    </section>
  );
}
