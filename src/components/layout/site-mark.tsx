import Link from "next/link";

export function SiteMark() {
  return (
    <Link
      href="/"
      aria-label="AS — Anmol Singh home"
      className="inline-flex size-8 items-center justify-center rounded-lg bg-paper text-[0.68rem] font-semibold tracking-[-0.04em] text-paper-ink"
    >
      AS
    </Link>
  );
}
