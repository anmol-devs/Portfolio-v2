import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { DoubleApprovalDelete } from "@/features/admin/components/double-approval-delete";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicTrackForm } from "@/features/admin/music/components/music-track-form";
import { isBlobConfigured } from "@/lib/env.server";
import { requireAdmin } from "@/server/auth/access";
import { getMusicLanguagesForAdmin, getMusicMediaOptions, getMusicTrackForAdmin } from "@/server/admin/music/queries";
import { getAudioUploadPrefix } from "@/server/media/audio";

export const instant = false;

export default async function EditMusicTrackPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [track, languages, coverOptions, audioOptions] = await Promise.all([
    getMusicTrackForAdmin(id),
    getMusicLanguagesForAdmin(),
    getMusicMediaOptions("image"),
    getMusicMediaOptions("audio"),
  ]);
  if (!track) notFound();
  const language = languages.find((item) => item.key === track.language);

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow={language?.label ?? track.language}
        title={track.title}
        description={`${track.artist}. ${track.isPublished ? "This track is published in the public playlist." : "This track is unpublished and hidden from the public playlist."}`}
        actions={<Link href={`/admin/music?language=${encodeURIComponent(track.language)}`} className="inline-flex min-h-10 items-center rounded-full border border-white/10 bg-surface px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to music</Link>}
      />
      <div className="mt-6">
        <MusicTrackForm
          track={track}
          languages={languages}
          coverOptions={coverOptions}
          audioOptions={audioOptions}
          uploadEnabled={isBlobConfigured()}
          storagePrefix={getAudioUploadPrefix()}
        />
      </div>

      <AdminPanel
        title="Delete track"
        description="Permanent deletion removes the playlist record. Audio and cover media remain in the Media Library and can be reused."
        className="mt-6 border-red-400/20"
      >
        <DoubleApprovalDelete
          entityType="music-track"
          entityId={track.id}
          entityTitle={track.title}
          description={`Permanently delete ${track.title} by ${track.artist}? The media stays in the library.`}
          redirectTo={`/admin/music?language=${encodeURIComponent(track.language)}`}
          triggerLabel="Delete this track"
        />
      </AdminPanel>
    </AdminContainer>
  );
}
