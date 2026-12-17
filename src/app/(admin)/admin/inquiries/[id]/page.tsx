import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Mail, MailOpen, MessageSquare } from "lucide-react";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ReplyForm } from "@/features/admin/messages/components/reply-form";
import { requireAdmin } from "@/server/auth/access";
import { isEmailConfigured } from "@/server/email/resend";
import { setMessageReadAction } from "@/server/contact/actions";
import { getMessageForAdmin } from "@/server/contact/queries";

export const instant = false;

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

function formatBooking(date: string, time: string) {
  const day = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(`${date}T12:00:00.000+05:30`));
  return `${day} at ${time} (IST)`;
}

export default async function InquiryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const message = await getMessageForAdmin(id);
  if (!message) notFound();
  const isBooking = message.type === "book_call";
  const title = isBooking ? `Book a Call from ${message.name}` : message.subject || `Direct Contact from ${message.name}`;

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow={isBooking ? "Book a Call inquiry" : "Direct Contact inquiry"}
        title={title}
        description={`From ${message.name} · ${message.email} · ${formatDateTime(message.createdAt)}`}
        actions={<Link href="/admin/inquiries" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to inquiries</Link>}
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.6fr)]">
        <AdminPanel title="Inquiry" description={formatDateTime(message.createdAt)}>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-canvas px-3 py-1.5 text-xs font-medium text-ink">
              {isBooking ? <CalendarDays aria-hidden="true" className="size-3.5 text-focus" /> : <MessageSquare aria-hidden="true" className="size-3.5 text-ink-muted" />}
              {isBooking ? "Book a Call" : "Direct Contact"}
            </span>
            {!message.isRead ? <span className="rounded-full border border-accent/35 px-2.5 py-1 text-[0.62rem] text-accent">Unread</span> : null}
            {message.repliedAt ? <span className="rounded-full border border-success/35 px-2.5 py-1 text-[0.62rem] text-success">Replied {formatDateTime(message.repliedAt)}</span> : null}
          </div>

          {message.booking ? (
            <div className="mb-5 rounded-2xl border border-white/10 bg-canvas p-4">
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">Requested call slot</p>
              <p className="mt-2 font-geist text-xl font-semibold tracking-[-0.02em] text-ink">{formatBooking(message.booking.date, message.booking.time)}</p>
              <p className="mt-1 text-xs text-ink-muted">Time zone: {message.booking.timezone}</p>
            </div>
          ) : message.subject ? (
            <div className="mb-5 rounded-2xl border border-white/10 bg-canvas p-4">
              <p className="font-mono text-[0.58rem] uppercase tracking-[0.14em] text-ink-muted">Subject</p>
              <p className="mt-2 text-sm font-medium text-ink">{message.subject}</p>
            </div>
          ) : null}

          <p className="whitespace-pre-wrap text-base leading-7 text-ink-muted">{message.message}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-4 text-xs text-ink-muted">
            <a href={`mailto:${message.email}`} className="inline-flex items-center gap-1.5 text-ink underline underline-offset-4"><Mail aria-hidden="true" className="size-3.5" />{message.email}</a>
            <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono uppercase tracking-[0.1em]">Email: {message.notificationStatus}</span>
            {message.notificationError ? <span className="w-full text-red-300">Delivery note: {message.notificationError}</span> : null}
          </div>

          <form action={setMessageReadAction} className="mt-5">
            <input type="hidden" name="messageId" value={message.id} />
            <input type="hidden" name="read" value={message.isRead ? "false" : "true"} />
            <button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/10 bg-canvas px-4 text-sm text-ink-muted transition-colors hover:text-ink">
              {message.isRead ? <Mail aria-hidden="true" className="size-4" /> : <MailOpen aria-hidden="true" className="size-4" />}
              {message.isRead ? "Mark unread" : "Mark read"}
            </button>
          </form>
        </AdminPanel>

        <AdminPanel title="Reply" description={isEmailConfigured() ? "The visitor receives a plain-text email reply." : "Add Resend credentials to enable replies."}>
          {!isEmailConfigured() ? <p className="mb-4 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-xs leading-5 text-ink-muted">Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in `.env.local` to send replies.</p> : null}
          <ReplyForm messageId={message.id} disabled={!isEmailConfigured()} />
        </AdminPanel>
      </div>

      <AdminPanel title="Delete inquiry" description="Permanent deletion requires double approval and removes the message record from MongoDB." className="mt-5 border-red-400/20">
        <DoubleApprovalDelete
          entityType="inquiry"
          entityId={message.id}
          entityTitle={message.name}
          description={`Permanently delete the ${isBooking ? "Book a Call" : "Direct Contact"} inquiry from ${message.name} (${message.email})? This does not affect any email already delivered.`}
          redirectTo="/admin/inquiries"
          triggerLabel="Delete this inquiry"
        />
      </AdminPanel>
    </AdminContainer>
  );
}
