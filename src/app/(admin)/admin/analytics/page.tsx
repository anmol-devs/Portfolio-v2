import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminAnalytics } from "@/features/admin/analytics/components/admin-analytics";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { requireAdmin } from "@/server/auth/access";
import { getAnalyticsSnapshots } from "@/server/admin/analytics/queries";

export const instant = false;

export default async function AdminAnalyticsPage() {
  await requireAdmin();
  const { snapshots, inbox } = await getAnalyticsSnapshots([7, 30, 90, 365]);

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Analytics"
        title="Analytics."
        description="Traffic, sources, top pages, devices, and inquiry conversion from first-party aggregate counters."
        actions={
          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-surface px-3.5 text-xs text-ink-muted md:hidden">
            <span aria-hidden="true" className={inbox.unread > 0 ? "size-1.5 rounded-full bg-accent" : "size-1.5 rounded-full bg-success"} />
            {inbox.unread > 0 ? `${inbox.unread} unread inquiries` : "Inbox clear"}
          </span>
        }
      />
      <div className="mt-6"><AdminAnalytics snapshots={snapshots} /></div>
    </AdminContainer>
  );
}
