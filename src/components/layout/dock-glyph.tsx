import type { DockGlyph as DockGlyphName } from "@/config/navigation";

export function DockGlyph({ name }: { name: DockGlyphName }) {
  const paths = (() => {
    switch (name) {
      case "home":
        return (
          <>
            <path d="M3.5 11.2 12 4l8.5 7.2" />
            <path d="M6 9.6V20h12V9.6" />
            <path className="liquid-door" d="M10 20v-5h4v5Z" />
          </>
        );
      case "projects":
        return (
          <>
            <path d="M3.5 7.2V5.7A1.7 1.7 0 0 1 5.2 4h4l2.2 2.2h7.4a1.7 1.7 0 0 1 1.7 1.7V18a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2Z" />
            <path d="M3.5 9.5h17M8 13.2h4.5" />
          </>
        );
      case "resume":
        return (
          <>
            <path d="M6 3.5h8l4 4V20H6Z" />
            <path d="M14 3.5V8h4M9 12h6M9 15.5h4.5" />
          </>
        );
      case "contact":
        return (
          <>
            <path d="M3.5 6.4h17v11.2h-17Z" />
            <path d="m4.5 7.5 7.5 6 7.5-6" />
          </>
        );
    }
  })();

  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths}
    </svg>
  );
}
