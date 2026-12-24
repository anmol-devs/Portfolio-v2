"use client";

import { useActionState, useState } from "react";
import { useUnsavedChanges } from "@/features/admin/content/hooks/use-unsaved-changes";
import { MediaPickerField, type MediaPickerOption } from "@/features/admin/content/components/media-picker-field";
import { RichTextEditor } from "@/features/admin/content/components/rich-text-editor";
import {
  AdminActionMessage,
  AdminCheckbox,
  AdminPanel,
  AdminSaveBar,
  AdminTextField,
} from "@/features/admin/content/components/content-ui";
import { createTestimonialAction, updateTestimonialAction } from "@/server/admin/content/actions";
import { INITIAL_CONTENT_ACTION_STATE, type TestimonialAdminData } from "@/server/admin/content/types";

export function TestimonialForm({
  testimonial,
  avatarOptions,
  uploadEnabled,
}: {
  testimonial?: TestimonialAdminData;
  avatarOptions: readonly MediaPickerOption[];
  uploadEnabled: boolean;
}) {
  const isCreate = !testimonial;
  const [state, action, pending] = useActionState(
    isCreate ? createTestimonialAction : updateTestimonialAction,
    INITIAL_CONTENT_ACTION_STATE,
  );
  const [dirty, setDirty] = useState(false);
  const [avatarMediaId, setAvatarMediaId] = useState(testimonial?.avatarMediaId ?? "");
  useUnsavedChanges(dirty);

  return (
    <form action={action} className="space-y-5" onChange={() => setDirty(true)} onSubmit={() => setDirty(false)}>
      {testimonial ? <input type="hidden" name="testimonialId" value={testimonial.id} /> : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <AdminPanel title="Author" description="The name, role and company shown with the testimonial on the homepage.">
          <div className="space-y-4">
            <AdminTextField id="authorName" name="authorName" label="Author name" defaultValue={testimonial?.authorName ?? ""} maxLength={100} required />
            <AdminTextField id="authorRole" name="authorRole" label="Role" defaultValue={testimonial?.authorRole ?? ""} maxLength={120} hint="Optional. For example: Product Designer." />
            <AdminTextField id="authorCompany" name="authorCompany" label="Company" defaultValue={testimonial?.authorCompany ?? ""} maxLength={120} hint="Optional. Shown after the role with a centered dot." />
          </div>
        </AdminPanel>

        <AdminPanel title="Publishing" description="Control whether the testimonial appears on the public Kind words wall.">
          <div className="space-y-4">
            <AdminCheckbox
              id="isVisible"
              name="isVisible"
              label="Visible on public portfolio"
              hint="Hidden testimonials stay in the admin but are left out of the homepage."
              defaultChecked={testimonial?.isVisible ?? true}
            />
            {testimonial ? (
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                <div>
                  <dt>Order</dt>
                  <dd className="mt-1 font-mono text-ink">{testimonial.order}</dd>
                </div>
                <div>
                  <dt>Last saved</dt>
                  <dd className="mt-1 text-ink">
                    {new Date(testimonial.updatedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="rounded-xl border border-line bg-canvas p-4 text-xs leading-5 text-ink-muted">
                New testimonials are appended to the end. You can reorder them from the Testimonials list at any time.
              </p>
            )}
          </div>
        </AdminPanel>
      </div>

      <AdminPanel title="Quote" description="A short quote between 10 and 600 characters. Highlight or dashed-underline selected words to emphasize them.">
        <RichTextEditor
          id="quoteRich"
          name="quoteRich"
          label="Testimonial quote"
          defaultValue={testimonial?.quoteRich ?? []}
          maxLength={600}
          placeholder="Write the testimonial quote…"
          hint="The public card keeps the same brighter-ink highlight and dashed underline used across the site."
          required
          onChange={() => setDirty(true)}
        />
      </AdminPanel>

      <AdminPanel title="Avatar" description="Optional author photo. Leave empty to show a clean initials fallback on the public card.">
        <div className="max-w-xl">
          <MediaPickerField
            id="avatarMediaId"
            name="avatarMediaId"
            label="Author avatar image"
            hint="Select an active image or upload a new JPEG, PNG, WebP or AVIF with alt text."
            value={avatarMediaId}
            onChange={(next) => {
              setAvatarMediaId(next);
              setDirty(true);
            }}
            options={avatarOptions}
            uploadEnabled={uploadEnabled}
            emptyLabel="No avatar selected"
          />
        </div>
      </AdminPanel>

      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <AdminSaveBar pending={pending} label={isCreate ? "Create testimonial" : "Save testimonial"} />
    </form>
  );
}
