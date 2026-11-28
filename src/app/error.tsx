"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorBoundary({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="flex min-h-dvh flex-col justify-center py-20">
      <p className="type-eyebrow text-accent">Unexpected error</p>
      <h1 className="type-title mt-5 max-w-[13ch]">Something interrupted the page.</h1>
      <p className="type-body mt-6 max-w-[48ch] text-ink-muted">Try the page again. If the problem persists, return later while the issue is investigated.</p>
      <Button className="mt-8 w-fit" onClick={reset}>Try again</Button>
    </Container>
  );
}
