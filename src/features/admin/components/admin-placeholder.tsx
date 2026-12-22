import { Container } from "@/components/ui/container";

type AdminPlaceholderProps = {
  title: string;
  description: string;
};

export function AdminPlaceholder({ title, description }: AdminPlaceholderProps) {
  return (
    <Container className="py-12 sm:py-16">
      <p className="font-geist text-[0.72rem] font-medium uppercase leading-[1.2] tracking-[0.16em] text-accent">Admin foundation</p>
      <h1 className="mt-5 max-w-[14ch] text-balance font-geist text-[clamp(2.25rem,1.4rem+3vw,4rem)] font-semibold leading-[1.02] tracking-[-0.04em]">{title}</h1>
      <p className="type-body mt-5 max-w-[60ch] text-ink-muted">{description}</p>
      <div className="mt-10 rounded-[1.5rem] border border-dashed border-line bg-surface/60 p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted">Phase 1 route shell</p>
        <p className="mt-3 max-w-[62ch] text-sm leading-6 text-ink-muted">
          Authentication, validation, database queries and the production interface will be implemented in their dedicated phases.
        </p>
      </div>
    </Container>
  );
}
