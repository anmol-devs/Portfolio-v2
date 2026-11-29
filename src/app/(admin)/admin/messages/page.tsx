import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MessagesTable } from "@/features/admin/messages/components/messages-table";
import { requireAdmin } from "@/server/auth/access";
import { getMessageCounts, getMessagesForAdmin } from "@/server/contact/queries";

export const instant = false;

export default async function AdminMessagesPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const filter = params.filter === "unread" || params.filter === "replied" ? params.filter : "all";
  const [messages, counts] = await Promise.all([getMessagesForAdmin({ query, filter }), getMessageCounts()]);

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader eyebrow="Content management" title="Messages." description="Read contact submissions, inspect email delivery state and reply through Resend." />
      <div className="mt-8 grid grid-cols-3 gap-3 sm:max-w-xl">
        {[["Total", counts.total], ["Unread", counts.unread], ["Replied", counts.replied]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line/70 bg-surface p-4"><p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{label}</p><p className="mt-2 font-display text-3xl text-ink">{value}</p></div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {(["all", "unread", "replied"] as const).map((value) => <Link key={value} href={value === "all" ? "/admin/messages" : `/admin/messages?filter=${value}`} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm capitalize ${filter === value ? "border-ink text-ink" : "border-line text-ink-muted"}`}>{value}</Link>)}
        </div>
        <form action="/admin/messages" className="flex items-end gap-2">
          <input type="hidden" name="filter" value={filter} />
          <label htmlFor="message-search" className="sr-only">Search messages</label>
          <input id="message-search" name="q" defaultValue={query} placeholder="Search messages" className="min-h-11 w-52 rounded-xl border border-line bg-canvas px-3 text-sm text-ink outline-none focus:border-accent" />
          <button type="submit" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Search</button>
        </form>
      </div>
      <div className="mt-5"><MessagesTable messages={messages} /></div>
    </Container>
  );
}
