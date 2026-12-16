"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SegmentedTabs } from "@/features/admin/components/admin-controls";
import { cn } from "@/lib/cn";

export type ProjectStatusFilter = "all" | "published" | "draft" | "archived";

export function ProjectFilters({
  status,
  query,
  counts,
}: {
  status: ProjectStatusFilter;
  query: string;
  counts: { all: number; published: number; draft: number; archived: number };
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query);
  const [pending, startTransition] = useTransition();

  const navigate = (nextStatus: ProjectStatusFilter, nextQuery = search) => {
    const params = new URLSearchParams();
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const suffix = params.toString();
    startTransition(() => router.push(suffix ? `/admin/projects?${suffix}` : "/admin/projects", { scroll: false }));
  };

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3 transition-opacity", pending && "opacity-65")}>
      <SegmentedTabs
        ariaLabel="Project status"
        value={status}
        onChange={(next) => navigate(next)}
        options={[
          { value: "all", label: "All", count: counts.all },
          { value: "published", label: "Published", count: counts.published },
          { value: "draft", label: "Draft", count: counts.draft },
          { value: "archived", label: "Archived", count: counts.archived },
        ]}
      />
      <form
        className="flex w-full min-w-0 items-center gap-2 sm:w-auto"
        onSubmit={(event) => { event.preventDefault(); navigate(status, search); }}
      >
        <label htmlFor="project-search" className="sr-only">Search projects</label>
        <div className="relative min-w-0 flex-1 sm:flex-none">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" strokeWidth={1.8} />
          <input
            id="project-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title, slug or summary"
            className="h-9 w-full rounded-full border border-white/10 bg-surface pl-8 pr-3 text-xs text-ink outline-none placeholder:text-ink-muted/55 focus:border-focus/60 sm:w-64"
          />
        </div>
        <button type="submit" className="h-9 shrink-0 rounded-full border border-white/10 bg-surface px-3.5 text-xs text-ink-muted transition-colors hover:text-ink">Search</button>
      </form>
    </div>
  );
}
