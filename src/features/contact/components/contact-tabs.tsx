"use client";

import { useMemo } from "react";
import { MorphingTabs, type MorphingTabsItem } from "@/components/motion/morphing-tabs";
import { BookCallPanel } from "@/features/contact/components/book-call-panel";
import { DirectContactPanel } from "@/features/contact/components/direct-contact-panel";
import type { MediaImageView, ProfileView } from "@/features/public-home/types";

export function ContactTabs({ profile, portrait }: { profile: ProfileView; portrait?: MediaImageView }) {
  const items = useMemo<MorphingTabsItem[]>(
    () => [
      {
        id: "book",
        label: "Book a call",
        content: <BookCallPanel profile={profile} portrait={portrait} />,
      },
      {
        id: "direct",
        label: "Direct contact",
        content: <DirectContactPanel profile={profile} />,
      },
    ],
    [portrait, profile],
  );

  return (
    <MorphingTabs
      items={items}
      defaultValue="book"
      ariaLabel="Contact options"
      className="w-full"
      classNames={{
        root: "contact-tabs-shell",
        activeTab: "contact-tabs-active-tab",
        content: "contact-tabs-panel min-h-[clamp(28rem,60dvh,46rem)]",
      }}
    />
  );
}
