import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { formatAdminLoginIdentifier } from "@/lib/admin-login";
import { getAdminSession } from "@/server/auth/access";
import { getMessageCounts } from "@/server/contact/queries";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await getAdminSession();

  if (!session) {
    return <div className="min-h-dvh bg-canvas text-ink">{children}</div>;
  }
  const counts = await getMessageCounts();

  return (
    <AdminShell userName={session.user.name || "Anmol Singh"} userEmail={formatAdminLoginIdentifier(session.user.email)} unreadCount={counts.unread}>
      {children}
    </AdminShell>
  );
}
