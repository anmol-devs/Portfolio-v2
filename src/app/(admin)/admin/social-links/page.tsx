import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function LegacySocialLinksPage() {
  await requireAdmin();
  redirect("/admin/settings?tab=social");
}
