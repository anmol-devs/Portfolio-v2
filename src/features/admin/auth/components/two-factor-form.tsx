"use client";

import { useActionState, useState } from "react";
import { AdminField, FormMessage, submitClassName } from "@/features/admin/auth/components/form-parts";
import { INITIAL_AUTH_FORM_STATE } from "@/server/auth/form-state";
import { verifyLoginBackupCodeAction, verifyLoginTotpAction } from "@/server/auth/actions";

export function TwoFactorForm() {
  const [mode, setMode] = useState<"totp" | "backup">("totp");
  const [totpState, totpAction, totpPending] = useActionState(verifyLoginTotpAction, INITIAL_AUTH_FORM_STATE);
  const [backupState, backupAction, backupPending] = useActionState(
    verifyLoginBackupCodeAction,
    INITIAL_AUTH_FORM_STATE,
  );
  const pending = mode === "totp" ? totpPending : backupPending;

  return (
    <div>
      <div className="grid grid-cols-2 rounded-xl border border-line p-1" role="tablist" aria-label="Second factor method">
        <button
          type="button"
          role="tab"
          aria-selected={mode === "totp"}
          className={`min-h-10 rounded-lg text-sm transition-colors ${mode === "totp" ? "bg-surface-raised text-ink" : "text-ink-muted hover:text-ink"}`}
          onClick={() => setMode("totp")}
        >
          Authenticator
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "backup"}
          className={`min-h-10 rounded-lg text-sm transition-colors ${mode === "backup" ? "bg-surface-raised text-ink" : "text-ink-muted hover:text-ink"}`}
          onClick={() => setMode("backup")}
        >
          Recovery code
        </button>
      </div>

      {mode === "totp" ? (
        <form action={totpAction} className="mt-5" noValidate>
          <AdminField
            id="totp-code"
            name="code"
            label="Six-digit code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            required
          />
          <FormMessage status={totpState.status} message={totpState.fieldError ?? totpState.message} />
          <button type="submit" className={submitClassName} disabled={pending}>
            {pending ? "Verifying…" : "Verify and enter"}
          </button>
        </form>
      ) : (
        <form action={backupAction} className="mt-5" noValidate>
          <AdminField
            id="backup-code"
            name="code"
            label="Recovery code"
            type="text"
            autoComplete="one-time-code"
            spellCheck={false}
            placeholder="Enter one unused code"
            required
          />
          <p className="mt-2 text-xs leading-5 text-ink-muted">Each recovery code works once.</p>
          <FormMessage status={backupState.status} message={backupState.fieldError ?? backupState.message} />
          <button type="submit" className={submitClassName} disabled={pending}>
            {pending ? "Verifying…" : "Use recovery code"}
          </button>
        </form>
      )}
    </div>
  );
}
