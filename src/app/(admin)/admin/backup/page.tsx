import { AdminPlaceholder } from "@/features/admin/components/admin-placeholder";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function AdminBackupPage() {
  await requireAdmin();
  return <AdminPlaceholder title="Backups." description="Encrypted database export and restore guidance will be added here." />;
}
