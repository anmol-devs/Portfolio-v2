"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AdminField, FormMessage, submitClassName } from "@/features/admin/auth/components/form-parts";
import { requestPasswordResetAction } from "@/server/auth/actions";
import { INITIAL_AUTH_FORM_STATE } from "@/server/auth/form-state";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordResetAction, INITIAL_AUTH_FORM_STATE);

  return (
    <form action={action} className="space-y-5" noValidate>
      <AdminField
        id="reset-email"
        name="email"
        label="Admin email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
      />
      <FormMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" className={submitClassName} disabled={pending}>
        {pending ? "Requesting…" : "Send reset link"}
      </button>
      <Link href="/admin/login" className="block text-center text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline">
        Return to sign in
      </Link>
    </form>
  );
}
