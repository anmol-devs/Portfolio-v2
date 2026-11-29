import { redirect } from "next/navigation";
import { AuthShell } from "@/features/admin/auth/components/auth-shell";
import { LoginForm } from "@/features/admin/auth/components/login-form";
import { getAdminSession } from "@/server/auth/access";

export const instant = false;

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) redirect(session.user.twoFactorEnabled ? "/admin" : "/admin/setup-2fa");

  return (
    <AuthShell
      eyebrow="Restricted access"
      title="Sign in to the control room."
      description="This area manages the portfolio database, media and messages. Password verification is followed by an authenticator code."
    >
      <LoginForm />
    </AuthShell>
  );
}
