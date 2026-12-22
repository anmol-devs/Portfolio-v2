import dotenv from "dotenv";
import mongoose from "mongoose";
import { planMissingTechStack, planProjectShowcaseUpdates } from "../src/config/portfolio-showcase.js";
import { Project, SiteSettings, TechStackItem } from "../src/server/db/models/index.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const allowProduction = process.argv.includes("--allow-production");
  const uri = requireEnv("MONGODB_URI");
  const dbName = requireEnv("MONGODB_DB_NAME");
  if (apply && dbName === "portfolio_prod" && !allowProduction) {
    throw new Error("Refusing to modify portfolio_prod without --allow-production");
  }

  await mongoose.connect(uri, { dbName, autoIndex: false, serverSelectionTimeoutMS: 15_000 });

  const projects = await Project.find().select({ slug: 1, category: 1, launchStatus: 1, technologies: 1 }).lean();
  const projectChanges = planProjectShowcaseUpdates(projects);

  const settings = await SiteSettings.findOne({ key: "site" }).select({ sectionCopy: 1 }).lean();
  if (!settings) throw new Error("Site settings are not configured");
  const needsTechStackTitle = !settings.sectionCopy.techStackTitle;

  const existingTech = await TechStackItem.find().select({ label: 1 }).lean();
  const missingTech = planMissingTechStack(existingTech.map((item) => item.label));

  if (apply) {
    for (const change of projectChanges) {
      await Project.updateOne({ slug: change.slug }, { $set: change.updates }, { runValidators: true });
    }
    if (needsTechStackTitle) {
      await SiteSettings.updateOne({ key: "site" }, { $set: { "sectionCopy.techStackTitle": "Tech Stack" } });
    }
    for (const item of missingTech) {
      await TechStackItem.updateOne(
        { label: item.label },
        { $setOnInsert: item },
        { upsert: true, runValidators: true, setDefaultsOnInsert: true },
      );
    }
  }

  console.log(JSON.stringify({
    mode: apply ? "applied" : "dry-run",
    database: dbName,
    projectChanges,
    sectionCopy: { techStackTitleAdded: needsTechStackTitle },
    techStackItemsAdded: missingTech.map((item) => item.label),
  }, null, 2));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
