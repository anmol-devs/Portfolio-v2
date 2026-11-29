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
import { TECHNOLOGY_ICON_OPTIONS } from "@/config/technology-icons";
import { createTechStackAction, updateTechStackAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type TechStackAdminData } from "@/server/admin/content/types";

export function TechStackForm({ item }: { item?: TechStackAdminData }) {
  const isCreate = !item;
  const [state, action, pending] = useActionState(
    isCreate ? createTechStackAction : updateTechStackAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {item ? <input type="hidden" name="techStackId" value={item.id} /> : null}
      <AdminPanel title="Technology" description="The label and original brand icon shown in the public marquee.">
        <div className="grid gap-4 sm:grid-cols-2">
          <AdminTextField id="label" name="label" label="Label" defaultValue={item?.label ?? ""} maxLength={60} required />
          <AdminSelectField id="iconKey" name="iconKey" label="Icon" defaultValue={item?.iconKey ?? "generic"}>
            {TECHNOLOGY_ICON_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>{option.label}</option>
            ))}
          </AdminSelectField>
        </div>
        <div className="mt-4">
          <AdminCheckbox id="isVisible" name="isVisible" label="Visible on the public site" defaultChecked={item?.isVisible ?? true} />
        </div>
      </AdminPanel>
      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create technology" : "Save technology"} />
    </form>
  );
}
