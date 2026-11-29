import Link from "next/link";
import { notFound } from "next/navigation";
import { MailOpen, Mail } from "lucide-react";
import { Container } from "@/components/ui/container";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ReplyForm } from "@/features/admin/messages/components/reply-form";
import { requireAdmin } from "@/server/auth/access";
import { isEmailConfigured } from "@/server/email/resend";
import { setMessageReadAction } from "@/server/contact/actions";
import { getMessageForAdmin } from "@/server/contact/queries";

export const instant = false;

export default async function MessageDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const message = await getMessageForAdmin(id);
  if (!message) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Messages"
        title={message.subject || "Contact message"}
        description={`From ${message.name} · ${message.email}`}
        actions={<Link href="/admin/messages" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Back to messages</Link>}
      />
      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.62fr)]">
        <AdminPanel title="Message" description={new Date(message.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}>
          <p className="whitespace-pre-wrap text-sm leading-7 text-ink-muted">{message.message}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line/60 pt-4 text-xs text-ink-muted">
            <a href={`mailto:${message.email}`} className="text-ink underline underline-offset-4">{message.email}</a>
            <span className="rounded-full border border-line px-2.5 py-1 font-mono uppercase tracking-[0.1em]">Email: {message.notificationStatus}</span>
            {message.repliedAt ? <span className="text-success">Replied {new Date(message.repliedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</span> : null}
          </div>
          {message.notificationError ? <p className="mt-3 text-xs leading-5 text-red-200">Delivery note: {message.notificationError}</p> : null}
          <form action={setMessageReadAction} className="mt-5">
            <input type="hidden" name="messageId" value={message.id} />
            <input type="hidden" name="read" value={message.isRead ? "false" : "true"} />
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm text-ink-muted">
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
    </Container>
  );
}
