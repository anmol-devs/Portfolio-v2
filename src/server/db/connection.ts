import "server-only";
import mongoose from "mongoose";
import { getServerEnv } from "@/lib/env.server";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  __portfolioMongooseCache?: MongooseCache;
};

const cached = globalForMongoose.__portfolioMongooseCache ?? {
  connection: null,
  promise: null,
};

if (process.env.NODE_ENV !== "production") {
  globalForMongoose.__portfolioMongooseCache = cached;
}

mongoose.set("strictQuery", true);

export async function connectDB() {
  if (cached.connection) return cached.connection;

  if (!cached.promise) {
    const env = getServerEnv();
    cached.promise = mongoose.connect(env.MONGODB_URI, {
      dbName: env.MONGODB_DB_NAME,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
      autoIndex: env.NODE_ENV !== "production",
    });
  }

  try {
    cached.connection = await cached.promise;
    return cached.connection;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
}

export async function disconnectDB() {
  if (!cached.connection) return;
  await mongoose.disconnect();
  cached.connection = null;
  cached.promise = null;
}
