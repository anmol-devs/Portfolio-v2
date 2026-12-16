"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { SegmentedTabs } from "@/features/admin/components/admin-controls";
import type { MusicLanguageAdminData } from "@/server/admin/music/types";
import { cn } from "@/lib/cn";

export function MusicLanguageFilter({ languages, filter }: { languages: MusicLanguageAdminData[]; filter: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className={cn("overflow-x-auto transition-opacity", pending && "opacity-65")}>
      <SegmentedTabs
        ariaLabel="Music language filter"
        value={filter}
        onChange={(next) => startTransition(() => router.push(next === "all" ? "/admin/music" : `/admin/music?language=${encodeURIComponent(next)}`, { scroll: false }))}
        options={[
          { value: "all", label: "All" },
          ...languages.map((language) => ({ value: language.key, label: language.label, ariaLabel: `${language.label}: ${language.trackCount} tracks` })),
        ]}
      />
    </div>
  );
}
