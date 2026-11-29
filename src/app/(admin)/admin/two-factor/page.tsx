import { redirect } from "next/navigation";
import { AuthShell } from "@/features/admin/auth/components/auth-shell";
import { TwoFactorForm } from "@/features/admin/auth/components/two-factor-form";
import { getAdminSession } from "@/server/auth/access";

export const instant = false;

export default async function AdminTwoFactorPage() {
  const session = await getAdminSession();
  if (session) redirect("/admin");

  return (
    <AuthShell
      eyebrow="Second factor"
      title="One more step."
      description="Enter the current code from your authenticator app, or use one unused recovery code if the device is unavailable."
    >
      <TwoFactorForm />
    </AuthShell>
  );
}
