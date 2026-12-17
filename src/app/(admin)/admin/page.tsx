import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { AdminDashboard } from "@/features/admin/dashboard/components/admin-dashboard";
import { requireAdmin } from "@/server/auth/access";
import { getDashboardSnapshots } from "@/server/admin/analytics/queries";

export const instant = false;

export default async function AdminDashboardPage() {
  await requireAdmin();
  const { snapshots, inbox } = await getDashboardSnapshots([7, 30, 90]);

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Overview"
        title="Dashboard."
        description="Portfolio performance, inquiry flow, content readiness, and publishing health at a glance."
        actions={
          <span className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-surface px-3.5 text-xs text-ink-muted md:hidden">
            <span aria-hidden="true" className={inbox.unread > 0 ? "size-1.5 rounded-full bg-accent" : "size-1.5 rounded-full bg-success"} />
            {inbox.unread > 0 ? `${inbox.unread} unread inquiries` : "Inbox clear"}
          </span>
        }
      />
      <div className="mt-6"><AdminDashboard snapshots={snapshots} /></div>
    </AdminContainer>
  );
}
