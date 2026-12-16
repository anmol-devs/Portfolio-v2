import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function LegacyEditSocialLinkPage() {
  await requireAdmin();
  redirect("/admin/settings?tab=social");
}
