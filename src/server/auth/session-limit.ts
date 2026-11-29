export type ManagedSession = {
  id: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
};

export const MAX_ADMIN_SESSIONS = 2;

export function selectSessionsToRevoke<T extends ManagedSession>(sessions: T[], maximum = MAX_ADMIN_SESSIONS, now = new Date()) {
  const expired = sessions.filter((session) => session.expiresAt.getTime() <= now.getTime());
  const active = sessions
    .filter((session) => session.expiresAt.getTime() > now.getTime())
    .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
  const excess = active.slice(Math.max(maximum, 0));
  return [...expired, ...excess];
}
