import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { SettingsForm } from "@/features/admin/content/components/settings-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getSettingsForAdmin, getSettingsMediaOptions, getSocialLinksForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireAdmin();
  const [params, settings, socialLinks, mediaOptions] = await Promise.all([
    searchParams,
    getSettingsForAdmin(),
    getSocialLinksForAdmin(),
    getSettingsMediaOptions(),
  ]);

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Settings"
        title="Settings."
        description="Manage contact details, core and custom URLs, highlighted homepage prose, resume and hero media, and search metadata."
        actions={<Link href="/" target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">View public site</Link>}
      />
      <div className="mt-6">
        <SettingsForm
          settings={settings}
          socialLinks={socialLinks}
          imageOptions={mediaOptions.imageOptions}
          resumeOptions={mediaOptions.resumeOptions}
          uploadEnabled={isBlobConfigured()}
          initialTab={params.tab}
        />
      </div>
    </AdminContainer>
  );
}
