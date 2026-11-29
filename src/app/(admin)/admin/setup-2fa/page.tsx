import { redirect } from "next/navigation";
import { AuthShell } from "@/features/admin/auth/components/auth-shell";
import { SetupTwoFactorForm } from "@/features/admin/auth/components/setup-two-factor-form";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function AdminSetupTwoFactorPage() {
  const session = await requireAdmin({ allowPendingTwoFactor: true });
  if (session.user.twoFactorEnabled) redirect("/admin");

  return (
    <AuthShell
      eyebrow="Required security"
      title="Protect the control room."
      description="Add an authenticator app before opening the admin. Save the recovery codes offline; they are shown only during enrollment."
    >
      <SetupTwoFactorForm />
    </AuthShell>
  );
}
