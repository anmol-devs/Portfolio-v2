import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/server/auth/auth";

export type AdminSession = NonNullable<Awaited<ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>>>;

export async function getAdminSession() {
  return getAuth().api.getSession({ headers: await headers() });
}

export async function requireAdmin(options: { allowPendingTwoFactor?: boolean } = {}) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  if (!options.allowPendingTwoFactor && !session.user.twoFactorEnabled) {
    redirect("/admin/setup-2fa");
  }

  return session;
}
