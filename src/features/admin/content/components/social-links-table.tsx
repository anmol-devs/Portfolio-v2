import Link from "next/link";
import { moveSocialLinkAction } from "@/server/admin/content/actions";
import type { SocialLinkAdminData } from "@/server/admin/content/types";

export function SocialLinksTable({ socials }: { socials: SocialLinkAdminData[] }) {
  if (socials.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
        <p className="text-lg font-medium text-ink">No social links yet.</p>
        <p className="mt-2 text-sm text-ink-muted">Add LinkedIn, GitHub or X to the public profile.</p>
        <Link href="/admin/social-links/new" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink">Create social link</Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line/70 bg-surface">
      <table className="w-full min-w-[50rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-ink-muted">
            <th className="px-4 py-3 font-medium">Order</th>
            <th className="px-4 py-3 font-medium">Platform</th>
            <th className="px-4 py-3 font-medium">Profile URL</th>
            <th className="px-4 py-3 font-medium">State</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {socials.map((social, index) => (
            <tr key={social.id} className="border-b border-line/40 last:border-0">
              <td className="px-4 py-4">
                <div className="flex items-center gap-2">
                  <span className="w-5 font-mono text-xs text-ink-muted">{String(social.order + 1).padStart(2, "0")}</span>
                  <div className="flex gap-1">
                    <form action={moveSocialLinkAction}>
                      <input type="hidden" name="socialLinkId" value={social.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button type="submit" disabled={index === 0} aria-label={`Move ${social.platform} up`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↑</button>
                    </form>
                    <form action={moveSocialLinkAction}>
                      <input type="hidden" name="socialLinkId" value={social.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button type="submit" disabled={index === socials.length - 1} aria-label={`Move ${social.platform} down`} className="inline-flex size-11 items-center justify-center rounded border border-line text-sm text-ink-muted disabled:opacity-30">↓</button>
                    </form>
                  </div>
                </div>
              </td>
              <td className="px-4 py-4 font-medium text-ink"><Link href={`/admin/social-links/${social.id}/edit`} className="underline-offset-4 hover:underline">{social.platform}</Link></td>
              <td className="px-4 py-4 text-xs text-ink-muted"><span className="block max-w-[28rem] truncate">{social.url}</span></td>
              <td className="px-4 py-4">
                <span className={`rounded-full border px-2.5 py-1 font-mono text-[0.6rem] uppercase tracking-[0.1em] ${social.isActive ? "border-success/40 text-success" : "border-line text-ink-muted"}`}>
                  {social.isActive ? "Active" : "Inactive"}
                </span>
              </td>
              <td className="px-4 py-4 text-right">
                <Link href={`/admin/social-links/${social.id}/edit`} className="inline-flex min-h-11 items-center text-sm text-ink-muted underline underline-offset-4 hover:text-ink">Edit</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
