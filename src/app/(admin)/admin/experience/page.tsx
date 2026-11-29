import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ExperiencesTable } from "@/features/admin/content/components/experiences-table";
import { requireAdmin } from "@/server/auth/access";
import { getExperiencesForAdmin } from "@/server/admin/content/queries";

export const instant = false;

export default async function AdminExperiencePage() {
  await requireAdmin();
  const experiences = await getExperiencesForAdmin();
  const visible = experiences.filter((experience) => experience.isVisible).length;

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Content management"
        title="Experience."
        description="Manage the roles, date ranges, contribution bullets and technology labels shown on the public timeline."
        actions={<Link href="/admin/experience/new" className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">New experience</Link>}
      />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:max-w-sm">
        {[["Visible", visible], ["Hidden", experiences.length - visible]].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line/70 bg-surface p-4">
            <p className="font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{label}</p>
            <p className="mt-2 font-display text-3xl text-ink">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-8"><ExperiencesTable experiences={experiences} /></div>
    </Container>
  );
}
