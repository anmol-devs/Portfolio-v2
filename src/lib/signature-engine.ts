import signatureStrokes from "@/config/anmol-signature.json";

export type SignatureSourcePoint = {
  x: number;
  y: number;
};

export type SignatureInkPoint = SignatureSourcePoint & {
  width: number;
  time: number;
};

export type PreparedSignatureStroke = {
  points: SignatureInkPoint[];
  startMs: number;
  durationMs: number;
};

export type PreparedSignature = {
  strokes: PreparedSignatureStroke[];
  durationMs: number;
  bounds: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
};

export const SIGNATURE_CONFIG = {
  inkColor: "#E4E8F2",
  surfaceColor: "#141416",
  thickness: 1.05,
  speed: 0.75,
  aspectRatio: 2.35,
  strokeGapMs: 40,
  introDelayMs: 520,
  introFadeMs: 520,
  introTranslateMs: 720,
  loopPauseMs: 2400,
  loopFadeMs: 260,
  maxDevicePixelRatio: 2,
  maxWidthRem: 25,
} as const;

export const SIGNATURE_GLYPH = {
  text: "Anmol",
  viewBox: { width: 946, height: 305 },
  x: 80 / 2.1,
  y: 502 / 2.1,
  fontSize: 700 / 2.1,
} as const;

export const ANMOL_SIGNATURE_STROKES = (signatureStrokes as number[][][])
  .map((stroke) => stroke.map(([x, y]) => ({ x, y })));

const FOUNTAIN_ANGLE_SHIFT = (-38 * Math.PI) / 180;
const SOURCE_SCALE = 0.48;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function finiteOr(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function fountainPenWidth({
  thickness,
  angle,
  curvature,
  pressure,
}: {
  thickness: number;
  angle: number;
  curvature: number;
  pressure: number;
}) {
  return thickness
    * (0.12 + 0.88 * Math.abs(Math.sin(angle - FOUNTAIN_ANGLE_SHIFT)))
    * clamp(1.18 - 0.42 * curvature, 0.6, 1.18)
    * (0.55 + 0.9 * pressure);
}

function smoothStroke(points: readonly SignatureSourcePoint[]) {
  if (points.length < 2) return [...points];

  const padded = [points[0], ...points, points[points.length - 1]];
  const smoothed: SignatureSourcePoint[] = [];

  for (let index = 1; index < padded.length - 2; index += 1) {
    const previous = padded[index - 1];
    const current = padded[index];
    const next = padded[index + 1];
    const following = padded[index + 2];
    const steps = Math.max(2, Math.ceil(Math.hypot(next.x - current.x, next.y - current.y) / 2.2));

    for (let step = 0; step < steps; step += 1) {
      const t = step / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      smoothed.push({
        x: 0.5 * (2 * current.x + (-previous.x + next.x) * t + (2 * previous.x - 5 * current.x + 4 * next.x - following.x) * t2 + (-previous.x + 3 * current.x - 3 * next.x + following.x) * t3),
        y: 0.5 * (2 * current.y + (-previous.y + next.y) * t + (2 * previous.y - 5 * current.y + 4 * next.y - following.y) * t2 + (-previous.y + 3 * current.y - 3 * next.y + following.y) * t3),
      });
    }
  }

  smoothed.push({ ...points[points.length - 1] });
  return smoothed;
}

function formatPathCoordinate(value: number) {
  return value.toFixed(2);
}

export function signaturePathData(points: readonly SignatureSourcePoint[]) {
  if (points.length === 0) return "";

  const commands = [`M ${formatPathCoordinate(points[0].x)} ${formatPathCoordinate(points[0].y)}`];

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)];
    const current = points[index];
    const next = points[index + 1];
    const following = points[Math.min(points.length - 1, index + 2)];
    const controlOneX = current.x + (next.x - previous.x) / 6;
    const controlOneY = current.y + (next.y - previous.y) / 6;
    const controlTwoX = next.x - (following.x - current.x) / 6;
    const controlTwoY = next.y - (following.y - current.y) / 6;

    commands.push(
      `C ${formatPathCoordinate(controlOneX)} ${formatPathCoordinate(controlOneY)} ${formatPathCoordinate(controlTwoX)} ${formatPathCoordinate(controlTwoY)} ${formatPathCoordinate(next.x)} ${formatPathCoordinate(next.y)}`,
    );
  }

  return commands.join(" ");
}

