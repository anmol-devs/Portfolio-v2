import type { AnchorHTMLAttributes, ReactNode } from "react";
import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BottomDock } from "@/components/layout/bottom-dock";

const pathname = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => pathname(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("BottomDock", () => {
  beforeEach(() => {
    pathname.mockReset();
  });

  it("renders exactly five primary links in the approved order", () => {
    pathname.mockReturnValue("/");
    render(<BottomDock />);

    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = within(nav).getAllByRole("link");

    expect(links).toHaveLength(5);
    expect(links.map((link) => link.textContent)).toEqual(["Home", "Projects", "Resume", "Contact", "About"]);
  });

  it("marks the Home route as current", () => {
    pathname.mockReturnValue("/");
    render(<BottomDock />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "About" })).not.toHaveAttribute("aria-current");
  });

  it("marks the About route as current", () => {
    pathname.mockReturnValue("/about");
    render(<BottomDock />);

    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });
});
