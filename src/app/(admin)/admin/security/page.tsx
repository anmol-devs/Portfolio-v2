import { headers } from "next/headers";
import { AdminBadge } from "@/features/admin/components/admin-badge";
import { AdminContainer } from "@/features/admin/components/admin-container";
import { AdminPageHeader } from "@/features/admin/content/components/content-ui";
import { ChangePasswordForm, BackupCodesForm } from "@/features/admin/security/components/security-forms";
import { requireAdmin } from "@/server/auth/access";
import { getAuth } from "@/server/auth/auth";
import { revokeOtherSessionsAction, revokeSessionByIdAction } from "@/server/auth/actions";
import { connectDB } from "@/server/db/connection";
import { AdminAuditLog } from "@/server/db/models";

export const instant = false;

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export default async function AdminSecurityPage() {
  const session = await requireAdmin();
  const requestHeaders = await headers();
  const [sessions] = await Promise.all([getAuth().api.listSessions({ headers: requestHeaders })]);

  await connectDB();
  const auditLogs = await AdminAuditLog.find().sort({ createdAt: -1 }).limit(25).lean();

  return (
    <AdminContainer>
      <AdminPageHeader
        eyebrow="Account security"
        title="Security."
        description="Authenticator protection is required. Review sessions, rotate credentials and inspect recent sensitive actions here."
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.62fr)]">
        <section className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6" aria-labelledby="sessions-title">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="sessions-title" className="text-xl font-semibold text-ink">Active sessions</h2>
              <p className="mt-1 text-xs text-ink-muted">Five-day expiry. The two newest sessions are retained.</p>
            </div>
            <form action={revokeOtherSessionsAction}>
              <button type="submit" className="rounded-full border border-line px-4 py-2 text-sm text-ink-muted transition-colors hover:text-ink">
                Revoke others
              </button>
            </form>
          </div>
          <div className="mt-5 divide-y divide-line/60">
            {sessions.map((item) => {
              const current = item.id === session.session.id;
              return (
                <div key={item.id} className="grid grid-cols-[minmax(0,1fr)] gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm text-ink">{current ? "This browser" : "Other session"}</p>
                      <AdminBadge size="sm" tone={current ? "success" : "neutral"} dot>{current ? "Current" : "Active"}</AdminBadge>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-ink-muted">{item.userAgent || "Unknown browser"}</p>
                    <p className="mt-1 font-mono text-[0.62rem] text-ink-muted">{item.ipAddress || "Unknown IP"} · {formatDate(item.createdAt)}</p>
                  </div>
                  {!current ? (
                    <form action={revokeSessionByIdAction}>
                      <input type="hidden" name="sessionId" value={item.id} />
                      <button type="submit" className="text-sm text-red-200 underline underline-offset-4">Revoke</button>
                    </form>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>

        <div className="min-w-0 space-y-6">
          <section className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6" aria-labelledby="password-title">
            <h2 id="password-title" className="text-xl font-semibold text-ink">Change password</h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted">Changing it revokes every other session.</p>
            <div className="mt-5"><ChangePasswordForm /></div>
          </section>
          <section className="min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6" aria-labelledby="recovery-title">
            <h2 id="recovery-title" className="text-xl font-semibold text-ink">Recovery codes</h2>
            <p className="mt-1 text-xs leading-5 text-ink-muted">Generate a new set if the old set may be exposed.</p>
            <div className="mt-5"><BackupCodesForm /></div>
          </section>
        </div>
      </div>

      <section className="mt-6 min-w-0 rounded-[24px] border border-white/[0.08] bg-surface p-5 sm:p-6" aria-labelledby="audit-title">
        <h2 id="audit-title" className="text-xl font-semibold text-ink">Recent audit events</h2>
        <p className="mt-1 text-xs text-ink-muted">Safe metadata only; credentials and tokens are never recorded.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-ink-muted">
                <th className="py-3 pr-4 font-medium">Action</th>
                <th className="py-3 pr-4 font-medium">Target</th>
                <th className="py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((entry) => (
                <tr key={entry._id.toString()} className="border-b border-line/40 last:border-0">
                  <td className="py-3 pr-4 font-mono text-xs text-ink">{entry.action}</td>
                  <td className="py-3 pr-4 text-ink-muted">{entry.targetType}{entry.targetId ? ` · ${entry.targetId}` : ""}</td>
                  <td className="py-3 text-ink-muted">{formatDate(entry.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {auditLogs.length === 0 ? <p className="py-6 text-sm text-ink-muted">No audit events recorded yet.</p> : null}
        </div>
      </section>
    </AdminContainer>
  );
}
