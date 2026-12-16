import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicLanguageManager } from "@/features/admin/music/components/music-language-manager";
import { requireAdmin } from "@/server/auth/access";
import { getMusicLanguagesForAdmin } from "@/server/admin/music/queries";

export const instant = false;

export default async function AdminMusicLanguagesPage() {
  await requireAdmin();
  const languages = await getMusicLanguagesForAdmin();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Music"
        title="Languages."
        description="Add future playlist languages such as English, edit labels, reorder the public menu, or hide a playlist without deleting its tracks."
        actions={<Link href="/admin/music" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to music</Link>}
      />
      <div className="mt-6"><MusicLanguageManager languages={languages} /></div>
    </AdminContainer>
  );
}
