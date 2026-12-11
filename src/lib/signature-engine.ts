import signatureConfig from "@/config/hamburg-signature.json";
import signatureGlyphOutlines from "@/config/hamburg-outline-glyphs.json";

export type SignatureSegment = {
  char: string;
  endProgress: number;
  durationMs: number;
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
};

function clamp01(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function easeSignatureProgress(progress: number) {
  const value = clamp01(progress);
  return 0.16 * value + 0.84 * (0.5 - 0.5 * Math.cos(Math.PI * value));
}

export function getSignatureGlyphCoverageOpacity(
  elapsedMs: number,
  startMs: number,
  endMs: number,
  settleMs = 90,
) {
  const settleStart = Math.max(startMs, endMs - settleMs);
  if (elapsedMs <= settleStart) return 0;
  if (elapsedMs >= endMs) return 1;
  const local = clamp01((elapsedMs - settleStart) / Math.max(1, endMs - settleStart));
  return local * local * (3 - 2 * local);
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
  return entry.startProgress + (entry.endProgress - entry.startProgress) * eased;
}

export function getSignatureProgress(elapsedMs: number, config: SignatureConfig = SIGNATURE) {
  return getSignatureProgressFromTimeline(elapsedMs, buildSignatureTimeline(config));
}
