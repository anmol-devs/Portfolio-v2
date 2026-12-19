import crypto from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { normalizeAdminLoginEmail } from "../../../src/lib/admin-login";

let envLoaded = false;

function loadEnv() {
  if (envLoaded) return;
  dotenv.config({ path: path.resolve(process.cwd(), ".env.local"), quiet: true });
  envLoaded = true;
}

export async function connectAdminTestDb() {
  loadEnv();
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required for authenticated admin Playwright tests.");
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB_NAME,
      serverSelectionTimeoutMS: 15_000,
    });
  }
  if (!mongoose.connection.db) throw new Error("MongoDB connection is not ready.");
  return mongoose.connection.db;
}

export async function disconnectAdminTestDb() {
  if (mongoose.connection.readyState === 0) return;
  try {
    await mongoose.disconnect();
  } catch (error) {
    if (!(error instanceof Error && error.name === "MongoClientClosedError")) throw error;
  }
}

export async function createAdminTestSession() {
  const db = await connectAdminTestDb();
  const configuredEmail = process.env.ADMIN_EMAIL ? normalizeAdminLoginEmail(process.env.ADMIN_EMAIL) : undefined;
  const user = (configuredEmail ? await db.collection("user").findOne({ email: configuredEmail }) : null)
    ?? (await db.collection("user").findOne({}));
  if (!user) throw new Error("No admin user exists. Run npm run admin:setup:apply before admin Playwright tests.");
  if (!user.twoFactorEnabled) throw new Error("The admin user must have two-factor authentication enabled for admin Playwright tests.");
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is required for authenticated admin Playwright tests.");

  const token = crypto.randomBytes(24).toString("hex");
  const now = new Date();
  const sessionId = new mongoose.Types.ObjectId();
  await db.collection("session").insertOne({
    _id: sessionId,
    expiresAt: new Date(now.getTime() + 60 * 60 * 1000),
    token,
    createdAt: now,
    updatedAt: now,
    ipAddress: "127.0.0.1",
    userAgent: "portfolio-admin-e2e",
    userId: user._id,
  });

  const signature = crypto.createHmac("sha256", secret).update(token).digest("base64");
  return {
    sessionId,
    cookie: {
      name: "portfolio.session_token",
      value: encodeURIComponent(`${token}.${signature}`),
      url: "http://127.0.0.1:3000",
      httpOnly: true,
      sameSite: "Lax" as const,
    },
    cleanup: async () => {
      await db.collection("session").deleteOne({ _id: sessionId });
    },
  };
}

export function uniqueTestSuffix(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
}
