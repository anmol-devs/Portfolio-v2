"use client";

import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminSelectField,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { createSocialLinkAction, updateSocialLinkAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type SocialLinkAdminData } from "@/server/admin/content/types";

export function SocialLinkForm({ social }: { social?: SocialLinkAdminData }) {
  const isCreate = !social;
  const [state, action, pending] = useActionState(
    isCreate ? createSocialLinkAction : updateSocialLinkAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {social ? <input type="hidden" name="socialLinkId" value={social.id} /> : null}
      <AdminPanel title="Profile link" description="Only LinkedIn, GitHub and X are supported by the public icon set.">
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminSelectField id="platform" name="platform" label="Platform" defaultValue={social?.platform ?? "LinkedIn"}>
            {(["LinkedIn", "GitHub", "X"] as const).map((platform) => <option key={platform} value={platform}>{platform}</option>)}
          </AdminSelectField>
          <AdminTextField id="url" name="url" label="Profile URL" type="url" defaultValue={social?.url ?? ""} required />
        </div>
        <div className="mt-4">
          <AdminCheckbox id="isActive" name="isActive" label="Active on public site" hint="Inactive links remain in admin but are removed from the public social row." defaultChecked={social?.isActive ?? true} />
        </div>
        {social ? (
          <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
            <div><dt>Order</dt><dd className="mt-1 font-mono text-ink">{social.order}</dd></div>
            <div><dt>Last saved</dt><dd className="mt-1 text-ink">{new Date(social.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</dd></div>
          </dl>
        ) : null}
      </AdminPanel>
      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create social link" : "Save social link"} />
    </form>
  );
}
