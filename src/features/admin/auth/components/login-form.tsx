"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/server/auth/actions";
import { INITIAL_AUTH_FORM_STATE } from "@/server/auth/form-state";
import { AdminField, FormMessage, submitClassName } from "@/features/admin/auth/components/form-parts";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, INITIAL_AUTH_FORM_STATE);

  return (
    <form action={action} className="space-y-5" noValidate>
      <AdminField
        id="email"
        name="email"
        label="Admin ID"
        type="text"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Admin ID or email"
        required
      />
      <AdminField
        id="password"
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
      />
      <FormMessage status={state.status} message={state.fieldError ?? state.message} />
      <button type="submit" className={submitClassName} disabled={pending}>
        {pending ? "Checking…" : "Continue securely"}
      </button>
      <Link href="/admin/forgot-password" className="block text-center text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline">
        Forgot password?
      </Link>
    </form>
  );
}
