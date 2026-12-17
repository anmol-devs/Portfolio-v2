import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { moveExperienceAction } from "@/server/admin/content/actions";
import type { ExperienceAdminData } from "@/server/admin/content/types";

function formatMonth(value: string) {
  if (!value) return "Present";
  return new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00.000Z`));
}

function period(experience: ExperienceAdminData) {
  return `${formatMonth(experience.startDate)} – ${experience.isCurrent ? "Present" : formatMonth(experience.endDate)}`;
}

export function ExperiencesTable({ experiences }: { experiences: ExperienceAdminData[] }) {
  if (experiences.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-white/12 bg-surface p-10 text-center">
        <p className="font-geist text-lg font-semibold text-ink">No experience entries yet.</p>
        <p className="mt-2 text-sm text-ink-muted">Add the first role to populate the public experience timeline.</p>
        <Link href="/admin/experience/new" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">Create experience</Link>
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto rounded-[24px] border border-white/[0.08] bg-surface lg:block">
        <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.08] text-xs text-ink-muted">
              <th className="px-4 py-3 font-medium">Order</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Period</th>
              <th className="px-4 py-3 font-medium">Visibility</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {experiences.map((experience, index) => (
              <tr key={experience.id} className="border-b border-white/[0.06] last:border-0">
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <span className="w-5 font-mono text-xs text-ink-muted">{String(experience.order + 1).padStart(2, "0")}</span>
                    <div className="flex gap-1">
                      <form action={moveExperienceAction}>
                        <input type="hidden" name="experienceId" value={experience.id} />
                        <input type="hidden" name="direction" value="up" />
                        <button type="submit" disabled={index === 0} aria-label={`Move ${experience.role} at ${experience.company} up`} className="grid size-9 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30">
                          <ArrowUp aria-hidden="true" className="size-3.5" />
                        </button>
                      </form>
                      <form action={moveExperienceAction}>
                        <input type="hidden" name="experienceId" value={experience.id} />
                        <input type="hidden" name="direction" value="down" />
                        <button type="submit" disabled={index === experiences.length - 1} aria-label={`Move ${experience.role} at ${experience.company} down`} className="grid size-9 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30">
                          <ArrowDown aria-hidden="true" className="size-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <Link href={`/admin/experience/${experience.id}/edit`} className="font-medium text-ink underline-offset-4 hover:underline">{experience.role}</Link>
                  <p className="mt-1 text-xs text-ink-muted">{experience.company} · {experience.location}</p>
                </td>
                <td className="px-4 py-4 text-xs text-ink-muted">{period(experience)}</td>
                <td className="px-4 py-4">
                  <span className={`rounded-full border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] ${experience.isVisible ? "border-success/40 text-success" : "border-line text-ink-muted"}`}>
                    {experience.isVisible ? "Visible" : "Hidden"}
                  </span>
                </td>
                <td className="px-4 py-4 text-right">
                  <Link href={`/admin/experience/${experience.id}/edit`} className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:hidden">
        {experiences.map((experience, index) => (
          <article key={experience.id} className="min-w-0 rounded-[22px] border border-white/[0.08] bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-canvas font-mono text-[0.62rem] text-ink-muted">
                  {String(experience.order + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <Link href={`/admin/experience/${experience.id}/edit`} className="block break-words font-medium text-ink underline-offset-4 hover:underline">{experience.role}</Link>
                  <p className="mt-1 break-words text-xs leading-5 text-ink-muted">{experience.company} · {experience.location}</p>
                </div>
              </div>
              <span className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[0.56rem] uppercase tracking-[0.1em] ${experience.isVisible ? "border-success/40 text-success" : "border-line text-ink-muted"}`}>
                {experience.isVisible ? "Visible" : "Hidden"}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3">
              <span className="text-xs text-ink-muted">{period(experience)}</span>
              <div className="flex items-center gap-1.5">
                <form action={moveExperienceAction}>
                  <input type="hidden" name="experienceId" value={experience.id} />
                  <input type="hidden" name="direction" value="up" />
                  <button type="submit" disabled={index === 0} aria-label={`Move ${experience.role} at ${experience.company} up`} className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30">
                    <ArrowUp aria-hidden="true" className="size-3.5" />
                  </button>
                </form>
                <form action={moveExperienceAction}>
                  <input type="hidden" name="experienceId" value={experience.id} />
                  <input type="hidden" name="direction" value="down" />
                  <button type="submit" disabled={index === experiences.length - 1} aria-label={`Move ${experience.role} at ${experience.company} down`} className="grid size-10 place-items-center rounded-full border border-white/10 text-ink-muted transition-colors hover:text-ink disabled:opacity-30">
                    <ArrowDown aria-hidden="true" className="size-3.5" />
                  </button>
                </form>
                <Link href={`/admin/experience/${experience.id}/edit`} className="inline-flex h-10 items-center px-2 text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
