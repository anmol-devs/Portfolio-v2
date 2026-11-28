import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line/60">
        <Container className="flex min-h-16 items-center justify-between gap-4">
          <Link href="/admin" className="font-mono text-xs uppercase tracking-[0.16em] text-ink">Portfolio admin</Link>
          <Link href="/" className="text-sm text-ink-muted transition-colors hover:text-ink">Back to site</Link>
        </Container>
      </header>
      <main>{children}</main>
    </div>
  );
}
