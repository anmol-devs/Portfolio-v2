import type { CSSProperties, ComponentProps } from "react";
import { cn } from "@/lib/cn";

type BorderBeamProps = ComponentProps<"div"> & {
  color?: string;
  length?: number;
  thickness?: number;
  speed?: number;
  delay?: number;
};

type BeamStyle = CSSProperties & {
  "--border-beam-color": string;
  "--border-beam-length": string;
  "--border-beam-thickness": string;
  "--border-beam-duration": string;
  "--border-beam-delay": string;
};

export function BorderBeam({
  color = "#ededed",
  length = 10,
  thickness = 1,
  speed = 5,
  delay = 0,
  className,
  style,
  children,
  ...props
}: BorderBeamProps) {
  const beamStyle: BeamStyle = {
    "--border-beam-color": color,
    "--border-beam-length": `${length}%`,
    "--border-beam-thickness": `${thickness}px`,
    "--border-beam-duration": `${speed}s`,
    "--border-beam-delay": `${delay}s`,
    ...style,
  } as BeamStyle;

  return (
    <div data-border-beam="" className={cn("relative", className)} style={beamStyle} {...props}>
      {children}
      <span aria-hidden="true" className="border-beam-ring" />
    </div>
  );
}
