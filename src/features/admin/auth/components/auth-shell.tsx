import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";

type AuthShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthShell({ eyebrow, title, description, children }: AuthShellProps) {
  return (
    <Container className="flex min-h-[calc(100dvh-4rem)] items-center py-10 sm:py-16">
      <div className="grid w-full gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(22rem,0.55fr)] lg:items-start lg:gap-20">
        <div className="max-w-[38rem]">
          <p className="type-eyebrow text-accent">{eyebrow}</p>
          <h1 className="type-title mt-5 max-w-[12ch]">{title}</h1>
          <p className="mt-5 max-w-[52ch] text-base leading-7 text-ink-muted">{description}</p>
          <div className="mt-10 grid gap-3 border-t border-line/60 pt-6 text-sm leading-6 text-ink-muted sm:grid-cols-2">
            <p>Password + authenticator app</p>
            <p>Two active sessions maximum</p>
            <p>Single-use recovery codes</p>
            <p>Every action audit logged</p>
          </div>
        </div>
        <div className="rounded-[1.5rem] border border-line/80 bg-surface p-5 sm:p-7">{children}</div>
      </div>
    </Container>
  );
}
