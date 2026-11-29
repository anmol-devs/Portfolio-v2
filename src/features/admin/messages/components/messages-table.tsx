import Link from "next/link";
import type { ContactMessageAdminData } from "@/server/contact/types";

const notificationClass = {
  sent: "border-success/40 text-success",
  pending: "border-accent/40 text-accent",
  failed: "border-red-400/40 text-red-200",
} as const;

export function MessagesTable({ messages }: { messages: ContactMessageAdminData[] }) {
  if (messages.length === 0) {
    return <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center"><p className="text-lg font-medium text-ink">No messages found.</p><p className="mt-2 text-sm text-ink-muted">New contact submissions appear here.</p></div>;
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line/70 bg-surface">
      <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
        <thead><tr className="border-b border-line text-xs text-ink-muted"><th className="px-4 py-3 font-medium">From</th><th className="px-4 py-3 font-medium">Message</th><th className="px-4 py-3 font-medium">Email delivery</th><th className="px-4 py-3 font-medium">Received</th><th className="px-4 py-3 text-right font-medium">Open</th></tr></thead>
        <tbody>
          {messages.map((message) => (
            <tr key={message.id} className={`border-b border-line/40 last:border-0 ${message.isRead ? "" : "bg-canvas/40"}`}>
              <td className="px-4 py-4"><Link href={`/admin/messages/${message.id}`} className="font-medium text-ink underline-offset-4 hover:underline">{message.name}</Link><p className="mt-1 text-xs text-ink-muted">{message.email}</p></td>
              <td className="px-4 py-4"><p className="max-w-[24rem] truncate font-medium text-ink">{message.subject || "No subject"}</p><p className="mt-1 max-w-[28rem] truncate text-xs text-ink-muted">{message.message}</p></td>
              <td className="px-4 py-4"><span className={`rounded-full border px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.1em] ${notificationClass[message.notificationStatus]}`}>{message.notificationStatus}</span></td>
              <td className="px-4 py-4 text-xs text-ink-muted">{new Date(message.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
              <td className="px-4 py-4 text-right"><Link href={`/admin/messages/${message.id}`} className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Read</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
