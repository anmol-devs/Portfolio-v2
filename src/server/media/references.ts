import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { MusicTrack, Project, SiteSettings, Testimonial } from "@/server/db/models";
import { collectMusicReferenceLabels } from "@/server/media/reference-labels";

export async function getMediaReferenceMap(ids: readonly string[]) {
  await connectDB();
  const validIds = ids.filter((id) => Types.ObjectId.isValid(id));
  const references = new Map<string, string[]>();
  if (validIds.length === 0) return references;

  const objectIds = validIds.map((id) => new Types.ObjectId(id));
  const [settings, projects, musicTracks, testimonials] = await Promise.all([
    SiteSettings.findOne({ key: "site" }).lean(),
    Project.find({ $or: [{ coverMediaId: { $in: objectIds } }, { "caseStudy.galleryMediaIds": { $in: objectIds } }] })
      .select({ title: 1, coverMediaId: 1, "caseStudy.galleryMediaIds": 1 })
      .lean(),
    MusicTrack.find({
      $or: [{ coverMediaId: { $in: objectIds } }, { audioMediaId: { $in: objectIds } }],
    })
      .select({ title: 1, coverMediaId: 1, audioMediaId: 1 })
      .lean(),
    Testimonial.find({ avatarMediaId: { $in: objectIds } })
      .select({ authorName: 1, avatarMediaId: 1 })
      .lean(),
  ]);

  const add = (id: unknown, label: string) => {
    if (!id) return;
    const key = String(id);
    const current = references.get(key) ?? [];
    current.push(label);
    references.set(key, current);
  };

  if (settings) {
    add(settings.hero.artworkMediaId, "Hero artwork");
    add(settings.hero.portraitMediaId, "Hero portrait");
    add(settings.resume.mediaId, "Current resume");
  }
  for (const project of projects) {
    add(project.coverMediaId, `Project cover: ${project.title}`);
    for (const galleryId of project.caseStudy?.galleryMediaIds ?? []) {
      add(galleryId, `Project gallery: ${project.title}`);
    }
  }
  for (const [id, labels] of collectMusicReferenceLabels(musicTracks)) {
    for (const label of labels) add(id, label);
  }
  for (const testimonial of testimonials) {
    add(testimonial.avatarMediaId, `Testimonial avatar: ${testimonial.authorName}`);
  }

  return references;
}

export async function getMediaReferences(id: string) {
  return (await getMediaReferenceMap([id])).get(id) ?? [];
}
