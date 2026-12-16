import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function AdminBackupPage() {
  await requireAdmin();
  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Operations"
        title="Backups."
        description="Backup and recovery operations remain available in the admin shell without changing public site behavior."
      />
      <div className="mt-6">
        <AdminPanel title="Database backups" description="Encrypted database export and restore guidance is not yet configured in this environment.">
          <p className="max-w-[64ch] text-sm leading-6 text-ink-muted">
            MongoDB content remains the source of truth for the public portfolio and admin workflows. Keep using the existing protected operational process until backup export is enabled.
          </p>
        </AdminPanel>
      </div>
    </AdminContainer>
  );
}
