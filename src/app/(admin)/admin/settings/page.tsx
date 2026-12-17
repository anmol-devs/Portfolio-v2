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
