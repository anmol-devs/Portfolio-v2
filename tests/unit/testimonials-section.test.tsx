import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestimonialsSection } from "@/features/public-home/components/testimonials-section";

vi.mock("motion/react", async () => {
  const React = await import("react");
  const motion = new Proxy(
    {},
    {
      get: (_target, tag: string) => {
        const MockMotion = React.forwardRef<HTMLElement, Record<string, unknown> & { children?: React.ReactNode }>((props, ref) => {
          const { initial, animate, whileInView, viewport, transition, ...elementProps } = props;
          void initial;
          void animate;
          void whileInView;
          void viewport;
          void transition;
          return React.createElement(tag, { ...elementProps, ref }, elementProps.children as React.ReactNode);
        });
        MockMotion.displayName = `Motion(${tag})`;
        return MockMotion;
      },
    },
  );

  return {
    motion,
    useReducedMotion: () => false,
  };
});

describe("TestimonialsSection", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", {
      configurable: true,
      get: () => 320,
    });
  });

  it("renders the Kind words empty state and toggles the folder accessibly", () => {
    const { container } = render(<TestimonialsSection testimonials={[]} />);

    expect(screen.getByRole("heading", { name: "Kind words" })).toBeVisible();
    expect(screen.getByText("Wall of")).toBeVisible();
    expect(screen.getByText("Love")).toBeVisible();
    expect(screen.getByText("Oops..There are no testimonials")).toBeVisible();
    expect(screen.getByText("Be the first one to add a testimonial")).toBeVisible();

    const folder = screen.getByRole("button", { name: "Open testimonial folder" });
    expect(folder).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(folder);
    expect(screen.getByRole("button", { name: "Close testimonial folder" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "Close testimonial folder" }));
    expect(screen.getByRole("button", { name: "Open testimonial folder" })).toHaveAttribute("aria-expanded", "false");

    expect(screen.getByRole("button", { name: "Add Testimonial" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Add Testimonial" })).not.toBeInTheDocument();
    expect(container.querySelector('svg path[d^="M104.615"]')).not.toBeNull();
  });

  it("renders populated testimonial cards with rich marks and initials fallback", () => {
    render(
      <TestimonialsSection
        testimonials={[
          {
            id: "testimonial-1",
            authorName: "Aarav Sharma",
            authorRole: "Product Lead",
            authorCompany: "Acme",
            quoteRich: [
              { text: "The ", marks: [] },
              { text: "clearest product thinking", marks: ["emphasis", "underline"] },
              { text: " I have worked with.", marks: [] },
            ],
          },
        ]}
      />,
    );

    expect(screen.getByText("Aarav Sharma")).toBeVisible();
    expect(screen.getByText("Product Lead · Acme")).toBeVisible();
    const highlighted = screen.getByText("clearest product thinking");
    expect(highlighted).toHaveClass("prose-emphasis");
    expect(highlighted).toHaveClass("underline");
    expect(screen.getByText("AS")).toBeVisible();
    expect(screen.queryByText("Oops..There are no testimonials")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open testimonial folder" })).not.toBeInTheDocument();
  });
});
