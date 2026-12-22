import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AboutForm } from "@/features/admin/content/components/about-form";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { requireAdmin } from "@/server/auth/access";
import { getHomepageAboutForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminAboutPage() {
  await requireAdmin();
  const about = await getHomepageAboutForAdmin();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Content management"
        title="About section."
        description="Edit the heading and two highlighted paragraphs shown in the About section on the homepage."
        actions={<Link href="/#about" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">View on homepage</Link>}
      />
      <div className="mt-6"><AboutForm about={about} /></div>
    </AdminContainer>
  );
}
