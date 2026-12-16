import Link from "next/link";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicTrackForm } from "@/features/admin/music/components/music-track-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getMusicLanguagesForAdmin, getMusicMediaOptions } from "@/server/admin/music/queries";
import { getAudioUploadPrefix } from "@/server/media/audio";

export const instant = false;

export default async function NewMusicTrackPage() {
  await requireAdmin();
  const [languages, coverOptions, audioOptions] = await Promise.all([
    getMusicLanguagesForAdmin(),
    getMusicMediaOptions("image"),
    getMusicMediaOptions("audio"),
  ]);

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Music"
        title="New track."
        description="Add a playlist entry, upload or select licensed audio and artwork, and optionally attach a timed LRC file."
        actions={<Link href="/admin/music" className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to music</Link>}
      />
      <div className="mt-6">
        <MusicTrackForm
          languages={languages}
          coverOptions={coverOptions}
          audioOptions={audioOptions}
          uploadEnabled={isBlobConfigured()}
          storagePrefix={getAudioUploadPrefix()}
        />
      </div>
    </AdminContainer>
  );
}
