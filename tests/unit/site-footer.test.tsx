import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteFooter } from "@/components/layout/site-footer";
import { previewProfile } from "@/features/public-home/data/preview-content";

vi.mock("@/components/layout/signature-mark", () => ({
  SignatureMark: () => <div role="img" aria-label="Anmol signature" />,
}));

describe("SiteFooter", () => {
  it("renders availability, email, booking, and the closing note", () => {
    render(<SiteFooter profile={previewProfile} />);

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent("Open to work, internship or freelance.");
    expect(within(footer).getByRole("img", { name: "Anmol signature" })).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: previewProfile.email })).toHaveAttribute(
      "href",
      `mailto:${previewProfile.email}`,
    );
    expect(within(footer).getByRole("link", { name: "Book a 15-minute call" })).toHaveAttribute("href", "/contact");
    expect(footer).toHaveTextContent("Made with passion and love");
    expect(within(footer).getAllByRole("link")).toHaveLength(2);
  });
});
