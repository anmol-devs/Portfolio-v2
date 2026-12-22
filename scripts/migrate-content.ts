import dotenv from "dotenv";
import mongoose from "mongoose";
import { MongoClient } from "mongodb";
import { AboutPage, Experience, Project, SiteSettings, SocialLink } from "../src/server/db/models/index.js";
import { buildLegacyMigration, type LegacyExperience, type LegacyProject, type LegacySettings, type LegacySocialLink } from "./migration/legacy.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function validateModels(data: ReturnType<typeof buildLegacyMigration>) {
  await new SiteSettings(data.siteSettings).validate();
  await new AboutPage(data.aboutPage).validate();
  for (const project of data.projects) {
    await new Project(project).validate();
  }
  for (const experience of data.experiences) {
    await new Experience(experience).validate();
  }
  for (const socialLink of data.socialLinks) {
    await new SocialLink(socialLink).validate();
  }
}

async function applyMigration(data: ReturnType<typeof buildLegacyMigration>) {
  await SiteSettings.findOneAndUpdate(
    { key: "site" },
    { $set: data.siteSettings },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  await AboutPage.findOneAndUpdate(
    { key: "about" },
    { $set: data.aboutPage },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  for (const project of data.projects) {
    await Project.findOneAndUpdate(
      { slug: project.slug },
      { $set: project },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  for (const experience of data.experiences) {
    await Experience.findOneAndUpdate(
      { company: experience.company, role: experience.role, startDate: experience.startDate },
      { $set: experience },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  for (const socialLink of data.socialLinks) {
    await SocialLink.findOneAndUpdate(
      { platform: socialLink.platform },
      { $set: socialLink },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }
}

async function main() {
  const apply = process.argv.includes("--apply");
  const allowProduction = process.argv.includes("--allow-production");
  const sourceUri = requireEnv("SOURCE_MONGODB_URI");
  const sourceDbName = process.env.SOURCE_DB_NAME?.trim();
  const targetUri = requireEnv("MONGODB_URI");
  const targetDbName = requireEnv("MONGODB_DB_NAME");
  if (apply && targetDbName === "portfolio_prod" && !allowProduction) {
    throw new Error("Refusing to modify portfolio_prod without --allow-production");
  }
  const canonicalBaseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";

  const sourceClient = new MongoClient(sourceUri);
  await sourceClient.connect();

  try {
    const sourceDb = sourceClient.db(sourceDbName || undefined);
    const settings = await sourceDb.collection<LegacySettings>("portfoliosettings").findOne({});
    if (!settings) throw new Error("Legacy PortfolioSettings document was not found");

    const [projects, experiences, socialLinks, skills] = await Promise.all([
      sourceDb.collection<LegacyProject>("projects").find({}).sort({ order: 1 }).toArray(),
      sourceDb.collection<LegacyExperience>("experiences").find({}).sort({ order: 1 }).toArray(),
      sourceDb.collection<LegacySocialLink>("sociallinks").find({}).sort({ order: 1 }).toArray(),
      sourceDb.collection<{ _id: unknown; name: string }>("skills").find({}, { projection: { name: 1 } }).toArray(),
    ]);

    const data = buildLegacyMigration({
      settings,
      projects,
      experiences,
      socialLinks,
      skills: skills.map((skill) => ({ _id: skill._id as { toString(): string }, name: skill.name })),
      context: {
        ownerName: "Anmol Singh",
        professionalTitle: "Full Stack Developer",
        canonicalBaseUrl,
        defaultLocation: "Jaipur, Rajasthan, India",
        expectedGraduation: "Expected 2028",
      },
    });

    await validateModels(data);

    if (apply) {
      await mongoose.connect(targetUri, { dbName: targetDbName, autoIndex: true });
      await applyMigration(data);
    }

    console.log(JSON.stringify({
      mode: apply ? "applied" : "dry-run",
      sourceDatabase: sourceDb.databaseName,
      targetDatabase: apply ? targetDbName : null,
      counts: {
        siteSettings: 1,
        aboutPage: 1,
        projects: data.projects.length,
        experiences: data.experiences.length,
        socialLinks: data.socialLinks.length,
      },
      excludedCollections: ["skills", "achievements", "admins", "contactmessages", "media"],
    }, null, 2));
  } finally {
    await sourceClient.close();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
