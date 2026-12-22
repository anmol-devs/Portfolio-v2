"use client";

import { useActionState } from "react";
import { AdminField, FormMessage, submitClassName } from "@/features/admin/auth/components/form-parts";
import { changePasswordAction, regenerateBackupCodesAction } from "@/server/auth/actions";
import { INITIAL_AUTH_FORM_STATE } from "@/server/auth/form-state";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, INITIAL_AUTH_FORM_STATE);

  return (
    <form action={action} className="space-y-4" noValidate>
      <AdminField id="current-password" name="currentPassword" label="Current password" type="password" autoComplete="current-password" required />
      <AdminField id="new-password" name="newPassword" label="New password" type="password" autoComplete="new-password" hint="8+ characters with upper, lower, number and symbol." required />
      <AdminField id="confirm-password" name="confirmPassword" label="Confirm new password" type="password" autoComplete="new-password" required />
      <FormMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" className={submitClassName} disabled={pending}>
        {pending ? "Updating…" : "Change password"}
      </button>
    </form>
  );
}

export function BackupCodesForm() {
  const [state, action, pending] = useActionState(regenerateBackupCodesAction, INITIAL_AUTH_FORM_STATE);

  return (
    <div>
      <form action={action} className="space-y-4" noValidate>
        <AdminField id="code-password" name="password" label="Current password" type="password" autoComplete="current-password" required />
        <FormMessage status={state.status} message={state.fieldError ?? state.message} />
        <button type="submit" className={submitClassName} disabled={pending}>
          {pending ? "Generating…" : "Generate new recovery codes"}
        </button>
      </form>
      {state.backupCodes ? (
        <div className="mt-5 rounded-xl border border-line bg-canvas p-4">
          <p className="text-sm font-medium text-ink">Save these now. Previous codes no longer work.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs text-ink-muted">
            {state.backupCodes.map((code) => <span key={code}>{code}</span>)}
          </div>
        </div>
      ) : null}
    </div>
  );
}
