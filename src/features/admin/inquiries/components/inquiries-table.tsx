import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { InquiryNotificationBadge, InquiryTypeBadge } from "@/features/admin/inquiries/components/inquiry-badge";
import type { ContactMessageAdminData } from "@/server/contact/types";
import { cn } from "@/lib/cn";

function formatReceived(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function formatBooking(date: string, time: string) {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(`${date}T12:00:00.000+05:30`));
  return `${formattedDate} · ${time} IST`;
}

export function InquiriesTable({ messages }: { messages: ContactMessageAdminData[] }) {
  if (messages.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/12 bg-surface p-10 text-center">
        <p className="font-geist text-lg font-semibold text-ink">No inquiries found.</p>
        <p className="mt-2 text-sm text-ink-muted">Try a different type, status or search term.</p>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-[24px] border border-white/[0.08] bg-surface md:block">
        <table className="w-full min-w-[64rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] text-[0.68rem] text-ink-muted">
              <th className="px-5 py-3.5 font-medium">From</th>
              <th className="px-4 py-3.5 font-medium">Type</th>
              <th className="px-4 py-3.5 font-medium">Details</th>
              <th className="px-4 py-3.5 font-medium">Email delivery</th>
              <th className="px-4 py-3.5 font-medium">Received</th>
              <th className="px-5 py-3.5 text-right font-medium">Open</th>
            </tr>
          </thead>
          <tbody>
            {messages.map((message) => (
              <tr key={message.id} className={cn("border-b border-white/[0.06] last:border-0", !message.isRead && "bg-white/[0.018]")}>
                <td className="px-5 py-4">
                  <div className="flex items-start gap-2.5">
                    <span aria-hidden="true" className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", message.isRead ? "bg-white/15" : "bg-accent")} />
                    <div className="min-w-0">
                      <Link href={`/admin/inquiries/${message.id}`} className="font-medium text-ink underline-offset-4 hover:underline">{message.name}</Link>
                      <p className="mt-1 truncate text-xs text-ink-muted">{message.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4"><InquiryTypeBadge type={message.type} /></td>
                <td className="max-w-[22rem] px-4 py-4">
                  <p className="truncate text-sm font-medium text-ink">{message.booking ? formatBooking(message.booking.date, message.booking.time) : message.subject || "Website contact"}</p>
                  <p className="mt-1 truncate text-xs text-ink-muted">{message.message}</p>
                </td>
                <td className="px-4 py-4"><InquiryNotificationBadge status={message.notificationStatus} /></td>
                <td className="px-4 py-4 text-xs text-ink-muted">{formatReceived(message.createdAt)}</td>
                <td className="px-5 py-4 text-right"><Link href={`/admin/inquiries/${message.id}`} className="inline-flex min-h-10 items-center gap-1.5 text-sm text-ink-muted underline underline-offset-4 transition-colors hover:text-ink">Read <ArrowUpRight aria-hidden="true" className="size-3.5" /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {messages.map((message) => (
          <Link key={message.id} href={`/admin/inquiries/${message.id}`} className={cn("block rounded-[22px] border border-white/[0.08] bg-surface p-4", !message.isRead && "border-l-2 border-l-accent")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{message.name}</p>
                <p className="mt-0.5 truncate text-xs text-ink-muted">{message.email}</p>
              </div>
              <InquiryTypeBadge type={message.type} />
            </div>
            <p className="mt-3 truncate text-sm font-medium text-ink">{message.booking ? formatBooking(message.booking.date, message.booking.time) : message.subject || "Website contact"}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-muted">{message.message}</p>
            <div className="mt-3 flex items-center justify-between gap-3 text-[0.65rem] text-ink-muted">
              <span>{formatReceived(message.createdAt)}</span>
              <InquiryNotificationBadge status={message.notificationStatus} />
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
