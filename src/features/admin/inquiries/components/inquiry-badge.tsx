import { CalendarDays, MessageSquare } from "lucide-react";
import { AdminBadge, type AdminBadgeTone } from "@/features/admin/components/admin-badge";
import type { ContactInquiryType, ContactMessageAdminData } from "@/server/contact/types";

export function InquiryTypeBadge({ type }: { type: ContactInquiryType }) {
  const booking = type === "book_call";
  return (
    <AdminBadge tone={booking ? "info" : "neutral"} icon={booking ? CalendarDays : MessageSquare}>
      {booking ? "Book a Call" : "Direct Contact"}
    </AdminBadge>
  );
}

export function notificationBadgeMeta(status: ContactMessageAdminData["notificationStatus"]): { label: string; tone: AdminBadgeTone } {
  if (status === "sent") return { label: "Sent", tone: "success" };
  if (status === "failed") return { label: "Failed", tone: "danger" };
  return { label: "Pending", tone: "warning" };
}

export function InquiryNotificationBadge({
  status,
  prefix,
}: {
  status: ContactMessageAdminData["notificationStatus"];
  prefix?: string;
}) {
  const meta = notificationBadgeMeta(status);
  return (
    <AdminBadge tone={meta.tone} dot>
      {prefix ? `${prefix} ${meta.label}` : meta.label}
    </AdminBadge>
  );
}
