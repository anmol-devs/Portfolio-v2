import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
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
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Content management"
        title="Experience."
        description="Manage the roles, date ranges, contribution bullets and technology labels shown on the public timeline."
        actions={<Link href="/admin/experience/new" className="inline-flex min-h-10 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">New experience</Link>}
      />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:max-w-sm">
        {[["Visible", visible], ["Hidden", experiences.length - visible]].map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-4 sm:p-5">
            <p className="font-mono text-[0.54rem] uppercase tracking-[0.12em] text-ink-muted sm:text-[0.58rem]">{label}</p>
            <p className="mt-3 font-geist text-2xl font-semibold tracking-[-0.04em] text-ink sm:text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5"><ExperiencesTable experiences={experiences} /></div>
    </AdminContainer>
  );
}
