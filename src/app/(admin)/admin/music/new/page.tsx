import Link from "next/link";
import { Container } from "@/components/ui/container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { MusicTrackForm } from "@/features/admin/music/components/music-track-form";
import { requireAdmin } from "@/server/auth/access";
import { getMusicMediaOptions, getMusicTracksForAdmin } from "@/server/admin/music/queries";

export const instant = false;

export default async function NewMusicTrackPage() {
  await requireAdmin();
  const [coverOptions, audioOptions, tracks] = await Promise.all([
    getMusicMediaOptions("image"),
    getMusicMediaOptions("audio"),
    getMusicTracksForAdmin(),
  ]);
  const defaultOrder = tracks.filter((track) => track.language === "punjabi").length + 1;

  return (
    <Container className="py-10 sm:py-14">
      <AdminPageHeader
        eyebrow="Music"
        title="New track."
        description="Add a playlist entry. Audio and cover artwork are optional until licensed files are supplied."
        actions={<Link href="/admin/music" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm text-ink-muted transition-colors hover:text-ink">Back to music</Link>}
      />
      <div className="mt-10"><MusicTrackForm coverOptions={coverOptions} audioOptions={audioOptions} defaultOrder={defaultOrder} /></div>
    </Container>
  );
}
