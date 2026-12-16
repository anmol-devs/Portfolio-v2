"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SegmentedTabs } from "@/features/admin/components/admin-controls";
import type { MessageFilter, MessageTypeFilter } from "@/server/contact/queries";
import { cn } from "@/lib/cn";

export function InquiryFilters({
  type,
  filter,
  query,
  counts,
}: {
  type: MessageTypeFilter;
  filter: MessageFilter;
  query: string;
  counts: { total: number; bookCall: number; directContact: number };
}) {
  const router = useRouter();
  const [search, setSearch] = useState(query);
  const [pending, startTransition] = useTransition();

  const navigate = (nextType: MessageTypeFilter, nextFilter: MessageFilter, nextQuery = search) => {
    const params = new URLSearchParams();
    if (nextType !== "all") params.set("type", nextType);
    if (nextFilter !== "all") params.set("filter", nextFilter);
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const suffix = params.toString();
    startTransition(() => router.push(suffix ? `/admin/inquiries?${suffix}` : "/admin/inquiries", { scroll: false }));
  };

  return (
    <div className={cn("space-y-3 transition-opacity", pending && "opacity-65")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <SegmentedTabs
            ariaLabel="Inquiry type"
            value={type}
            onChange={(next) => navigate(next, filter)}
            options={[
              { value: "all", label: "All", count: counts.total },
              { value: "book_call", label: "Book a Call", count: counts.bookCall },
              { value: "direct_contact", label: "Direct Contact", count: counts.directContact },
            ]}
          />
          <SegmentedTabs
            ariaLabel="Inquiry status"
            size="sm"
            value={filter}
            onChange={(next) => navigate(type, next)}
            options={[
              { value: "all", label: "All status" },
              { value: "unread", label: "Unread" },
              { value: "replied", label: "Replied" },
            ]}
          />
        </div>
        <form
          className="flex w-full min-w-0 items-center gap-2 sm:w-auto"
          onSubmit={(event) => {
            event.preventDefault();
            navigate(type, filter, search);
          }}
        >
          <label htmlFor="inquiry-search" className="sr-only">Search inquiries</label>
          <div className="relative min-w-0 flex-1 sm:flex-none">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" strokeWidth={1.8} />
            <input
              id="inquiry-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email or text"
              className="h-9 w-full rounded-full border border-white/10 bg-surface pl-8 pr-3 text-xs text-ink outline-none placeholder:text-ink-muted/55 focus:border-focus/60 sm:w-64"
            />
          </div>
          <button type="submit" className="h-9 shrink-0 rounded-full border border-white/10 bg-surface px-3.5 text-xs text-ink-muted transition-colors hover:text-ink">Search</button>
        </form>
      </div>
    </div>
  );
}
