"use client";

import { useActionState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminActionMessage } from "@/features/admin/content/components/content-ui";
import {
  createSocialLinkAction,
  moveSocialLinkAction,
  updateSocialLinkAction,
} from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type SocialLinkAdminData } from "@/server/admin/content/types";

const CORE_PLATFORMS = ["LinkedIn", "GitHub", "X"] as const;

function SocialLinkForm({ link, platform }: { link?: SocialLinkAdminData; platform: "LinkedIn" | "GitHub" | "X" | "Other" }) {
  const isCreate = !link;
  const [state, action, pending] = useActionState(
    isCreate ? createSocialLinkAction : updateSocialLinkAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const fieldId = link?.id ?? `new-${platform.toLowerCase()}`;

  return (
    <form action={action} className="space-y-3 rounded-2xl border border-white/10 bg-canvas p-4">
      {link ? <input type="hidden" name="socialLinkId" value={link.id} /> : null}
      <input type="hidden" name="platform" value={platform} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[minmax(0,0.72fr)_minmax(0,1.4fr)_auto] sm:items-end">
        {platform === "Other" ? (
          <label className="block text-xs font-medium text-ink-muted">
            Label
            <input
              id={`${fieldId}-label`}
              name="label"
              defaultValue={link?.label ?? ""}
              maxLength={60}
              required
              placeholder="Dribbble"
              className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-muted/50 focus:border-focus/60"
            />
          </label>
        ) : (
          <div className="flex h-11 items-center rounded-xl border border-white/10 bg-surface px-3 text-sm font-medium text-ink">{platform}</div>
        )}
        <label className="block text-xs font-medium text-ink-muted">
          URL
          <input
            id={`${fieldId}-url`}
            name="url"
            type="url"
            defaultValue={link?.url ?? ""}
            required
            placeholder="https://"
            className="mt-2 h-11 w-full rounded-xl border border-white/10 bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-muted/50 focus:border-focus/60"
          />
        </label>
        <div className="flex items-center gap-3 sm:pb-0.5">
          <label className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-surface px-3 text-xs text-ink-muted">
            <input type="checkbox" name="isActive" defaultChecked={link?.isActive ?? true} className="size-3.5 accent-[var(--focus-highlight)]" />
            Active
          </label>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 items-center rounded-full bg-paper px-4 text-xs font-semibold text-paper-ink transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Saving…" : isCreate ? <><Plus aria-hidden="true" className="mr-1.5 size-3.5" />Add</> : "Save"}
          </button>
        </div>
      </div>
      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
    </form>
  );
}

export function SocialLinksManager({ links }: { links: SocialLinkAdminData[] }) {
  const coreLinks = CORE_PLATFORMS.map((platform) => ({ platform, link: links.find((link) => link.platform === platform) }));
  const customLinks = links.filter((link) => link.platform === "Other");

  return (
    <div className="space-y-5">
      <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
        <h2 className="font-geist text-lg font-semibold tracking-[-0.02em] text-ink">Core profile links</h2>
        <p className="mt-1 max-w-[62ch] text-xs leading-5 text-ink-muted">
          These three links drive the public social icons. Gmail and contact details live in Profile &amp; Contact.
        </p>
        <div className="mt-5 space-y-3">
          {coreLinks.map(({ platform, link }) => <SocialLinkForm key={platform} link={link} platform={platform} />)}
        </div>
      </section>

      <section className="rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-geist text-lg font-semibold tracking-[-0.02em] text-ink">Other URLs</h2>
            <p className="mt-1 max-w-[62ch] text-xs leading-5 text-ink-muted">
              Custom links appear after the core icons with a generic external-link icon when active.
            </p>
          </div>
          <span className="rounded-full border border-white/10 px-2.5 py-1 font-mono text-[0.58rem] uppercase tracking-[0.12em] text-ink-muted">{customLinks.length} custom</span>
        </div>
        <div className="mt-5 space-y-3">
          {customLinks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-ink-muted">No custom URLs yet. Add one below.</p>
          ) : customLinks.map((link, index) => (
            <div key={link.id} className="space-y-2">
              <SocialLinkForm link={link} platform="Other" />
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex gap-1.5">
                  <form action={moveSocialLinkAction}>
                    <input type="hidden" name="socialLinkId" value={link.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button type="submit" disabled={index === 0} aria-label={`Move ${link.label || "custom URL"} up`} className="grid size-9 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-30 hover:text-ink"><ArrowUp aria-hidden="true" className="size-3.5" /></button>
                  </form>
                  <form action={moveSocialLinkAction}>
                    <input type="hidden" name="socialLinkId" value={link.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button type="submit" disabled={index === customLinks.length - 1} aria-label={`Move ${link.label || "custom URL"} down`} className="grid size-9 place-items-center rounded-full border border-white/10 text-ink-muted disabled:opacity-30 hover:text-ink"><ArrowDown aria-hidden="true" className="size-3.5" /></button>
                  </form>
                </div>
                <DoubleApprovalDelete
                  entityType="social-link"
                  entityId={link.id}
                  entityTitle={link.label || link.platform}
                  description="This custom URL will be removed from Settings and the public social row. The record cannot be recovered."
                  redirectTo="/admin/settings?tab=social"
                />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 border-t border-white/[0.08] pt-5">
          <h3 className="font-geist text-sm font-semibold text-ink">Add another URL</h3>
          <div className="mt-3"><SocialLinkForm platform="Other" /></div>
        </div>
      </section>
    </div>
  );
}
