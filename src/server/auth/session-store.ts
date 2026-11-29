import "server-only";
import { getAuthMongoDb } from "@/server/auth/mongo";
import { MAX_ADMIN_SESSIONS, selectSessionsToRevoke, type ManagedSession } from "@/server/auth/session-limit";

type SessionDocument = ManagedSession & {
  userId: string;
};

export async function enforceSessionLimit(userId: string) {
  const collection = getAuthMongoDb().collection<SessionDocument>("session");
  const sessions = await collection.find({ userId }).toArray();

  const tokens = selectSessionsToRevoke(sessions, MAX_ADMIN_SESSIONS).map((session) => session.token);
  if (tokens.length === 0) return 0;

  const result = await collection.deleteMany({ token: { $in: tokens } });
  return result.deletedCount;
}