function buildInkStroke(points: readonly SignatureSourcePoint[], thickness: number): SignatureInkPoint[] {
  const smoothed = smoothStroke(points);
  if (smoothed.length < 2) return [];

  const lengths = [0];
  for (let index = 1; index < smoothed.length; index += 1) {
    lengths.push(lengths[index - 1] + Math.hypot(smoothed[index].x - smoothed[index - 1].x, smoothed[index].y - smoothed[index - 1].y));
  }

  const totalLength = lengths[lengths.length - 1];
  let time = 0;
  let width = 0;
  const ink: SignatureInkPoint[] = [];

  for (let index = 0; index < smoothed.length; index += 1) {
    const previous = smoothed[Math.max(0, index - 1)];
    const next = smoothed[Math.min(smoothed.length - 1, index + 1)];
    const direction = Math.atan2(next.y - previous.y, next.x - previous.x);
    const behind = smoothed[Math.max(0, index - 3)];
    const ahead = smoothed[Math.min(smoothed.length - 1, index + 3)];
    let curvature = Math.abs(Math.atan2(ahead.y - smoothed[index].y, ahead.x - smoothed[index].x) - Math.atan2(smoothed[index].y - behind.y, smoothed[index].x - behind.x));
    if (curvature > Math.PI) curvature = 2 * Math.PI - curvature;

    const distance = lengths[index];
    const progress = Math.min(1, distance / 40, (totalLength - distance) / 60 + 0.25);
    const speedFactor = (0.35 + 0.75 * (1 - clamp(curvature / 1.2, 0, 1))) * (0.45 + 0.55 * progress);
    if (index > 0) time += (lengths[index] - lengths[index - 1]) / Math.max(0.12, speedFactor);

    const taper = Math.min(1, 0.3 + (distance / 16) * 0.7, 0.18 + ((totalLength - distance) / 26) * 0.82);
    const nextWidth = fountainPenWidth({ thickness, angle: direction, curvature: speedFactor, pressure: 0.55 }) * taper;
    width = index === 0 ? nextWidth : width + (nextWidth - width) * 0.45;
    ink.push({ x: smoothed[index].x, y: smoothed[index].y, width, time });
  }

  return ink;
}

export function prepareSignature(
  strokes: readonly (readonly SignatureSourcePoint[])[] = ANMOL_SIGNATURE_STROKES,
  options: { thickness?: number; speed?: number; gapMs?: number } = {},
): PreparedSignature {
  const thickness = Math.max(0.2, finiteOr(options.thickness, SIGNATURE_CONFIG.thickness)) * 9.6;
  const speed = clamp(finiteOr(options.speed, SIGNATURE_CONFIG.speed), 0.2, 5);
  const gapMs = Math.max(0, finiteOr(options.gapMs, SIGNATURE_CONFIG.strokeGapMs));
  let cursor = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const prepared = strokes.flatMap((stroke) => {
    const points = buildInkStroke(
      stroke.map((point) => ({ x: point.x * SOURCE_SCALE, y: point.y * SOURCE_SCALE })),
      thickness * SOURCE_SCALE,
    );
    if (points.length === 0) return [];
    const lastTime = points[points.length - 1].time;
    const durationMs = lastTime / speed;
    const preparedStroke = { points, startMs: cursor, durationMs };
    cursor += durationMs + gapMs;

    for (const point of points) {
      minX = Math.min(minX, point.x);
      minY = Math.min(minY, point.y);
      maxX = Math.max(maxX, point.x);
      maxY = Math.max(maxY, point.y);
    }

    return [preparedStroke];
  });

  return {
    strokes: prepared,
    durationMs: Math.max(0, cursor - gapMs),
    bounds: { minX, minY, maxX, maxY },
  };
}


