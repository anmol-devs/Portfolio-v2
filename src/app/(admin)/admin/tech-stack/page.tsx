import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { TechStackTable } from "@/features/admin/content/components/tech-stack-table";
import { getTechStackForAdmin } from "@/server/admin/content/queries";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function AdminTechStackPage() {
  await requireAdmin();
  const items = await getTechStackForAdmin();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Content management"
        title="Tech stack."
        description="Manage the ordered technologies and original brand icons shown in the home-page marquee."
        actions={<Link href="/admin/tech-stack/new" className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink transition-colors hover:bg-paper/90">Add technology</Link>}
      />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:max-w-sm">
        {[['Visible', items.filter((item) => item.isVisible).length], ['Hidden', items.filter((item) => !item.isVisible).length]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line/70 bg-surface p-4">
            <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{label}</p>
            <p className="mt-2 font-display text-3xl text-ink">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-8"><TechStackTable items={items} /></div>
    </Container>
  );
}
