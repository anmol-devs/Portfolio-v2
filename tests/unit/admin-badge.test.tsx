import { AudioLines } from "lucide-react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AdminBadge } from "@/features/admin/components/admin-badge";
import {
  InquiryNotificationBadge,
  InquiryTypeBadge,
  notificationBadgeMeta,
} from "@/features/admin/inquiries/components/inquiry-badge";

describe("AdminBadge", () => {
  it("renders a compact, non-shrinking capsule with a semantic tone", () => {
    render(<AdminBadge tone="success">Published</AdminBadge>);
    const badge = screen.getByText("Published").closest("[data-admin-badge]");

    expect(badge).toHaveAttribute("data-tone", "success");
    expect(badge).toHaveClass("shrink-0", "min-h-6", "text-[11px]", "bg-success/[0.11]", "text-success");
  });

  it("supports compact metadata badges and decorative status icons", () => {
    const { container } = render(
      <AdminBadge size="sm" tone="info" dot icon={AudioLines}>
        Audio ready
      </AdminBadge>,
    );
    const badge = screen.getByText("Audio ready").closest("[data-admin-badge]");

    expect(badge).toHaveClass("min-h-5", "bg-focus/[0.11]", "text-focus");
    expect(badge?.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
  });

  it("maps inquiry notification states to human labels and tones", () => {
    expect(notificationBadgeMeta("pending")).toEqual({ label: "Pending", tone: "warning" });
    expect(notificationBadgeMeta("sent")).toEqual({ label: "Sent", tone: "success" });
    expect(notificationBadgeMeta("failed")).toEqual({ label: "Failed", tone: "danger" });
  });

  it("renders inquiry type and email delivery badges", () => {
    render(
      <>
        <InquiryTypeBadge type="book_call" />
        <InquiryTypeBadge type="direct_contact" />
        <InquiryNotificationBadge status="sent" prefix="Email:" />
      </>,
    );

    expect(screen.getByText("Book a Call").closest("[data-admin-badge]")).toHaveAttribute("data-tone", "info");
    expect(screen.getByText("Direct Contact").closest("[data-admin-badge]")).toHaveAttribute("data-tone", "neutral");
    expect(screen.getByText("Email: Sent").closest("[data-admin-badge]")).toHaveAttribute("data-tone", "success");
  });
});
