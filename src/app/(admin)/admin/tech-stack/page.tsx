import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth/access";

export const instant = false;

export default async function LegacyTechStackPage() {
  await requireAdmin();
  redirect("/admin");
}
