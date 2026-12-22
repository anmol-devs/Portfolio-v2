import dotenv from "dotenv";
import mongoose from "mongoose";
import { DEFAULT_HERO_ROTATING_ROLES, DEFAULT_HERO_TAGLINE, DEFAULT_HIRE_LABEL } from "../src/config/hero.js";
import { SiteSettings } from "../src/server/db/models/index.js";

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
  const settings = await SiteSettings.findOne({ key: "site" });
  if (!settings) throw new Error("Site settings are not configured");

  const before = {
    tagline: settings.hero.tagline,
    rotatingRoles: [...settings.hero.rotatingRoles],
    hireLabel: settings.hero.hireLabel,
  };

  settings.hero.tagline = DEFAULT_HERO_TAGLINE;
  settings.hero.rotatingRoles = [...DEFAULT_HERO_ROTATING_ROLES];
  settings.hero.hireLabel = DEFAULT_HIRE_LABEL;
  await settings.validate();

  if (apply) await settings.save();

  console.log(JSON.stringify({
    mode: apply ? "applied" : "dry-run",
    database: dbName,
    before,
    after: {
      tagline: settings.hero.tagline,
      rotatingRoles: [...settings.hero.rotatingRoles],
      hireLabel: settings.hero.hireLabel,
    },
    mediaReferencesPreserved: {
      artworkMediaId: settings.hero.artworkMediaId?.toString() ?? null,
      portraitMediaId: settings.hero.portraitMediaId?.toString() ?? null,
    },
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
