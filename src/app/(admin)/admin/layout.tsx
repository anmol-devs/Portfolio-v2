import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Container } from "@/components/ui/container";
import { getAdminSession } from "@/server/auth/access";
import { signOutAction } from "@/server/auth/actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const adminLinks = [
  ["Dashboard", "/admin"],
  ["Projects", "/admin/projects"],
  ["Music", "/admin/music"],
  ["Tech Stack", "/admin/tech-stack"],
  ["Experience", "/admin/experience"],
  ["Social", "/admin/social-links"],
  ["About", "/admin/about"],
  ["Settings", "/admin/settings"],
  ["Media", "/admin/media"],
  ["Messages", "/admin/messages"],
  ["Security", "/admin/security"],
  ["Backup", "/admin/backup"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const session = await getAdminSession();

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#admin-content" className="skip-link">
        Skip to admin content
      </a>
      <header className="border-b border-line/60">
        <Container className="flex min-h-16 flex-wrap items-center justify-between gap-4 py-3">
          <Link href={session ? "/admin" : "/admin/login"} className="font-mono text-xs uppercase tracking-[0.16em] text-ink">
            Portfolio admin
          </Link>
          <div className="flex items-center gap-5">
            <Link href="/" className="text-sm text-ink-muted transition-colors hover:text-ink">
              Back to site
            </Link>
            {session ? (
              <form action={signOutAction}>
                <button type="submit" className="text-sm text-ink-muted transition-colors hover:text-ink">
                  Sign out
                </button>
              </form>
            ) : null}
          </div>
        </Container>
        {session ? (
          <Container className="pb-3">
            <nav aria-label="Admin" className="-mx-1 flex gap-1 overflow-x-auto pb-1">
              {adminLinks.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-transparent px-3 text-xs text-ink-muted transition-colors hover:border-line hover:text-ink"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </Container>
        ) : null}
      </header>
      <main id="admin-content">{children}</main>
    </div>
  );
}
