import dotenv from "dotenv";
import mongoose from "mongoose";
import { planProjectCaseStudyUpdates } from "../src/config/project-case-studies.js";
import { Project } from "../src/server/db/models/index.js";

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
  const projects = await Project.find().select({ slug: 1, caseStudy: 1 }).lean();
  const changes = planProjectCaseStudyUpdates(projects);

  if (apply) {
    for (const change of changes) {
      await Project.updateOne({ slug: change.slug }, { $set: change.updates }, { runValidators: true });
    }
  }

  console.log(JSON.stringify({
    mode: apply ? "applied" : "dry-run",
    database: dbName,
    projectChanges: changes,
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
