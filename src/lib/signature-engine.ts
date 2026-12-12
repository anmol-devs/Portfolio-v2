import signatureConfig from "@/config/hamburg-signature.json";
import signatureGlyphOutlines from "@/config/hamburg-outline-glyphs.json";
import signatureBrushCaps from "@/config/hamburg-brush-caps.json";
import signatureInkPaths from "@/config/hamburg-ink-paths.json";

export type SignatureSegment = {
  char: string;
  endProgress: number;
  durationMs: number;
};

export type SignatureBrushCap = {
  x: number;
  y: number;
  r: number;
  strokeId?: string;
  progress: number;
};

export type SignatureStrokeLayer = {
  id: string;
  char: string;
  path: string;
  clipPath: string;
  startProgress: number;
  endProgress: number;
};

export type SignatureConfig = {
  text: string;
  fontFamily: string;
  fontWeight: number;
  viewBox: { width: number; height: number };
  fontSize: number;
  textX: number;
  textY: number;
  maskStrokeWidth: number;
  path: string;
  outline: string;
  glyphOutlines: string[];
  brushCaps: SignatureBrushCap[];
  strokes: SignatureStrokeLayer[];
  segments: SignatureSegment[];
  timing: {
    holdMs: number;
    fadeMs: number;
    introDelayMs: number;
  };
  stage: {
    maxWidthRem: number;
    introFadeMs: number;
    introTranslateMs: number;
  };
};

export type SignatureTimelineEntry = SignatureSegment & {
  index: number;
  startProgress: number;
  startMs: number;
  endMs: number;
};

export const SIGNATURE: SignatureConfig = {
  ...(signatureConfig as Omit<SignatureConfig, "outline">),
  outline: signatureGlyphOutlines.join(" "),
  glyphOutlines: signatureGlyphOutlines,
  brushCaps: signatureBrushCaps,
  strokes: signatureInkPaths.strokes,
};

function clamp01(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function easeSignatureProgress(progress: number) {
  const value = clamp01(progress);
  return 0.32 * value + 0.68 * (0.5 - 0.5 * Math.cos(Math.PI * value));
}

function easeCursiveTailProgress(progress: number) {
  const value = clamp01(progress);
  return 0.42 * value + 0.58 * (0.5 - 0.5 * Math.cos(Math.PI * value));
}

export function getSignatureBrushCapOpacity(
  progress: number,
  capProgress: number,
  glyphStartProgress = 0,
) {
  const value = clamp01(progress);
  const target = clamp01(capProgress);
  if (target === 0) return value > 0 ? 1 : 0;
  const lead = 0.004;
  const start = Math.max(clamp01(glyphStartProgress), target);
  const end = Math.min(1, start + lead);
  if (value < start) return 0;
  if (value >= end) return 1;
  const local = clamp01((value - start) / Math.max(1e-6, end - start));
  return local * local * (3 - 2 * local);
}

export function getSignatureStrokeProgress(
  progress: number,
  startProgress: number,
  endProgress: number,
) {
  const value = clamp01(progress);
  const start = clamp01(startProgress);
  const end = clamp01(endProgress);
  if (end <= start) return value >= end ? 1 : 0;
  return clamp01((value - start) / (end - start));
}

export function buildSignatureTimeline(config: SignatureConfig = SIGNATURE): SignatureTimelineEntry[] {
  let cursor = 0;
  let previousProgress = 0;

  return config.segments.map((segment, index) => {
    const entry = {
      ...segment,
      index,
      startProgress: previousProgress,
      startMs: cursor,
      endMs: cursor + segment.durationMs,
    };
    cursor = entry.endMs;
    previousProgress = segment.endProgress;
    return entry;
  });
}

export function getSignatureDuration(config: SignatureConfig = SIGNATURE) {
  const timeline = buildSignatureTimeline(config);
  return timeline[timeline.length - 1]?.endMs ?? 0;
}

export function getSignatureProgressFromTimeline(
  elapsedMs: number,
  timeline: SignatureTimelineEntry[],
) {
  if (elapsedMs <= 0) return 0;
  const lastEntry = timeline[timeline.length - 1];
  if (!lastEntry) return 0;
  if (elapsedMs >= lastEntry.endMs) return 1;

  const firstEntry = timeline[0];
  if (timeline.length > 1 && elapsedMs >= firstEntry.endMs) {
    const tailStartMs = timeline[1].startMs;
    const tailDurationMs = Math.max(1, lastEntry.endMs - tailStartMs);
    const tailLocal = clamp01((elapsedMs - tailStartMs) / tailDurationMs);
    const tailEased = easeCursiveTailProgress(tailLocal);
    const tailStartProgress = timeline[1].startProgress;
    return clamp01(tailStartProgress + (lastEntry.endProgress - tailStartProgress) * tailEased);
  }

  const local = clamp01((elapsedMs - firstEntry.startMs) / Math.max(1, firstEntry.durationMs));
  const eased = easeSignatureProgress(local);
  return clamp01(firstEntry.startProgress + (firstEntry.endProgress - firstEntry.startProgress) * eased);
}

export function getSignatureProgress(elapsedMs: number, config: SignatureConfig = SIGNATURE) {
  return getSignatureProgressFromTimeline(elapsedMs, buildSignatureTimeline(config));
}
