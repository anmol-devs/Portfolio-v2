import type { Metadata } from "next";
import { PublicContainer } from "@/components/ui/public-container";

export const metadata: Metadata = {
  title: "Privacy",
  description: "Privacy information for Anmol Singh's portfolio.",
};

export default function PrivacyPage() {
  return (
    <PublicContainer className="pb-16 pt-4 sm:pt-6">
      <p className="font-mono text-[0.6rem] uppercase tracking-[0.16em] text-ink-muted">Privacy</p>
      <h1 className="mt-4 max-w-[12ch] font-display text-[2.8rem] italic leading-[0.94] tracking-[-0.045em] sm:text-[4.2rem]">Privacy, before tracking.</h1>
      <p className="mt-6 max-w-[58ch] text-sm leading-7 text-ink-muted">
        Google Analytics will load only after explicit consent. Contact messages will be stored securely so they can be answered, and analytics decisions will be counted without sending analytics data to Google when declined.
      </p>
      <div className="mt-10 border-t border-line/80 pt-6">
        <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">Phase 3</p>
        <p className="mt-3 max-w-[58ch] text-sm leading-7 text-ink-muted">The final privacy notice will be added with the analytics consent and contact implementation.</p>
      </div>
    </PublicContainer>
  );
}
