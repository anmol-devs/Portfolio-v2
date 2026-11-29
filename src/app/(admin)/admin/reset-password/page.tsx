import Link from "next/link";
import { AuthShell } from "@/features/admin/auth/components/auth-shell";
import { ResetPasswordForm } from "@/features/admin/auth/components/reset-password-form";

export const instant = false;

export default async function AdminResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <AuthShell
      eyebrow="Password recovery"
      title="Set a new password."
      description="This link is single-use and expires quickly. Completing the reset signs out every old session."
    >
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="text-sm leading-6 text-ink-muted">
          <p role="alert">This reset link is missing its token.</p>
          <Link href="/admin/forgot-password" className="mt-4 inline-block text-accent underline underline-offset-4">
            Request a new link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
