import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { SocialLinksTable } from "@/features/admin/content/components/social-links-table";
import { requireAdmin } from "@/server/auth/access";
import { getSocialLinksForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminSocialLinksPage() {
  await requireAdmin();
  const socials = await getSocialLinksForAdmin();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Content management"
        title="Social links."
        description="Manage the external profiles shown in the public hero and contact surfaces, including activity and display order."
        actions={<Link href="/admin/social-links/new" className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">New social link</Link>}
      />
      <div className="mt-8"><SocialLinksTable socials={socials} /></div>
    </Container>
  );
}
