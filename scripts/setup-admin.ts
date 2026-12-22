import dotenv from "dotenv";
import { MongoClient } from "mongodb";
import { normalizeAdminLoginEmail } from "../src/lib/admin-login.js";
import { getPasswordPolicyIssue } from "../src/lib/password-policy.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const name = process.env.ADMIN_NAME?.trim() || "Anmol Singh";
  const loginId = requireEnv("ADMIN_EMAIL").toLowerCase();
  const email = normalizeAdminLoginEmail(loginId);
  const password = requireEnv("ADMIN_PASSWORD");
  const uri = requireEnv("MONGODB_URI");
  const dbName = requireEnv("MONGODB_DB_NAME");
  requireEnv("BETTER_AUTH_SECRET");

  const passwordIssue = getPasswordPolicyIssue(password);
  if (passwordIssue) throw new Error(`ADMIN_PASSWORD: ${passwordIssue}`);

  const client = new MongoClient(uri);
  await client.connect();

  try {
    const db = client.db(dbName);
    const existingUsers = await db.collection("user").countDocuments();
    if (existingUsers > 0) {
      throw new Error("An admin user already exists. This setup path creates exactly one administrator and will not add another.");
    }

    if (!apply) {
      console.log(JSON.stringify({ mode: "dry-run", database: dbName, admin: loginId, next: "Re-run with --apply" }, null, 2));
      return;
    }

    const bootstrapGlobal = globalThis as typeof globalThis & { __portfolioAdminBootstrap?: boolean };
    bootstrapGlobal.__portfolioAdminBootstrap = true;
    const { getAuth } = await import("../src/server/auth/auth.js");
    const result = await getAuth().api.signUpEmail({
      body: { name, email, password },
    });

    await db.collection("adminauditlogs").insertOne({
      actorId: result.user.id,
      action: "auth.admin.bootstrap",
      targetType: "user",
      targetId: result.user.id,
      metadata: { source: "setup-admin-script" },
      requestId: crypto.randomUUID(),
      createdAt: new Date(),
    });

    console.log(JSON.stringify({ mode: "created", database: dbName, admin: loginId, totp: "Pending first login" }, null, 2));
  } finally {
    await client.close();
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Admin setup failed");
    process.exit(1);
  });
