import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { InquiriesTable } from "@/features/admin/inquiries/components/inquiries-table";
import { InquiryFilters } from "@/features/admin/inquiries/components/inquiry-filters";
import { requireAdmin } from "@/server/auth/access";
import { getMessageCounts, getMessagesForInquiries, type MessageFilter, type MessageTypeFilter } from "@/server/contact/queries";

export const instant = false;

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string; type?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const filter: MessageFilter = params.filter === "unread" || params.filter === "replied" ? params.filter : "all";
  const type: MessageTypeFilter = params.type === "book_call" || params.type === "direct_contact" ? params.type : "all";
  const [messages, counts] = await Promise.all([
    getMessagesForInquiries({ query, filter, type }),
    getMessageCounts(),
  ]);

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Inbox"
        title="Inquiries."
        description="Read incoming Book a Call and Direct Contact inquiries, inspect delivery state, reply through Resend, and remove records with double approval."
        actions={
          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-surface px-3.5 text-xs text-ink-muted md:hidden">
            <span aria-hidden="true" className={counts.unread > 0 ? "size-1.5 rounded-full bg-accent" : "size-1.5 rounded-full bg-success"} />
            {counts.unread > 0 ? `${counts.unread} unread` : "Inbox clear"}
          </span>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          ["Total inquiries", counts.total, "all time"],
          ["Book a Call", counts.bookCall, `${counts.bookCallUnread} unread`],
          ["Direct Contact", counts.directContact, `${counts.directContactUnread} unread`],
          ["Replied", counts.replied, "through Resend"],
        ].map(([label, value, note], index) => (
          <div key={String(label)} className={index === 0 ? "min-w-0 rounded-[24px] border border-white/10 bg-[#121210] p-4 sm:p-5" : "min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-4 sm:p-5"}>
            <p className="font-mono text-[0.54rem] uppercase leading-4 tracking-[0.12em] text-ink-muted sm:text-[0.58rem] sm:tracking-[0.14em]">{label}</p>
            <p className="mt-3 font-geist text-2xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-3xl">{value}</p>
            <p className="mt-2 text-[11px] leading-4 text-ink-muted sm:text-xs sm:leading-5">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <InquiryFilters type={type} filter={filter} query={query} counts={counts} />
      </div>
      <div className="mt-5"><InquiriesTable messages={messages} /></div>
    </AdminContainer>
  );
}
