import type { AnchorHTMLAttributes, ReactNode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BottomDock } from "@/components/layout/bottom-dock";

const pathname = vi.fn();
const push = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => pathname(),
  useRouter: () => ({ push }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe("BottomDock", () => {
  beforeEach(() => {
    pathname.mockReset();
    push.mockReset();
    window.history.replaceState({}, "", "/");
  });

  it("renders exactly four primary links in the approved order", () => {
    pathname.mockReturnValue("/");
    render(<BottomDock />);

    const nav = screen.getByRole("navigation", { name: "Primary" });
    const links = within(nav).getAllByRole("link");

    expect(links).toHaveLength(4);
    expect(links.map((link) => link.textContent)).toEqual(["Home", "Projects", "Resume", "Contact"]);
  });

  it("marks the Home route as current", () => {
    pathname.mockReturnValue("/");
    render(<BottomDock />);

    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Projects" })).not.toHaveAttribute("aria-current");
  });

  it("marks the Resume route as current", () => {
    pathname.mockReturnValue("/resume");
    render(<BottomDock />);

    expect(screen.getByRole("link", { name: "Resume" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("marks the Contact route as current", () => {
    pathname.mockReturnValue("/contact");
    render(<BottomDock />);

    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });

  it("does not mark a dock item current on a non-dock route", () => {
    pathname.mockReturnValue("/about");
    render(<BottomDock />);

    const navigation = screen.getByRole("navigation", { name: "Primary" });
    expect(navigation).toHaveAttribute("data-active", "false");
    expect(within(navigation).queryAllByRole("link").some((link) => link.hasAttribute("aria-current"))).toBe(false);
  });

  it("keeps the deferred theme switch visible and disabled", () => {
    pathname.mockReturnValue("/");
    render(<BottomDock />);

    const toggle = screen.getByRole("button", { name: "Switch to light theme" });
    expect(toggle).toHaveAttribute("aria-disabled", "true");
    expect(toggle).toHaveAttribute("data-theme-toggle", "dark");
  });

  it("renders the liquid glass lens dock around the navigation items", () => {
    pathname.mockReturnValue("/");
    const { container } = render(<BottomDock />);

    const navigation = screen.getByRole("navigation", { name: "Primary" });
    expect(navigation).toHaveClass("liquid-nav");
    expect(navigation).toHaveAttribute("data-tone", "dark");
    expect(navigation).toHaveAttribute("data-dock", "liquid");
    expect(navigation).toHaveAttribute("data-active-index", "0");
    expect(container.querySelector(".liquid-glass")).toBeInTheDocument();
    expect(container.querySelector("canvas.liquid-water")).toBeInTheDocument();
    expect(container.querySelectorAll(".liquid-item")).toHaveLength(4);
    expect(container.querySelectorAll(".liquid-icon")).toHaveLength(4);
    expect(container.querySelector(".orbit-dock")).not.toBeInTheDocument();
  });

  it("moves the selected state in the same frame as a skipped-item liquid transition", () => {
    pathname.mockReturnValue("/");
    render(
      <div onClickCapture={(event) => event.preventDefault()}>
        <BottomDock />
      </div>,
    );

    fireEvent.click(screen.getByRole("link", { name: "Contact" }));

    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
  });
});
