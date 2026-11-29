import Link from "next/link";
import { headers } from "next/headers";
import { Container } from "@/components/ui/container";
import { requireAdmin } from "@/server/auth/access";
import { getAuth } from "@/server/auth/auth";
import { connectDB } from "@/server/db/connection";
import { ContactMessage, Experience, Project, SocialLink } from "@/server/db/models";

export const instant = false;

export default async function AdminDashboardPage() {
  const session = await requireAdmin();
  const requestHeaders = await headers();
  await connectDB();

  const [projects, draftProjects, experiences, socials, unreadMessages, sessions] = await Promise.all([
    Project.countDocuments(),
    Project.countDocuments({ status: "draft" }),
    Experience.countDocuments(),
    SocialLink.countDocuments(),
    ContactMessage.countDocuments({ isRead: false }),
    getAuth().api.listSessions({ headers: requestHeaders }),
  ]);

  const stats = [
    ["Projects", projects, `${draftProjects} drafts`],
    ["Experience", experiences, "timeline entries"],
    ["Social links", socials, "public profiles"],
    ["Unread messages", unreadMessages, "contact inbox"],
    ["Active sessions", sessions.length, "maximum two"],
  ] as const;

  return (
    <Container className="py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="type-eyebrow text-accent">Authenticated</p>
          <h1 className="type-title mt-4">Control room.</h1>
          <p className="mt-4 max-w-[56ch] text-sm leading-6 text-ink-muted">
            Signed in as {session.user.email}. Database content and account security are available below.
          </p>
        </div>
        <div className="rounded-full border border-success/40 px-4 py-2 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-success">
          TOTP enabled
        </div>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(([label, value, note]) => (
          <div key={label} className="rounded-2xl border border-line/70 bg-surface p-5">
            <p className="font-mono text-[0.62rem] uppercase tracking-[0.14em] text-ink-muted">{label}</p>
            <p className="mt-4 font-display text-5xl leading-none text-ink">{value}</p>
            <p className="mt-2 text-xs text-ink-muted">{note}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line/70 bg-surface p-6">
          <p className="type-eyebrow text-ink-muted">Content management</p>
          <h2 className="mt-3 text-xl font-semibold text-ink">Edit what visitors see</h2>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Project, experience, About and profile workflows continue in the content phase. Authentication and protected access are active now.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/admin/projects" className="rounded-full bg-paper px-4 py-2 text-sm font-semibold text-paper-ink">Projects</Link>
            <Link href="/admin/security" className="rounded-full border border-line px-4 py-2 text-sm text-ink">Security</Link>
          </div>
        </section>
        <section className="rounded-2xl border border-line/70 bg-surface p-6">
          <p className="type-eyebrow text-ink-muted">Account posture</p>
          <h2 className="mt-3 text-xl font-semibold text-ink">Password and TOTP required</h2>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Sessions expire after seven days. Only the two newest sessions remain active, and sensitive actions are rate limited.
          </p>
          <Link href="/admin/security" className="mt-5 inline-block text-sm text-accent underline underline-offset-4">Review sessions and audit log</Link>
        </section>
      </div>
    </Container>
  );
}
