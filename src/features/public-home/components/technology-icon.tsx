import { technologyIconDefinition, type TechnologyIconKey } from "@/config/technology-icons";

function initials(label: string) {
  return label
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function TechnologyIcon({
  iconKey,
  label,
  className = "size-5",
}: {
  iconKey?: TechnologyIconKey;
  label: string;
  className?: string;
}) {
  const definition = technologyIconDefinition(iconKey);
  if (!definition?.path) {
    return (
      <span aria-hidden="true" className={`${className} grid place-items-center rounded bg-current/10 font-mono text-[0.46rem] font-semibold tracking-[-0.04em]`}>
        {initials(label)}
      </span>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} style={{ color: definition.hex }} fill="currentColor">
      <path d={definition.path} />
    </svg>
  );
}
