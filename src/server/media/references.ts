import "server-only";
import { Types } from "mongoose";
import { connectDB } from "@/server/db/connection";
import { Project, SiteSettings } from "@/server/db/models";

export async function getMediaReferenceMap(ids: readonly string[]) {
  await connectDB();
  const validIds = ids.filter((id) => Types.ObjectId.isValid(id));
  const references = new Map<string, string[]>();
  if (validIds.length === 0) return references;

  const objectIds = validIds.map((id) => new Types.ObjectId(id));
  const [settings, projects] = await Promise.all([
    SiteSettings.findOne({ key: "site" }).lean(),
    Project.find({ coverMediaId: { $in: objectIds } }).select({ title: 1, coverMediaId: 1 }).lean(),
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
  for (const project of projects) add(project.coverMediaId, `Project cover: ${project.title}`);

  return references;
}

export async function getMediaReferences(id: string) {
  return (await getMediaReferenceMap([id])).get(id) ?? [];
}
