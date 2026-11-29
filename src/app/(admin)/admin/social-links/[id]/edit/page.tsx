import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ConfirmSubmitButton } from "@/features/admin/content/components/confirm-submit-button";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { SocialLinkForm } from "@/features/admin/content/components/social-link-form";
import { requireAdmin } from "@/server/auth/access";
import { deleteSocialLinkAction } from "@/server/admin/content/actions";
import { getSocialLinkForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function EditSocialLinkPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const social = await getSocialLinkForAdmin(id);
  if (!social) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Social links"
        title={social.platform}
        description="Edit the public profile URL, activity state and display order."
        actions={<Link href="/admin/social-links" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted">Back to social links</Link>}
      />
      <div className="mt-10 max-w-3xl"><SocialLinkForm social={social} /></div>
      <AdminPanel title="Delete social link" description="Permanent deletion removes this profile from the admin and public site." className="mt-8 max-w-3xl border-red-400/30">
        <form action={deleteSocialLinkAction}>
          <input type="hidden" name="socialLinkId" value={social.id} />
          <ConfirmSubmitButton message={`Delete the ${social.platform} social link?`}>Delete this social link</ConfirmSubmitButton>
        </form>
      </AdminPanel>
    </Container>
  );
}
