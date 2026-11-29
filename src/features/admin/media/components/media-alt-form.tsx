"use client";

import { useActionState } from "react";
import { AdminActionMessage } from "@/features/admin/content/components/content-ui";
import { updateMediaAltAction } from "@/server/media/actions";
import { INITIAL_CONTENT_ACTION_STATE } from "@/server/admin/content/types";

export function MediaAltForm({ id, altText, required }: { id: string; altText: string; required: boolean }) {
  const [state, action, pending] = useActionState(updateMediaAltAction, INITIAL_CONTENT_ACTION_STATE);

  return (
    <form action={action} className="mt-4" noValidate>
      <input type="hidden" name="mediaId" value={id} />
      <label htmlFor={`alt-${id}`} className="block text-xs font-medium text-ink-muted">
        Alt text
        <textarea
          id={`alt-${id}`}
          name="altText"
          defaultValue={altText}
          rows={2}
          maxLength={300}
          required={required}
          className="mt-1.5 w-full resize-y rounded-xl border border-line bg-canvas px-3 py-2 text-sm leading-6 text-ink outline-none focus:border-accent"
        />
      </label>
      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" disabled={pending} className="mt-2 inline-flex min-h-11 items-center text-xs text-ink-muted underline underline-offset-4 hover:text-ink disabled:opacity-50">
        {pending ? "Saving…" : "Save alt text"}
      </button>
    </form>
  );
}
