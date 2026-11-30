import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteFooter } from "@/components/layout/site-footer";
import { previewProfile } from "@/features/public-home/data/preview-content";

vi.mock("@/components/layout/halftone-wordmark-footer", () => ({
  HalftoneWordmarkFooter: ({ wordmark }: { wordmark: string }) => (
    <div role="img" aria-label={`${wordmark} wordmark`} />
  ),
}));

describe("SiteFooter", () => {
  it("renders copyright, availability, and active social links", () => {
    render(<SiteFooter profile={previewProfile} wordmark="anmol" fontFamily="sans-serif" />);

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent("© 2026 ANMOL S");
    expect(footer).toHaveTextContent("All rights reserved.");
    expect(within(footer).getByRole("img", { name: "anmol wordmark" })).toBeInTheDocument();
    expect(within(footer).getAllByRole("link")).toHaveLength(previewProfile.socials.length);
    expect(within(footer).getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      previewProfile.socials.find((social) => social.platform === "LinkedIn")?.href,
    );
  });
});
