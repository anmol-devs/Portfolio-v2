import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AboutForm } from "@/features/admin/content/components/about-form";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { requireAdmin } from "@/server/auth/access";
import { getAboutForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminAboutPage() {
  await requireAdmin();
  const about = await getAboutForAdmin();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Content management"
        title="About page."
        description="Edit the biography, education, current focus and working principles shown on the dedicated About route."
        actions={<Link href="/about" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">View About</Link>}
      />
      <div className="mt-6"><AboutForm about={about} /></div>
    </AdminContainer>
  );
}
