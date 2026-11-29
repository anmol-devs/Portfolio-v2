import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ConfirmSubmitButton } from "@/features/admin/content/components/confirm-submit-button";
import { AdminPageHeader, AdminPanel } from "@/features/admin/content/components/content-ui";
import { TechStackForm } from "@/features/admin/content/components/tech-stack-form";
import { deleteTechStackAction } from "@/server/admin/content/actions";
import { getTechStackItemForAdmin } from "@/server/admin/content/queries";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function EditTechStackPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const item = await getTechStackItemForAdmin(id);
  if (!item) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Tech Stack"
        title={item.label}
        description="Update the technology label, icon and public visibility."
        actions={<Link href="/admin/tech-stack" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to tech stack</Link>}
      />
      <div className="mt-10"><TechStackForm item={item} /></div>
      <AdminPanel title="Delete technology" description="This removes the technology from the marquee and cannot be undone." className="mt-8 border-red-400/30">
        <form action={deleteTechStackAction}>
          <input type="hidden" name="techStackId" value={item.id} />
          <ConfirmSubmitButton message={`Delete ${item.label} permanently?`}>Delete this technology</ConfirmSubmitButton>
        </form>
      </AdminPanel>
    </Container>
  );
}
