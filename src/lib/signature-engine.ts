import signatureConfig from "@/config/hamburg-signature.json";

export type SignatureGlyph = {
  char: string;
  d: string;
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
  glyphs: SignatureGlyph[];
  timing: {
    overlapMs: number;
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

export type SignatureTimelineEntry = SignatureGlyph & {
  index: number;
  startMs: number;
  endMs: number;
};

export const SIGNATURE = signatureConfig as SignatureConfig;

function clamp01(value: number) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

export function easeSignatureProgress(progress: number) {
  const value = clamp01(progress);
  return 0.16 * value + 0.84 * (0.5 - 0.5 * Math.cos(Math.PI * value));
}

export function buildSignatureTimeline(config: SignatureConfig = SIGNATURE): SignatureTimelineEntry[] {
  let cursor = 0;

  return config.glyphs.map((glyph, index) => {
    const entry = {
      ...glyph,
      index,
      startMs: cursor,
      endMs: cursor + glyph.durationMs,
    };
    cursor = entry.endMs - (index === config.glyphs.length - 1 ? 0 : config.timing.overlapMs);
    return entry;
  });
}

export function getSignatureDuration(config: SignatureConfig = SIGNATURE) {
  const timeline = buildSignatureTimeline(config);
  return timeline[timeline.length - 1]?.endMs ?? 0;
}

export function getGlyphProgress(elapsedMs: number, entry: SignatureTimelineEntry) {
  return easeSignatureProgress((elapsedMs - entry.startMs) / Math.max(1, entry.durationMs));
}
