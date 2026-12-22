"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AdminField, FormMessage, submitClassName } from "@/features/admin/auth/components/form-parts";
import { resetPasswordAction } from "@/server/auth/actions";
import { INITIAL_AUTH_FORM_STATE } from "@/server/auth/form-state";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, INITIAL_AUTH_FORM_STATE);

  if (state.status === "success") {
    return (
      <div>
        <FormMessage status="success" message={state.message} />
        <Link href="/admin/login" className={`${submitClassName} mt-5`}>
          Sign in with the new password
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="token" value={token} />
      <AdminField
        id="new-password"
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="8+ characters with upper, lower, number and symbol. Every other session will be revoked."
        required
      />
      <AdminField
        id="confirm-password"
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
      />
      <FormMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" className={submitClassName} disabled={pending}>
        {pending ? "Updating…" : "Set new password"}
      </button>
    </form>
  );
}
