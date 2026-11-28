import Link from "next/link";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="flex min-h-dvh flex-col justify-center py-20">
      <p className="type-eyebrow text-accent">404</p>
      <h1 className="type-display mt-5 max-w-[9ch]">This page is elsewhere.</h1>
      <p className="type-body mt-6 max-w-[46ch] text-ink-muted">The route does not exist or has moved.</p>
      <Link href="/" className="mt-8 w-fit rounded-full bg-paper px-5 py-3 text-sm font-semibold text-paper-ink transition-colors hover:bg-white">
        Return home
      </Link>
    </Container>
  );
}
