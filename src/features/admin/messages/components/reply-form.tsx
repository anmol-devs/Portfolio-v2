"use client";

import { useActionState } from "react";
import { AdminActionMessage, AdminTextAreaField } from "@/features/admin/content/components/content-ui";
import { INITIAL_CONTENT_ACTION_STATE } from "@/server/admin/content/types";
import { replyToMessageAction } from "@/server/contact/actions";

export function ReplyForm({ messageId, disabled }: { messageId: string; disabled: boolean }) {
  const [state, action, pending] = useActionState(replyToMessageAction, INITIAL_CONTENT_ACTION_STATE);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="messageId" value={messageId} />
      <AdminTextAreaField id="reply-message" name="reply" label="Reply" rows={7} maxLength={5000} required disabled={disabled} hint="Sent to the visitor through Resend. Plain text only." />
      <AdminActionMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" disabled={disabled || pending} className="inline-flex min-h-11 items-center rounded-full bg-paper px-5 text-sm font-semibold text-paper-ink disabled:cursor-wait disabled:opacity-60">
        {pending ? "Sending…" : "Send reply"}
      </button>
    </form>
  );
}
