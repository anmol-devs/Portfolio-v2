import type { AnchorHTMLAttributes, ImgHTMLAttributes, ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { previewProjects } from "@/features/public-home/data/preview-content";
import { ProjectIndex } from "@/features/public-home/components/projects-index";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string; children: ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ alt }: ImgHTMLAttributes<HTMLImageElement> & { fill?: boolean; priority?: boolean }) => <span role="img" aria-label={alt || undefined} />,
}));

vi.mock("motion/react", async () => {
  const React = await import("react");
  const noopMotionValue = { get: () => 0, set: () => undefined, jump: () => undefined };
  const motion = new Proxy(
    {},
    {
      get: (_target, tag: string) => {
        const MockMotion = React.forwardRef<HTMLElement, Record<string, unknown> & { children?: ReactNode }>((props, ref) => {
          const { initial, animate, transition, children, ...elementProps } = props;
          void initial;
          void animate;
          void transition;
          return React.createElement(tag, { ...elementProps, ref }, children as ReactNode);
        });
        MockMotion.displayName = `Motion(${tag})`;
        return MockMotion;
      },
    },
  );

  return {
    motion,
    useMotionValue: () => noopMotionValue,
    useSpring: (value: unknown) => value,
    useTransform: () => 0,
    useVelocity: () => 0,
  };
});

describe("ProjectIndex", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
      matches: query.includes("hover"),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));
  });

  it("renders one native project link per project with category and status", () => {
    const { container } = render(<ProjectIndex projects={previewProjects} title="Projects" />);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(previewProjects.length);
    expect(links[0]).toHaveAccessibleName(/Crodonian.*Company website.*Live/i);
    expect(links[1]).toHaveAccessibleName(/StayWise\.ai.*Full-stack app.*Live/i);
    expect(screen.queryByRole("button", { name: "Grid view" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "List view" })).not.toBeInTheDocument();
    expect(container.querySelector("[data-project-index]")).toHaveAttribute("data-active-project", "none");
    expect(container.querySelector("[data-project-hover-card]")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("[data-project-cover]")).toHaveLength(previewProjects.length);
  });

  it("keeps the empty state inside the interactive index", () => {
    render(<ProjectIndex projects={[]} title="Projects" />);

    expect(screen.getByText("No published projects yet.")).toBeVisible();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
