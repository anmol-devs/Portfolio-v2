import { redirect } from "next/navigation";
import { AuthShell } from "@/features/admin/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/admin/auth/components/forgot-password-form";
import { getAdminSession } from "@/server/auth/access";

export const instant = false;

export default async function AdminForgotPasswordPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");

  return (
    <AuthShell
      eyebrow="Password recovery"
      title="Request a reset link."
      description="The response is intentionally generic. Only a registered admin address receives a single-use, one-hour reset email."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
