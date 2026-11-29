import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { SocialLinkForm } from "@/features/admin/content/components/social-link-form";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function NewSocialLinkPage() {
  await requireAdmin();
  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Social links"
        title="New social link."
        description="Add one supported profile. Duplicate platforms are rejected by the database."
        actions={<Link href="/admin/social-links" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Back to social links</Link>}
      />
      <div className="mt-10 max-w-3xl"><SocialLinkForm /></div>
    </Container>
  );
}
