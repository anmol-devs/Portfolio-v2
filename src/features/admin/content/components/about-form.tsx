"use client";

import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import { RichTextEditor } from "@/features/admin/content/components/rich-text-editor";
import {
  AdminActionMessage,
  AdminPanel,
  AdminSaveBar,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { updateAboutAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type HomepageAboutAdminData } from "@/server/admin/content/types";

export function AboutForm({ about }: { about: HomepageAboutAdminData }) {
  const [state, action, pending] = useActionState(updateAboutAction, INITIAL_CONTENT_ACTION_STATE);
  const [dirty, setDirty] = useState(false);
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      <AdminPanel
        title="Homepage About section"
        description="Edit the heading and two paragraphs shown in the About section on the homepage. Select text in the editor, then use Highlight or Dashed underline."
      >
        <div className="space-y-5">
          <AdminTextField
            id="aboutTitle"
            name="aboutTitle"
            label="Section heading"
            defaultValue={about.aboutTitle}
            maxLength={60}
            hint="Defaults to About."
          />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
            <RichTextEditor
              id="homepage-about-1"
              name="paragraphsRich"
              label="Paragraph 1"
              defaultValue={about.paragraphsRich[0] ?? []}
              maxLength={900}
              hint="Shown as the first homepage About paragraph."
              onChange={() => setDirty(true)}
            />
            <RichTextEditor
              id="homepage-about-2"
              name="paragraphsRich"
              label="Paragraph 2"
              defaultValue={about.paragraphsRich[1] ?? []}
              maxLength={900}
              hint="Shown as the second homepage About paragraph."
              onChange={() => setDirty(true)}
            />
          </div>
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} />
    </form>
  );
}
