import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function LegacyAdminMessagesPage() {
  await requireAdmin();
  redirect("/admin/inquiries");
}
