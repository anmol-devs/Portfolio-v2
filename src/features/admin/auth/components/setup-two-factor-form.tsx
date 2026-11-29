"use client";

import { useActionState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { AdminField, FormMessage, submitClassName } from "@/features/admin/auth/components/form-parts";
import { INITIAL_AUTH_FORM_STATE, type AuthSetupData } from "@/server/auth/form-state";
import { startTotpSetupAction, verifyTotpSetupAction } from "@/server/auth/actions";

function totpSecret(uri: string) {
  try {
    return new URL(uri).searchParams.get("secret");
  } catch {
    return null;
  }
}

function downloadRecoveryCodes(codes: string[]) {
  const blob = new Blob([`Portfolio admin recovery codes\n\n${codes.join("\n")}\n`], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "portfolio-admin-recovery-codes.txt";
  link.click();
  URL.revokeObjectURL(url);
}

function Enrollment({ setup }: { setup: AuthSetupData }) {
  const [state, action, pending] = useActionState(verifyTotpSetupAction, INITIAL_AUTH_FORM_STATE);
  const manualSecret = totpSecret(setup.totpUri);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-paper p-4">
        <QRCodeSVG value={setup.totpUri} size={208} level="M" className="mx-auto h-auto w-full max-w-[13rem]" />
      </div>
      <div>
        <p className="text-sm font-medium text-ink">1. Scan with your authenticator app</p>
        <p className="mt-1 text-sm leading-6 text-ink-muted">If scanning is unavailable, enter this secret manually:</p>
        {manualSecret ? (
          <code className="mt-2 block break-all rounded-xl border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink">
            {manualSecret}
          </code>
        ) : null}
      </div>
      <div>
        <p className="text-sm font-medium text-ink">2. Save your single-use recovery codes</p>
        <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-line bg-canvas p-3 font-mono text-xs text-ink-muted">
          {setup.backupCodes.map((code) => (
            <span key={code}>{code}</span>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
          onClick={() => downloadRecoveryCodes(setup.backupCodes)}
        >
          Download recovery codes
        </button>
      </div>
      <form action={action} noValidate>
        <p className="text-sm font-medium text-ink">3. Confirm the six-digit code</p>
        <div className="mt-3">
          <AdminField
            id="setup-code"
            name="code"
            label="Authenticator code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            required
          />
        </div>
        <FormMessage status={state.status} message={state.fieldError ?? state.message} />
        <button type="submit" className={submitClassName} disabled={pending}>
          {pending ? "Enabling…" : "Enable TOTP and open admin"}
        </button>
      </form>
    </div>
  );
}

export function SetupTwoFactorForm() {
  const [state, action, pending] = useActionState(startTotpSetupAction, INITIAL_AUTH_FORM_STATE);

  if (state.setup) return <Enrollment setup={state.setup} />;

  return (
    <form action={action} className="space-y-5" noValidate>
      <AdminField
        id="current-password"
        name="password"
        label="Current password"
        type="password"
        autoComplete="current-password"
        hint="Required before generating an authenticator secret."
        required
      />
      <FormMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" className={submitClassName} disabled={pending}>
        {pending ? "Preparing…" : "Start TOTP enrollment"}
      </button>
    </form>
  );
}
