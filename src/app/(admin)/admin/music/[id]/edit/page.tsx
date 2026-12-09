import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { ConfirmSubmitButton } from "@/features/admin/content/components/confirm-submit-button";
import { AdminPanel, AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicTrackForm } from "@/features/admin/music/components/music-track-form";
import { requireAdmin } from "@/server/auth/access";
import { deleteMusicTrackAction } from "@/server/admin/music/actions";
import { getMusicMediaOptions, getMusicTrackForAdmin } from "@/server/admin/music/queries";
import { MUSIC_LANGUAGE_LABELS } from "@/config/music";

export const instant = false;

export default async function EditMusicTrackPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [track, coverOptions, audioOptions] = await Promise.all([
    getMusicTrackForAdmin(id),
    getMusicMediaOptions("image"),
    getMusicMediaOptions("audio"),
  ]);
  if (!track) notFound();

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow={MUSIC_LANGUAGE_LABELS[track.language]}
        title={track.title}
        description={`${track.artist}. ${track.isPublished ? "This track is published in the public playlist." : "This track is unpublished and hidden from the public playlist."}`}
        actions={<Link href="/admin/music" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to music</Link>}
      />
      <div className="mt-10"><MusicTrackForm track={track} coverOptions={coverOptions} audioOptions={audioOptions} /></div>

      <AdminPanel
        title="Delete track"
        description="Permanent deletion removes the playlist record. The audio and cover remain in the Media Library and can be reused."
        className="mt-8 border-red-400/30"
      >
        <form action={deleteMusicTrackAction}>
          <input type="hidden" name="trackId" value={track.id} />
          <ConfirmSubmitButton message={`Delete ${track.title} by ${track.artist}? The media stays in the library.`}>Delete this track</ConfirmSubmitButton>
        </form>
      </AdminPanel>
    </Container>
  );
}
