import Link from "next/link";
import { moveTechStackAction } from "@/server/admin/content/actions";
import type { TechStackAdminData } from "@/server/admin/content/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(value));
}

export function TechStackTable({ items }: { items: TechStackAdminData[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
        <p className="text-lg font-medium text-ink">No technologies yet.</p>
        <p className="mt-2 text-sm text-ink-muted">Add the first technology shown in the public strip.</p>
        <Link href="/admin/tech-stack/new" className="mt-5 inline-flex rounded-full bg-paper px-5 py-2.5 text-sm font-semibold text-paper-ink">
          Add technology
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line/70 bg-surface">
      <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-ink-muted">
            <th className="px-4 py-3 font-medium">Order</th>
            <th className="px-4 py-3 font-medium">Technology</th>
            <th className="px-4 py-3 font-medium">Icon key</th>
            <th className="px-4 py-3 font-medium">Visibility</th>
            <th className="px-4 py-3 font-medium">Updated</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.id} className="border-b border-line/40 last:border-0">
              <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                  <span className="w-5 font-mono text-xs text-ink-muted">{String(item.order + 1).padStart(2, "0")}</span>
                  <div className="flex gap-1">
                    <form action={moveTechStackAction}>
                      <input type="hidden" name="techStackId" value={item.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button type="submit" disabled={index === 0} aria-label={`Move ${item.label} up`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↑</button>
                    </form>
                    <form action={moveTechStackAction}>
                      <input type="hidden" name="techStackId" value={item.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button type="submit" disabled={index === items.length - 1} aria-label={`Move ${item.label} down`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↓</button>
                    </form>
                  </div>
                </div>
              </td>
              <td className="px-4 py-4">
                <Link href={`/admin/tech-stack/${item.id}/edit`} className="font-medium text-ink underline-offset-4 hover:underline">{item.label}</Link>
              </td>
              <td className="px-4 py-4 font-mono text-xs text-ink-muted">{item.iconKey}</td>
              <td className="px-4 py-4">
                <span className={`rounded-full border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] ${item.isVisible ? "border-success/40 text-success" : "border-line text-ink-muted"}`}>
                  {item.isVisible ? "visible" : "hidden"}
                </span>
              </td>
              <td className="px-4 py-4 text-xs text-ink-muted">{formatDate(item.updatedAt)}</td>
              <td className="px-4 py-4 text-right">
                <Link href={`/admin/tech-stack/${item.id}/edit`} className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
