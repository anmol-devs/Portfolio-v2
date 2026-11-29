import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { SettingsForm } from "@/features/admin/content/components/settings-form";
import { requireAdmin } from "@/server/auth/access";
import { getSettingsForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await getSettingsForAdmin();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Content management"
        title="Portfolio settings."
        description="Manage the identity, hero, contact, metadata and section labels that frame the public portfolio."
        actions={<Link href="/" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">View public site</Link>}
      />
      <div className="mt-10"><SettingsForm settings={settings} /></div>
    </Container>
  );
}
