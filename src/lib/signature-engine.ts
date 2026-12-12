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
  progress: number;
};

export type SignatureInkPaths = {
  prefix: string;
  l: string;
  lStartProgress: number;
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
  inkPaths: SignatureInkPaths;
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
  inkPaths: signatureInkPaths,
};

function clamp01(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function easeSignatureProgress(progress: number) {
  const value = clamp01(progress);
  return 0.16 * value + 0.84 * (0.5 - 0.5 * Math.cos(Math.PI * value));
}

export function getSignatureBrushCapOpacity(
  progress: number,
  capProgress: number,
  glyphStartProgress = 0,
) {
  const value = clamp01(progress);
  const target = clamp01(capProgress);
  if (target === 0) return value > 0 ? 1 : 0;
  const lead = 0.012;
  const start = Math.max(clamp01(glyphStartProgress), target);
  const end = Math.min(1, start + lead);
  if (value < start) return 0;
  if (value >= end) return 1;
  const local = clamp01((value - start) / Math.max(1e-6, end - start));
  return local * local * (3 - 2 * local);
}

export function getSignaturePenProgress(progress: number, lStartProgress: number) {
  const value = clamp01(progress);
  const lStart = clamp01(lStartProgress);
  const prefix = lStart > 0 ? Math.min(1, value / lStart) : 1;
  const l = lStart < 1 ? clamp01((value - lStart) / (1 - lStart)) : 0;
  return { prefix, l };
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
  if (elapsedMs >= (timeline[timeline.length - 1]?.endMs ?? 0)) return 1;

  const entry = timeline.find((segment) => elapsedMs < segment.endMs) ?? timeline[timeline.length - 1];
  if (!entry) return 0;
  const local = clamp01((elapsedMs - entry.startMs) / Math.max(1, entry.durationMs));
  const eased = easeSignatureProgress(local);
  return clamp01(entry.startProgress + (entry.endProgress - entry.startProgress) * eased);
}

export function getSignatureProgress(elapsedMs: number, config: SignatureConfig = SIGNATURE) {
  return getSignatureProgressFromTimeline(elapsedMs, buildSignatureTimeline(config));
}
