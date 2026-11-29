import "server-only";
import { MongoClient } from "mongodb";
import { getServerEnv } from "@/lib/env.server";

const globalForAuthMongo = globalThis as typeof globalThis & {
  __portfolioAuthMongoClient?: MongoClient;
};

export function getAuthMongoClient() {
  if (globalForAuthMongo.__portfolioAuthMongoClient) {
    return globalForAuthMongo.__portfolioAuthMongoClient;
  }

  const env = getServerEnv();
  const client = new MongoClient(env.MONGODB_URI, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 10_000,
  });

  if (env.NODE_ENV !== "production") {
    globalForAuthMongo.__portfolioAuthMongoClient = client;
  }

  return client;
}

export function getAuthMongoDb() {
  return getAuthMongoClient().db(getServerEnv().MONGODB_DB_NAME);
}
