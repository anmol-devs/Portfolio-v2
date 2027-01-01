export const SAKURA_WIDTH = 1600;
export const SAKURA_HEIGHT = 707;

const HORIZON_Y = 512;
const TAU = Math.PI * 2;

type Rgb = readonly [number, number, number];

const BLOSSOM_TONES: readonly Rgb[] = [
  [76, 34, 56],
  [104, 43, 71],
  [134, 55, 87],
  [164, 68, 102],
  [192, 84, 118],
  [216, 103, 136],
  [233, 125, 155],
  [244, 149, 176],
  [251, 178, 200],
  [254, 205, 221],
  [255, 230, 239],
  [255, 246, 249],
];

const PETAL_TONES: readonly Rgb[] = [
  [214, 120, 150],
  [236, 151, 178],
  [248, 184, 204],
  [255, 213, 226],
  [255, 236, 243],
];

function rgba(color: Rgb, alpha: number): string {
  return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${alpha})`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function smoothstep(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Point = { x: number; y: number };
type BranchSample = { x: number; y: number; w: number; t: number };
type Branch = { samples: BranchSample[]; major: boolean; front: boolean };
type Cluster = { x: number; y: number; r: number; seed: number; toneBias: number };
type ForegroundBlossom = { x: number; y: number; r: number; tone: number; seed: number };
type Sprig = {
  x: number;
  y: number;
  scale: number;
  phase: number;
  speed: number;
  sprite: number;
  amplitude: number;
  baseAngle: number;
};
type Petal = {
  x0: number;
  y0: number;
  driftX: number;
  driftY: number;
  swayAmp: number;
  swayCycles: number;
  phase: number;
  duration: number;
  offset: number;
  size: number;
  tone: number;
  alpha: number;
  rot0: number;
  spin: number;
  tiltSpeed: number;
};
type Glint = { x: number; y: number; w: number; h: number; phase: number; speed: number; alpha: number; cool: boolean };
type Mote = { x: number; y: number; size: number; phase: number; speed: number; drift: number; offset: number };
type FloatingPetal = { x: number; y: number; r: number; rot: number; tone: number; alpha: number };

type SakuraLayout = {
  branches: Branch[];
  clusters: Cluster[];
  foregroundBlossoms: ForegroundBlossom[];
  sprigs: Sprig[];
  petals: Petal[];
  glints: Glint[];
  motes: Mote[];
  floatingPetals: FloatingPetal[];
};

type LimbDefinition = { w0: number; w1: number; points: Array<[number, number]> };

const LIMBS: readonly LimbDefinition[] = [
  // Trunk
  {
    w0: 104,
    w1: 48,
    points: [
      [1298, 714],
      [1284, 666],
      [1254, 618],
      [1230, 568],
      [1206, 522],
      [1168, 470],
    ],
  },
  // Long left limb
  {
    w0: 44,
    w1: 6,
    points: [
      [1168, 470],
      [1118, 440],
      [1060, 414],
      [994, 392],
      [930, 372],
      [860, 358],
      [790, 332],
      [720, 312],
      [650, 290],
      [590, 286],
      [530, 292],
      [468, 266],
    ],
  },
  // Central upward limb
  {
    w0: 38,
    w1: 4,
    points: [
      [1188, 452],
      [1156, 402],
      [1128, 345],
      [1100, 288],
      [1090, 225],
      [1062, 165],
      [1040, 105],
      [1018, 56],
    ],
  },
  // Right limb
  {
    w0: 38,
    w1: 4.5,
    points: [
      [1224, 548],
      [1288, 500],
      [1352, 458],
      [1420, 412],
      [1482, 360],
      [1540, 322],
      [1588, 300],
    ],
  },
  // Upper-right limb
  {
    w0: 28,
    w1: 3.5,
    points: [
      [1210, 455],
      [1256, 392],
      [1308, 330],
      [1352, 272],
      [1408, 214],
      [1456, 168],
      [1488, 114],
    ],
  },
  // Low drooping limb
  {
    w0: 22,
    w1: 2.2,
    points: [
      [1218, 556],
      [1158, 536],
      [1092, 520],
      [1022, 516],
      [954, 528],
      [892, 516],
      [826, 524],
    ],
  },
  // Left upper twig
  {
    w0: 17,
    w1: 2.2,
    points: [
      [872, 362],
      [830, 302],
      [788, 246],
      [734, 204],
      [688, 162],
    ],
  },
  // Upper branch fork
  {
    w0: 16,
    w1: 2.2,
    points: [
      [1128, 345],
      [1180, 286],
      [1218, 226],
      [1262, 176],
      [1312, 146],
    ],
  },
  // Lower droop A
  {
    w0: 14,
    w1: 1.8,
    points: [
      [1010, 398],
      [974, 448],
      [934, 484],
      [890, 510],
    ],
  },
  // Left droop
  {
    w0: 12,
    w1: 1.8,
    points: [
      [648, 288],
      [600, 332],
      [560, 372],
      [518, 396],
    ],
  },
  // Right droop
  {
    w0: 12,
    w1: 1.8,
    points: [
      [1440, 394],
      [1488, 432],
      [1526, 472],
    ],
  },
  // Mid-right droop
  {
    w0: 11,
    w1: 1.6,
    points: [
      [1330, 272],
      [1372, 368],
      [1412, 440],
    ],
  },
];

const MANUAL_CLUSTERS: ReadonlyArray<readonly [number, number, number, number]> = [
  // Upper crown
  [1008, 86, 54, 0.08],
  [1092, 122, 68, 0.1],
  [1192, 132, 74, 0.08],
  [1300, 166, 72, 0.04],
  [1400, 182, 62, 0.02],
  [1462, 222, 56, 0],
  [1252, 204, 80, 0.04],
  [1122, 192, 68, 0.08],
  [982, 162, 58, 0.1],
  [902, 206, 54, 0.08],
  // Middle canopy
  [786, 246, 60, 0.08],
  [704, 240, 54, 0.1],
  [622, 265, 56, 0.08],
  [542, 286, 44, 0.06],
  [842, 282, 66, 0.06],
  [962, 272, 76, 0.06],
  [1080, 286, 86, 0.04],
  [1220, 280, 90, 0.02],
  [1350, 280, 80, 0],
  [1470, 314, 60, 0],
  [1558, 330, 40, 0],
  // Lower canopy
  [652, 316, 36, 0.04],
  [762, 326, 42, 0.04],
  [900, 352, 54, 0.02],
  [1016, 370, 58, 0.02],
  [1130, 390, 62, 0],
  [1250, 380, 58, 0],
  [1380, 372, 56, 0],
  [1510, 402, 46, 0],
  // Sparse droops
  [1002, 430, 36, 0],
  [882, 450, 32, 0.02],
  [822, 480, 24, 0],
];

const FOREGROUND_BLOSSOMS: readonly ForegroundBlossom[] = [
  { x: 1508, y: 142, r: 15, tone: 9, seed: 11 },
  { x: 1572, y: 198, r: 12, tone: 8, seed: 12 },
  { x: 1432, y: 108, r: 11, tone: 8, seed: 13 },
  { x: 600, y: 300, r: 13, tone: 8, seed: 14 },
  { x: 520, y: 252, r: 11, tone: 9, seed: 15 },
  { x: 676, y: 338, r: 10, tone: 7, seed: 16 },
  { x: 1560, y: 430, r: 14, tone: 7, seed: 17 },
  { x: 1470, y: 468, r: 10, tone: 6, seed: 18 },
  { x: 846, y: 492, r: 12, tone: 6, seed: 19 },
  { x: 948, y: 436, r: 11, tone: 7, seed: 20 },
  { x: 1180, y: 104, r: 12, tone: 9, seed: 21 },
  { x: 1070, y: 74, r: 10, tone: 9, seed: 22 },
  { x: 1298, y: 208, r: 10, tone: 8, seed: 23 },
  { x: 812, y: 214, r: 11, tone: 8, seed: 24 },
  { x: 748, y: 300, r: 10, tone: 7, seed: 25 },
  { x: 1588, y: 302, r: 12, tone: 8, seed: 26 },
];

function catmullRom(points: Point[], samplesPerSegment: number): Point[] {
  if (points.length < 2) return points;
  const result: Point[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let step = 0; step < samplesPerSegment; step += 1) {
      const t = step / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      result.push({ x, y });
    }
  }
  result.push(points[points.length - 1]);
  return result;
}

function sampleAt(samples: BranchSample[], t: number): BranchSample {
  const position = clamp01(t) * (samples.length - 1);
  const index = Math.floor(position);
  const next = Math.min(samples.length - 1, index + 1);
  const local = position - index;
  const a = samples[index];
  const b = samples[next];
  return {
    x: a.x + (b.x - a.x) * local,
    y: a.y + (b.y - a.y) * local,
    w: a.w + (b.w - a.w) * local,
    t: t,
  };
}

const twigClusters: Cluster[] = [];

function buildBranches(): Branch[] {
  const rng = createRng(9173);
  const branches: Branch[] = [];
  const tips: Array<{ x: number; y: number }> = [];

  const buildTwig = (
    start: Point,
    angle: number,
    length: number,
    width: number,
    depth: number,
  ) => {
    const control: Point[] = [start];
    let x = start.x;
    let y = start.y;
    let currentAngle = angle;
    const segments = 3 + depth;
    for (let index = 0; index < segments; index += 1) {
      currentAngle += (rng() - 0.5) * 0.62;
      const step = length / segments;
      x += Math.cos(currentAngle) * step;
      y += Math.sin(currentAngle) * step;
      control.push({ x, y });
    }
    const curve = catmullRom(control, 4);
    const samples: BranchSample[] = curve.map((point, index) => {
      const t = index / (curve.length - 1);
      const w = Math.max(0.55, width * (1 - t) + 0.55 * t);
      return { x: point.x, y: point.y, w, t };
    });
    branches.push({ samples, major: false, front: depth > 0 && rng() < 0.45 });
    tips.push({ x, y });

    if (depth < 1) {
      const fork = sampleAt(samples, 0.42 + rng() * 0.22);
      buildTwig(
        { x: fork.x, y: fork.y },
        currentAngle + (rng() < 0.5 ? -1 : 1) * (0.45 + rng() * 0.5),
        length * (0.48 + rng() * 0.18),
        width * 0.5,
        depth + 1,
      );
    }
  };

  LIMBS.forEach((limb, limbIndex) => {
    const control = limb.points.map(([x, y]) => ({ x, y }));
    const curve = catmullRom(control, 12);
    const samples: BranchSample[] = curve.map((point, index) => {
      const t = index / (curve.length - 1);
      const w = limb.w1 + (limb.w0 - limb.w1) * Math.pow(1 - t, 1.35);
      return { x: point.x, y: point.y, w, t };
    });
    branches.push({ samples, major: limbIndex < 6, front: false });

    if (limbIndex === 0) return;
    let t = 0.28 + rng() * 0.08;
    let side = rng() < 0.5 ? -1 : 1;
    while (t < 0.95) {
      const point = sampleAt(samples, t);
      if (point.w > 2.2) {
        const before = sampleAt(samples, Math.max(0, t - 0.02));
        const after = sampleAt(samples, Math.min(1, t + 0.02));
        const tangent = Math.atan2(after.y - before.y, after.x - before.x);
        const spread = 0.5 + rng() * 0.62;
        let angle = tangent + side * spread;
        // Bias twigs gently upward so the canopy reads full rather than weeping.
        const upward = -Math.PI / 2;
        const upDelta = Math.atan2(Math.sin(upward - angle), Math.cos(upward - angle));
        angle += upDelta * (limbIndex === 5 ? 0.05 : 0.28);
        const length = 34 + rng() * 62 + (limbIndex <= 4 ? 14 : 0);
        buildTwig(point, angle, length, Math.max(1.2, point.w * 0.46), 0);
        side *= -1;
      }
      t += 0.05 + rng() * 0.065;
    }
  });

  // Small clusters at a portion of twig tips keep the canopy outline lacy and irregular.
  tips.forEach((tip, index) => {
    if (rng() < 0.58) {
      twigClusters.push({
        x: tip.x + (rng() - 0.5) * 16,
        y: tip.y + (rng() - 0.5) * 16,
        r: 13 + rng() * 19,
        seed: 6000 + index * 37,
        toneBias: (rng() - 0.5) * 0.12,
      });
    }
  });

  return branches;
}

function buildLayout(): SakuraLayout {
  twigClusters.length = 0;
  const branches = buildBranches();
  const rng = createRng(4471);

  const clusters: Cluster[] = [
    ...MANUAL_CLUSTERS.map(([x, y, r, toneBias], index) => ({
      x,
      y,
      r,
      seed: 1000 + index * 101,
      toneBias,
    })),
    ...twigClusters,
  ];

  const sprigs: Sprig[] = [
    { x: 1178, y: 500, scale: 0.72, phase: 0.4, speed: 0.46, sprite: 0, amplitude: 0.05, baseAngle: -0.16 },
    { x: 1110, y: 496, scale: 0.6, phase: 1.7, speed: 0.4, sprite: 1, amplitude: 0.055, baseAngle: -0.06 },
    { x: 1044, y: 486, scale: 0.68, phase: 2.9, speed: 0.5, sprite: 2, amplitude: 0.048, baseAngle: 0.1 },
    { x: 972, y: 500, scale: 0.55, phase: 0.9, speed: 0.42, sprite: 3, amplitude: 0.058, baseAngle: -0.12 },
    { x: 908, y: 492, scale: 0.62, phase: 3.6, speed: 0.48, sprite: 1, amplitude: 0.05, baseAngle: 0.14 },
    { x: 842, y: 500, scale: 0.5, phase: 4.8, speed: 0.44, sprite: 0, amplitude: 0.06, baseAngle: -0.2 },
    { x: 562, y: 352, scale: 0.58, phase: 1.2, speed: 0.45, sprite: 2, amplitude: 0.055, baseAngle: -0.26 },
    { x: 526, y: 382, scale: 0.48, phase: 3.1, speed: 0.52, sprite: 3, amplitude: 0.06, baseAngle: -0.34 },
    { x: 1488, y: 414, scale: 0.6, phase: 2.2, speed: 0.47, sprite: 1, amplitude: 0.05, baseAngle: 0.24 },
    { x: 1522, y: 452, scale: 0.48, phase: 4.1, speed: 0.41, sprite: 0, amplitude: 0.058, baseAngle: 0.34 },
    { x: 944, y: 464, scale: 0.54, phase: 0.2, speed: 0.5, sprite: 3, amplitude: 0.062, baseAngle: 0.16 },
    { x: 1416, y: 420, scale: 0.5, phase: 5.4, speed: 0.43, sprite: 2, amplitude: 0.05, baseAngle: 0.3 },
    { x: 1564, y: 340, scale: 0.46, phase: 2.6, speed: 0.4, sprite: 1, amplitude: 0.052, baseAngle: 0.3 },
    { x: 716, y: 296, scale: 0.44, phase: 4.4, speed: 0.46, sprite: 0, amplitude: 0.056, baseAngle: -0.22 },
  ];

  const petals: Petal[] = [];
  for (let index = 0; index < 82; index += 1) {
    const depthRoll = rng();
    let size: number;
    let alpha: number;
    let y0: number;
    let driftY: number;
    let driftX: number;
    let duration: number;
    if (depthRoll < 0.2) {
      // Large foreground petals drifting slowly close to the viewer.
      size = 9 + rng() * 6.5;
      alpha = 0.42 + rng() * 0.28;
      y0 = 40 + rng() * 560;
      driftY = 70 + rng() * 170;
      driftX = -(70 + rng() * 220);
      duration = 12 + rng() * 9;
    } else if (depthRoll < 0.34) {
      // Tiny distant flecks.
      size = 2 + rng() * 1.5;
      alpha = 0.55 + rng() * 0.32;
      y0 = -60 + rng() * 430;
      driftY = 250 + rng() * 280;
      driftX = -(90 + rng() * 240);
      duration = 10 + rng() * 8;
    } else {
      // Mid-distance petals falling from the canopy.
      size = 3.4 + rng() * 4.8;
      alpha = 0.68 + rng() * 0.28;
      y0 = -80 + rng() * 470;
      driftY = 260 + rng() * 300;
      driftX = -(120 + rng() * 330);
      duration = 11 + rng() * 12;
    }
    petals.push({
      x0: 220 + rng() * 1480,
      y0,
      driftX,
      driftY,
      swayAmp: 10 + rng() * 36,
      swayCycles: 1.2 + rng() * 2.4,
      phase: rng() * TAU,
      duration,
      offset: rng(),
      size,
      tone: 1 + Math.floor(rng() * 4),
      alpha,
      rot0: rng() * TAU,
      spin: (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 1.8),
      tiltSpeed: 0.7 + rng() * 1.6,
    });
  }

  const glints: Glint[] = [];
  for (let index = 0; index < 54; index += 1) {
    const moonColumn = index < 26;
    const y = 522 + rng() * 172;
    let x: number;
    let alpha: number;
    if (moonColumn) {
      x = 110 + rng() * 520;
      alpha = 0.08 + rng() * 0.24;
    } else if (y < 632) {
      x = 720 + rng() * 840;
      alpha = 0.05 + rng() * 0.13;
    } else {
      x = 60 + rng() * 930;
      alpha = 0.04 + rng() * 0.1;
    }
    glints.push({
      x,
      y,
      w: 12 + rng() * (y > 600 ? 96 : 64),
      h: 0.9 + rng() * 1.5,
      phase: rng() * TAU,
      speed: 0.5 + rng() * 1.4,
      alpha,
      cool: rng() < 0.35,
    });
  }

  const motes: Mote[] = Array.from({ length: 26 }, () => ({
    x: 120 + rng() * 1380,
    y: 70 + rng() * 470,
    size: 0.8 + rng() * 1.7,
    phase: rng() * TAU,
    speed: 0.35 + rng() * 0.55,
    drift: 8 + rng() * 20,
    offset: rng(),
  }));

  const floatingPetals: FloatingPetal[] = Array.from({ length: 18 }, () => ({
    x: 60 + rng() * 980,
    y: 542 + rng() * 148,
    r: 3 + rng() * 4.4,
    rot: rng() * TAU,
    tone: Math.floor(rng() * PETAL_TONES.length),
    alpha: 0.35 + rng() * 0.4,
  }));

  return {
    branches,
    clusters,
    foregroundBlossoms: [...FOREGROUND_BLOSSOMS],
    sprigs,
    petals,
    glints,
    motes,
    floatingPetals,
  };
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  toneIndex: number,
  alpha: number,
  rotation: number,
): void {
  const tone = BLOSSOM_TONES[clamp(toneIndex, 0, BLOSSOM_TONES.length - 1)];
  const light = BLOSSOM_TONES[clamp(toneIndex + 2, 0, BLOSSOM_TONES.length - 1)];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = rgba(tone, 1);
  for (let petal = 0; petal < 5; petal += 1) {
    ctx.rotate(TAU / 5);
    ctx.beginPath();
    ctx.moveTo(r * 0.08, 0);
    ctx.bezierCurveTo(r * 0.28, -r * 0.58, r * 0.82, -r * 0.72, r * 0.98, -r * 0.28);
    ctx.quadraticCurveTo(r * 1.06, -r * 0.09, r * 0.84, 0);
    ctx.quadraticCurveTo(r * 1.06, r * 0.09, r * 0.98, r * 0.28);
    ctx.bezierCurveTo(r * 0.82, r * 0.72, r * 0.28, r * 0.58, r * 0.08, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = rgba(light, 0.4);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.46, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(126, 44, 76, 0.82)";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.17, 0, TAU);
  ctx.fill();
  if (r > 5.2) {
    ctx.fillStyle = "rgba(255, 238, 244, 0.85)";
    for (let stamen = 0; stamen < 5; stamen += 1) {
      const angle = (stamen / 5) * TAU + 0.4;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * r * 0.3, Math.sin(angle) * r * 0.3, Math.max(0.5, r * 0.06), 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSoftBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  toneIndex: number,
  alpha: number,
  rotation: number,
): void {
  const tone = BLOSSOM_TONES[clamp(toneIndex, 0, BLOSSOM_TONES.length - 1)];
  if (r < 3.3) {
    ctx.fillStyle = rgba(tone, alpha);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    const highlight = BLOSSOM_TONES[clamp(toneIndex + 2, 0, BLOSSOM_TONES.length - 1)];
    ctx.fillStyle = rgba(highlight, alpha * 0.45);
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.3, r * 0.45, 0, TAU);
    ctx.fill();
    return;
  }
  const petalRadius = r * 0.5;
  const orbit = r * 0.48;
  ctx.fillStyle = rgba(tone, alpha);
  ctx.beginPath();
  for (let petal = 0; petal < 5; petal += 1) {
    const angle = rotation + (petal / 5) * TAU;
    const px = x + Math.cos(angle) * orbit;
    const py = y + Math.sin(angle) * orbit;
    ctx.moveTo(px + petalRadius, py);
    ctx.arc(px, py, petalRadius, 0, TAU);
  }
  ctx.fill();
  ctx.fillStyle = rgba(BLOSSOM_TONES[clamp(toneIndex + 2, 0, BLOSSOM_TONES.length - 1)], alpha * 0.55);
  ctx.beginPath();
  ctx.arc(x - r * 0.16, y - r * 0.18, r * 0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = "rgba(112, 40, 69, 0.6)";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.14, 0, TAU);
  ctx.fill();
}

function paintCluster(ctx: CanvasRenderingContext2D, cluster: Cluster): void {
  const rng = createRng(cluster.seed);
  const { x, y, r } = cluster;
  const baseLight = clamp01(
    0.55 + ((HORIZON_Y * 0.63 - y) / 540) * 0.55 - ((x - 520) / 2800) * 0.35 + cluster.toneBias,
  );
  const total = Math.max(10, Math.round(r * 0.56 * (0.9 + rng() * 0.2)));

  // Split each cloud into a handful of irregular bunches so blossoms gather
  // naturally instead of covering the whole cluster evenly.
  const clumpCount = 3 + Math.floor(rng() * 3);
  const clumps = Array.from({ length: clumpCount }, () => {
    const angle = rng() * TAU;
    const distance = Math.sqrt(rng()) * r * 0.58;
    return {
      x: x + Math.cos(angle) * distance,
      y: y + Math.sin(angle) * distance * 0.8,
      r: r * (0.34 + rng() * 0.24),
      toneBias: (rng() - 0.42) * 0.5,
    };
  });

  const samplePoint = (biasX: number, biasY: number) => {
    if (rng() < 0.84) {
      const clump = clumps[Math.floor(rng() * clumps.length)];
      const angle = rng() * TAU;
      const distance = Math.pow(rng(), 0.68) * clump.r;
      return {
        x: clump.x + Math.cos(angle) * distance + biasX,
        y: clump.y + Math.sin(angle) * distance * 0.82 + biasY,
        toneBias: clump.toneBias,
      };
    }
    const angle = rng() * TAU;
    const distance = Math.sqrt(rng()) * r;
    return {
      x: x + Math.cos(angle) * distance * 0.96 + biasX,
      y: y + Math.sin(angle) * distance * 0.78 + biasY,
      toneBias: 0,
    };
  };

  // Deep understory blobs ground the blossom cloud.
  const shadowCount = Math.round(total * 0.48);
  for (let index = 0; index < shadowCount; index += 1) {
    const point = samplePoint(r * 0.1, r * 0.16);
    const radius = 2 + rng() * 3;
    const tone = clamp(Math.round(baseLight * 10 + point.toneBias - 4.9 + rng() * 2.1), 0, 10);
    drawSoftBlossom(ctx, point.x, point.y, radius, tone, 0.48 + rng() * 0.3, rng() * TAU);
  }

  // Mid-tone blossoms.
  const midCount = Math.round(total * 0.86);
  for (let index = 0; index < midCount; index += 1) {
    const point = samplePoint(0, 0);
    const radius = 2.2 + Math.pow(rng(), 2.3) * 6.2;
    const tone = clamp(
      Math.round(
        baseLight * 10 +
          point.toneBias -
          1.95 +
          (rng() - 0.34) * 2.8 +
          ((y - point.y) / Math.max(r, 1)) * 1.3 +
          ((x - point.x) / Math.max(r, 1)) * 0.6,
      ),
      1,
      9,
    );
    const alpha = 0.68 + rng() * 0.3;
    if (radius > 5 && rng() < 0.58) {
      drawFlower(ctx, point.x, point.y, radius, tone, alpha, rng() * TAU);
    } else {
      drawSoftBlossom(ctx, point.x, point.y, radius, tone, alpha, rng() * TAU);
    }
  }

  // Moonlit blossoms, biased toward the upper-left of each cluster.
  const litCount = Math.round(total * 0.56);
  for (let index = 0; index < litCount; index += 1) {
    const point = samplePoint(-r * 0.14, -r * 0.13);
    const radius = 2.4 + Math.pow(rng(), 2.2) * 6.6;
    const tone = clamp(Math.round(baseLight * 10 + point.toneBias + 1.65 + rng() * 1.55), 2, 10);
    const alpha = 0.76 + rng() * 0.22;
    if (radius > 5.2 && rng() < 0.5) {
      drawFlower(ctx, point.x, point.y, radius, tone, alpha, rng() * TAU);
    } else {
      drawSoftBlossom(ctx, point.x, point.y, radius, tone, alpha, rng() * TAU);
    }
  }

  // Bright specks catch the moonlight.
  const accentCount = Math.round(total * 0.11);
  for (let index = 0; index < accentCount; index += 1) {
    const point = samplePoint(-r * 0.16, -r * 0.15);
    const radius = 0.7 + rng() * 1.3;
    ctx.fillStyle = rgba(BLOSSOM_TONES[10], 0.32 + rng() * 0.3);
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, TAU);
    ctx.fill();
  }
}

function paintBranches(ctx: CanvasRenderingContext2D, branches: Branch[], frontOnly: boolean): void {
  ctx.lineCap = "round";
  for (const branch of branches) {
    if (branch.major) continue;
    if (frontOnly && !branch.front) continue;
    const samples = branch.samples;
    for (let index = 1; index < samples.length; index += 1) {
      const a = samples[index - 1];
      const b = samples[index];
      const width = (a.w + b.w) / 2;
      ctx.strokeStyle = frontOnly ? "rgba(11, 7, 16, 0.88)" : "#0c0812";
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function paintMajorLimbs(ctx: CanvasRenderingContext2D, branches: Branch[]): void {
  ctx.lineCap = "round";
  for (const branch of branches) {
    if (!branch.major) continue;
    const samples = branch.samples;
    for (let index = 1; index < samples.length; index += 1) {
      const a = samples[index - 1];
      const b = samples[index];
      const width = (a.w + b.w) / 2;
      ctx.strokeStyle = "#0c0812";
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
}

function paintTreeLayer(ctx: CanvasRenderingContext2D, layout: SakuraLayout): void {
  const rng = createRng(8803);

  // Soft dark masses behind the canopy give the blossoms depth.
  for (const cluster of layout.clusters) {
    const gradient = ctx.createRadialGradient(
      cluster.x + cluster.r * 0.08,
      cluster.y + cluster.r * 0.2,
      0,
      cluster.x,
      cluster.y,
      cluster.r * 1.16,
    );
    gradient.addColorStop(0, "rgba(34, 16, 39, 0.42)");
    gradient.addColorStop(0.65, "rgba(28, 14, 36, 0.18)");
    gradient.addColorStop(1, "rgba(24, 12, 32, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cluster.x, cluster.y, cluster.r * 1.16, 0, TAU);
    ctx.fill();
  }

  // Main limbs and trunk.
  paintMajorLimbs(ctx, layout.branches);

  // Rim light from the moon, clipped to the branches themselves.
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  for (const branch of layout.branches) {
    if (!branch.major) continue;
    for (let index = 1; index < branch.samples.length; index += 1) {
      const a = branch.samples[index - 1];
      const b = branch.samples[index];
      const width = (a.w + b.w) / 2;
      if (width < 5) continue;
      const offset = width * 0.18;
      ctx.strokeStyle = `rgba(228, 168, 190, ${Math.min(0.14, 0.025 + width * 0.0012).toFixed(3)})`;
      ctx.lineWidth = Math.min(4, Math.max(0.7, width * 0.08));
      ctx.beginPath();
      ctx.moveTo(a.x - offset * 0.9, a.y - offset * 0.65);
      ctx.lineTo(b.x - offset * 0.9, b.y - offset * 0.65);
      ctx.stroke();
    }
  }
  // Faint bark grain on the trunk.
  const trunk = layout.branches[0];
  for (let index = 0; index < 5; index += 1) {
    const sample = sampleAt(trunk.samples, 0.12 + index * 0.14);
    ctx.strokeStyle = `rgba(104, 68, 92, ${0.12 + rng() * 0.1})`;
    ctx.lineWidth = 1 + rng() * 1.3;
    ctx.beginPath();
    ctx.moveTo(sample.x - sample.w * 0.22, sample.y);
    ctx.quadraticCurveTo(
      sample.x - sample.w * 0.05,
      sample.y - 22 - rng() * 12,
      sample.x + sample.w * 0.1,
      sample.y - 48 - rng() * 14,
    );
    ctx.stroke();
  }
  ctx.restore();

  // Back branches.
  paintBranches(ctx, layout.branches, false);

  // Blooming haze above the canopy line.
  for (const cluster of layout.clusters) {
    const gradient = ctx.createRadialGradient(
      cluster.x - cluster.r * 0.22,
      cluster.y - cluster.r * 0.3,
      0,
      cluster.x,
      cluster.y,
      cluster.r * 1.5,
    );
    gradient.addColorStop(0, "rgba(228, 132, 166, 0.15)");
    gradient.addColorStop(0.5, "rgba(190, 98, 136, 0.075)");
    gradient.addColorStop(1, "rgba(140, 70, 110, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cluster.x, cluster.y, cluster.r * 1.5, 0, TAU);
    ctx.fill();
  }

  const ordered = [...layout.clusters].sort((a, b) => a.y - b.y);
  for (const cluster of ordered) {
    paintCluster(ctx, cluster);
  }

  // A few twigs read in front of the blooms for depth.
  paintBranches(ctx, layout.branches, true);

  // Crisp foreground flowers.
  for (const blossom of layout.foregroundBlossoms) {
    const blossomRng = createRng(blossom.seed * 131 + 17);
    drawFlower(
      ctx,
      blossom.x,
      blossom.y,
      blossom.r,
      blossom.tone,
      0.97,
      blossomRng() * TAU,
    );
  }
}

function drawWisp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  alpha: number,
  color: Rgb,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.55, rgba(color, alpha * 0.5));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paintSky(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 8);
  sky.addColorStop(0, "#05070f");
  sky.addColorStop(0.3, "#0a1020");
  sky.addColorStop(0.56, "#17142b");
  sky.addColorStop(0.78, "#2c1d35");
  sky.addColorStop(0.93, "#47273f");
  sky.addColorStop(1, "#5c2d47");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SAKURA_WIDTH, HORIZON_Y + 8);

  // Deep atmosphere washes.
  drawWisp(ctx, 1120, 110, 760, 420, 0.12, [92, 74, 140]);
  drawWisp(ctx, 720, 20, 520, 300, 0.1, [44, 66, 128]);
  drawWisp(ctx, 1480, 420, 460, 240, 0.12, [126, 64, 100]);

  const rng = createRng(2201);
  // Milky band, kept very faint so it never reads as a gradient decoration.
  ctx.save();
  ctx.translate(860, 180);
  ctx.rotate(-0.62);
  const band = ctx.createLinearGradient(0, -120, 0, 120);
  band.addColorStop(0, "rgba(150, 140, 200, 0)");
  band.addColorStop(0.5, "rgba(170, 150, 210, 0.075)");
  band.addColorStop(1, "rgba(150, 140, 200, 0)");
  ctx.fillStyle = band;
  ctx.fillRect(-720, -120, 1440, 240);
  ctx.restore();

  for (let index = 0; index < 190; index += 1) {
    const x = rng() * SAKURA_WIDTH;
    const y = Math.pow(rng(), 1.25) * (HORIZON_Y - 30);
    const radius = 0.35 + Math.pow(rng(), 3) * 1.5;
    const alpha = 0.12 + rng() * 0.58 * (1 - y / (HORIZON_Y + 60));
    const warm = rng() < 0.32;
    ctx.fillStyle = warm ? `rgba(255, 228, 222, ${alpha})` : `rgba(206, 220, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
  for (let index = 0; index < 6; index += 1) {
    const x = 80 + rng() * 1300;
    const y = 30 + rng() * 300;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 10);
    glow.addColorStop(0, "rgba(255, 240, 228, 0.42)");
    glow.addColorStop(0.25, "rgba(236, 214, 255, 0.18)");
    glow.addColorStop(1, "rgba(200, 200, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, TAU);
    ctx.fill();
  }
}

function paintMoon(ctx: CanvasRenderingContext2D): void {
  const cx = 302;
  const cy = 170;
  const radius = 55;

  const halo = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, 360);
  halo.addColorStop(0, "rgba(255, 224, 214, 0.34)");
  halo.addColorStop(0.22, "rgba(246, 186, 190, 0.17)");
  halo.addColorStop(0.55, "rgba(190, 120, 160, 0.07)");
  halo.addColorStop(1, "rgba(120, 80, 150, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 360, 0, TAU);
  ctx.fill();

  const disc = ctx.createRadialGradient(cx - 18, cy - 20, radius * 0.08, cx, cy, radius);
  disc.addColorStop(0, "#fffaf2");
  disc.addColorStop(0.58, "#f9e7de");
  disc.addColorStop(1, "#e6c0cb");
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, TAU);
  ctx.clip();
  const maria: ReadonlyArray<readonly [number, number, number, number, number]> = [
    [-18, -12, 18, 11, 0.12],
    [12, -22, 13, 9, 0.1],
    [16, 14, 20, 13, 0.08],
    [-8, 24, 12, 8, 0.09],
    [-30, 8, 9, 6, 0.07],
  ];
  for (const [offsetX, offsetY, rx, ry, alpha] of maria) {
    drawWisp(ctx, cx + offsetX, cy + offsetY, rx, ry, alpha, [176, 132, 152]);
  }
  ctx.restore();

  // Thin veils of cloud across the moon's lower rim.
  drawWisp(ctx, 286, 218, 170, 24, 0.2, [226, 176, 198]);
  drawWisp(ctx, 372, 190, 150, 18, 0.13, [236, 186, 204]);
  drawWisp(ctx, 240, 140, 130, 16, 0.09, [255, 214, 222]);
}

function paintClouds(ctx: CanvasRenderingContext2D): void {
  drawWisp(ctx, 520, 250, 330, 30, 0.08, [220, 164, 196]);
  drawWisp(ctx, 960, 318, 420, 36, 0.06, [204, 146, 186]);
  drawWisp(ctx, 1420, 240, 360, 40, 0.055, [188, 132, 174]);
  drawWisp(ctx, 760, 452, 640, 32, 0.12, [228, 158, 186]);
  drawWisp(ctx, 300, 426, 420, 24, 0.1, [238, 170, 190]);
  drawWisp(ctx, 1260, 440, 420, 26, 0.08, [210, 140, 178]);
}

function paintRidge(
  ctx: CanvasRenderingContext2D,
  baseY: number,
  amplitude: number,
  seed: number,
  topColor: string,
  bottomColor: string,
  rimAlpha: number,
): void {
  const rng = createRng(seed);
  const phaseA = rng() * TAU;
  const phaseB = rng() * TAU;
  const phaseC = rng() * TAU;
  const points: Point[] = [];
  for (let x = -40; x <= SAKURA_WIDTH + 40; x += 26) {
    const y =
      baseY +
      Math.sin(x * 0.0048 + phaseA) * amplitude * 0.55 +
      Math.sin(x * 0.011 + phaseB) * amplitude * 0.3 +
      Math.sin(x * 0.021 + phaseC) * amplitude * 0.15;
    points.push({ x, y });
  }
  ctx.beginPath();
  ctx.moveTo(-40, HORIZON_Y + 4);
  for (const point of points) {
    ctx.lineTo(point.x, point.y);
  }
  ctx.lineTo(SAKURA_WIDTH + 40, HORIZON_Y + 4);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, baseY - amplitude, 0, HORIZON_Y + 4);
  fill.addColorStop(0, topColor);
  fill.addColorStop(1, bottomColor);
  ctx.fillStyle = fill;
  ctx.fill();

  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.strokeStyle = `rgba(255, 194, 202, ${rimAlpha})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function paintDistantLand(ctx: CanvasRenderingContext2D): void {
  paintRidge(ctx, 474, 20, 611, "#241729", "#160f1c", 0.1);
  paintRidge(ctx, 492, 24, 733, "#17101d", "#0f0b15", 0.075);
  const mist = ctx.createLinearGradient(0, HORIZON_Y - 68, 0, HORIZON_Y + 12);
  mist.addColorStop(0, "rgba(240, 176, 192, 0)");
  mist.addColorStop(0.62, "rgba(240, 176, 192, 0.12)");
  mist.addColorStop(1, "rgba(252, 196, 200, 0.06)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, HORIZON_Y - 68, SAKURA_WIDTH, 80);
}

function paintWaterBase(ctx: CanvasRenderingContext2D): void {
  const water = ctx.createLinearGradient(0, HORIZON_Y, 0, SAKURA_HEIGHT);
  water.addColorStop(0, "#341d36");
  water.addColorStop(0.14, "#23162c");
  water.addColorStop(0.52, "#130e1c");
  water.addColorStop(1, "#07060d");
  ctx.fillStyle = water;
  ctx.fillRect(0, HORIZON_Y, SAKURA_WIDTH, SAKURA_HEIGHT - HORIZON_Y);

  // Horizon seam.
  const seam = ctx.createLinearGradient(0, HORIZON_Y - 2, 0, HORIZON_Y + 6);
  seam.addColorStop(0, "rgba(255, 204, 198, 0)");
  seam.addColorStop(0.45, "rgba(255, 204, 198, 0.2)");
  seam.addColorStop(1, "rgba(255, 204, 198, 0)");
  ctx.fillStyle = seam;
  ctx.fillRect(0, HORIZON_Y - 2, SAKURA_WIDTH, 8);

  // Moon reflection: broken soft ripples instead of a hard geometric column.
  for (let index = 0; index < 20; index += 1) {
    const t = index / 19;
    const y = HORIZON_Y + 6 + t * 176;
    const rx = 24 + t * 88 + Math.sin(index * 2.1) * 8;
    const ry = 5 + t * 12;
    const alpha = 0.115 * (1 - t * 0.72);
    drawWisp(ctx, 302 + Math.sin(index * 1.7) * 12 * t, y, rx, ry, alpha, [255, 212, 204]);
  }
}

function paintReflection(ctx: CanvasRenderingContext2D, treeLayer: HTMLCanvasElement): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HORIZON_Y, SAKURA_WIDTH, SAKURA_HEIGHT - HORIZON_Y);
  ctx.clip();
  ctx.translate(0, HORIZON_Y);
  ctx.scale(1, -0.78);
  ctx.translate(0, -HORIZON_Y + 18);
  ctx.globalAlpha = 0.24;
  ctx.filter = "blur(3px)";
  ctx.drawImage(treeLayer, 0, 0);
  ctx.filter = "none";
  ctx.restore();

  const fade = ctx.createLinearGradient(0, HORIZON_Y, 0, SAKURA_HEIGHT);
  fade.addColorStop(0, "rgba(8, 6, 13, 0.05)");
  fade.addColorStop(0.55, "rgba(8, 6, 13, 0.42)");
  fade.addColorStop(1, "rgba(8, 6, 13, 0.82)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, HORIZON_Y, SAKURA_WIDTH, SAKURA_HEIGHT - HORIZON_Y);

  // Soft static ripples break the mirrored silhouette.
  const rng = createRng(5521);
  for (let index = 0; index < 46; index += 1) {
    const y = HORIZON_Y + 8 + rng() * (SAKURA_HEIGHT - HORIZON_Y - 14);
    const width = 20 + rng() * 140;
    const x = 60 + rng() * (SAKURA_WIDTH - 200);
    const pale = rng() < 0.5;
    ctx.fillStyle = pale ? `rgba(238, 178, 198, ${0.025 + rng() * 0.06})` : `rgba(6, 5, 11, ${0.12 + rng() * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(x, y, width, 1 + rng() * 1.4, 0, 0, TAU);
    ctx.fill();
  }
}

function paintBank(ctx: CanvasRenderingContext2D, layout: SakuraLayout): void {
  const bank = ctx.createLinearGradient(0, 640, 0, SAKURA_HEIGHT);
  bank.addColorStop(0, "#0a0710");
  bank.addColorStop(1, "#05040a");

  ctx.beginPath();
  ctx.moveTo(1020, SAKURA_HEIGHT);
  ctx.bezierCurveTo(1090, 692, 1140, 678, 1200, 672);
  ctx.bezierCurveTo(1250, 666, 1296, 672, 1352, 674);
  ctx.bezierCurveTo(1420, 676, 1482, 656, 1540, 650);
  ctx.lineTo(SAKURA_WIDTH, 646);
  ctx.lineTo(SAKURA_WIDTH, SAKURA_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = bank;
  ctx.fill();

  // Roots flare into the bank.
  ctx.fillStyle = "#08060d";
  ctx.beginPath();
  ctx.moveTo(1206, 690);
  ctx.bezierCurveTo(1160, 682, 1116, 692, 1068, 706);
  ctx.lineTo(1178, 707);
  ctx.bezierCurveTo(1210, 700, 1248, 694, 1286, 696);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1326, 686);
  ctx.bezierCurveTo(1394, 678, 1460, 684, 1540, 670);
  ctx.lineTo(1600, 690);
  ctx.lineTo(1380, 707);
  ctx.closePath();
  ctx.fill();

  const rng = createRng(7712);
  for (let index = 0; index < 90; index += 1) {
    const x = 1060 + rng() * 540;
    const baseY = 670 + Math.sin((x - 1060) / 540 * Math.PI) * 8 + rng() * 16;
    const height = 10 + rng() * 26;
    const lean = (rng() - 0.5) * 26;
    ctx.strokeStyle = index % 7 === 0 ? "rgba(196, 124, 150, 0.2)" : "rgba(7, 5, 12, 0.9)";
    ctx.lineWidth = 0.8 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + lean * 0.4, baseY - height * 0.55, x + lean, baseY - height);
    ctx.stroke();
  }

  // Tiny foreground blossoms tucked into the bank.
  const bankBlossoms: ReadonlyArray<readonly [number, number, number, number]> = [
    [1116, 688, 7, 5],
    [1168, 676, 5.5, 6],
    [1428, 676, 6, 5],
    [1522, 656, 5.5, 6],
  ];
  for (const [x, y, r, tone] of bankBlossoms) {
    drawSoftBlossom(ctx, x, y, r, tone, 0.86, rng() * TAU);
  }

  // A few petals resting on the water.
  for (const petal of layout.floatingPetals) {
    ctx.save();
    ctx.translate(petal.x, petal.y);
    ctx.rotate(petal.rot);
    ctx.scale(1, 0.45);
    ctx.fillStyle = rgba(PETAL_TONES[petal.tone], petal.alpha);
    ctx.beginPath();
    ctx.ellipse(0, 0, petal.r, petal.r * 0.6, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

function paintAtmosphere(ctx: CanvasRenderingContext2D): void {
  // Bokeh near the foreground corners.
  drawWisp(ctx, 70, 650, 58, 58, 0.2, [216, 130, 164]);
  drawWisp(ctx, 1540, 660, 46, 46, 0.15, [228, 148, 178]);
  drawWisp(ctx, 1592, 64, 60, 60, 0.14, [242, 170, 196]);
  drawWisp(ctx, 430, 624, 26, 26, 0.12, [246, 184, 204]);

  // Vignette.
  const vignette = ctx.createRadialGradient(
    SAKURA_WIDTH * 0.52,
    SAKURA_HEIGHT * 0.44,
    SAKURA_HEIGHT * 0.32,
    SAKURA_WIDTH * 0.52,
    SAKURA_HEIGHT * 0.44,
    SAKURA_WIDTH * 0.72,
  );
  vignette.addColorStop(0, "rgba(4, 3, 9, 0)");
  vignette.addColorStop(0.72, "rgba(4, 3, 9, 0.22)");
  vignette.addColorStop(1, "rgba(4, 3, 9, 0.66)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, SAKURA_WIDTH, SAKURA_HEIGHT);

  const corners = ctx.createLinearGradient(0, 0, 0, SAKURA_HEIGHT);
  corners.addColorStop(0, "rgba(4, 3, 10, 0.28)");
  corners.addColorStop(0.25, "rgba(4, 3, 10, 0)");
  corners.addColorStop(0.82, "rgba(4, 3, 10, 0)");
  corners.addColorStop(1, "rgba(4, 3, 10, 0.4)");
  ctx.fillStyle = corners;
  ctx.fillRect(0, 0, SAKURA_WIDTH, SAKURA_HEIGHT);

  // Fine grain prevents banding in the dark sky.
  const grain = document.createElement("canvas");
  grain.width = 96;
  grain.height = 96;
  const grainCtx = grain.getContext("2d");
  if (grainCtx) {
    const image = grainCtx.createImageData(96, 96);
    const rng = createRng(9931);
    for (let index = 0; index < image.data.length; index += 4) {
      const value = Math.floor(rng() * 255);
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 18;
    }
    grainCtx.putImageData(image, 0, 0);
    const pattern = ctx.createPattern(grain, "repeat");
    if (pattern) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, SAKURA_WIDTH, SAKURA_HEIGHT);
      ctx.restore();
    }
  }
}

function paintStaticScene(ctx: CanvasRenderingContext2D, treeLayer: HTMLCanvasElement, layout: SakuraLayout): void {
  paintSky(ctx);
  paintMoon(ctx);
  paintClouds(ctx);
  paintDistantLand(ctx);
  paintWaterBase(ctx);
  paintReflection(ctx, treeLayer);
  ctx.drawImage(treeLayer, 0, 0);
  paintBank(ctx, layout);
  paintAtmosphere(ctx);
}

function buildTreeLayer(layout: SakuraLayout): HTMLCanvasElement | null {
  const layer = document.createElement("canvas");
  layer.width = SAKURA_WIDTH;
  layer.height = SAKURA_HEIGHT;
  const ctx = layer.getContext("2d");
  if (!ctx) return null;
  paintTreeLayer(ctx, layout);
  return layer;
}

function buildSprigSprite(seed: number): HTMLCanvasElement | null {
  const width = 210;
  const height = 230;
  const sprite = document.createElement("canvas");
  sprite.width = width;
  sprite.height = height;
  const ctx = sprite.getContext("2d");
  if (!ctx) return null;
  const rng = createRng(seed);
  const anchorX = width / 2;
  const anchorY = 10;
  const length = 138 + rng() * 44;
  const bend = (rng() - 0.5) * 84;

  const curveAt = (t: number): Point => {
    const eased = t * t;
    return {
      x: anchorX + bend * eased + Math.sin(t * 4.2 + seed) * 11,
      y: anchorY + length * t,
    };
  };
  const points: Point[] = [];
  const steps = 10;
  for (let index = 0; index <= steps; index += 1) {
    points.push(curveAt(index / steps));
  }

  const drawTwig = (from: Point, to: Point, width: number) => {
    ctx.strokeStyle = "#0c0812";
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  };

  ctx.lineCap = "round";
  for (let index = 1; index < points.length; index += 1) {
    const t = index / points.length;
    drawTwig(points[index - 1], points[index], Math.max(0.85, 5.2 * (1 - t) + 0.75));
  }

  // A small forked twig adds irregularity to the hanging spray.
  const forkBase = curveAt(0.34 + rng() * 0.2);
  const forkDirection = rng() < 0.5 ? -1 : 1;
  const forkMid: Point = {
    x: forkBase.x + forkDirection * (26 + rng() * 20),
    y: forkBase.y + 34 + rng() * 26,
  };
  const forkTip: Point = {
    x: forkMid.x + forkDirection * (12 + rng() * 20),
    y: forkMid.y + 30 + rng() * 26,
  };
  drawTwig(forkBase, forkMid, 2.1);
  drawTwig(forkMid, forkTip, 1.15);

  const blossomCount = 14 + Math.floor(rng() * 6);
  for (let index = 0; index < blossomCount; index += 1) {
    const t = 0.14 + Math.pow(rng(), 0.72) * 0.86;
    const base = curveAt(t);
    const onFork = rng() < 0.22;
    const forkT = 0.35 + rng() * 0.65;
    const origin = onFork
      ? {
          x: forkBase.x + (forkMid.x - forkBase.x) * Math.min(1, forkT * 1.4) + (forkTip.x - forkMid.x) * Math.max(0, forkT * 1.4 - 1),
          y: forkBase.y + (forkMid.y - forkBase.y) * Math.min(1, forkT * 1.4) + (forkTip.y - forkMid.y) * Math.max(0, forkT * 1.4 - 1),
        }
      : base;
    const side = rng() < 0.5 ? -1 : 1;
    const offsetX = side * (6 + rng() * 30);
    const offsetY = (rng() - 0.55) * 34;
    const x = origin.x + offsetX;
    const y = origin.y + offsetY;
    const radius = 3.8 + rng() * 4.7;
    const tone = clamp(Math.round(6.3 + (1 - t) * 2.5 + (rng() - 0.5) * 1.9), 4, 10);
    if (rng() < 0.42) {
      drawFlower(ctx, x, y, radius, tone, 0.94, rng() * TAU);
    } else {
      drawSoftBlossom(ctx, x, y, radius, tone, 0.92, rng() * TAU);
    }
    if (rng() < 0.55) {
      ctx.strokeStyle = "rgba(12, 8, 18, 0.7)";
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  // A few buds at the tip.
  const tip = points[points.length - 1];
  for (let index = 0; index < 4; index += 1) {
    const x = tip.x + (rng() - 0.5) * 34;
    const y = tip.y + (rng() - 0.5) * 24;
    drawSoftBlossom(ctx, x, y, 2.4 + rng() * 2.6, 7 + Math.floor(rng() * 3), 0.9, rng() * TAU);
  }

  return sprite;
}

function paintSprigs(ctx: CanvasRenderingContext2D, cache: SakuraCache, time: number): void {
  for (const sprig of cache.layout.sprigs) {
    const sprite = cache.sprigSprites[sprig.sprite];
    if (!sprite) continue;
    const sway =
      Math.sin(time * sprig.speed + sprig.phase) * sprig.amplitude +
      Math.sin(time * sprig.speed * 2.1 + sprig.phase * 1.4) * sprig.amplitude * 0.32;
    ctx.save();
    ctx.translate(sprig.x, sprig.y);
    ctx.rotate(sprig.baseAngle + sway);
    // Subtle stretch keeps the drooping sprig from feeling rigid.
    ctx.scale(sprig.scale, sprig.scale * (1 + Math.sin(time * sprig.speed + sprig.phase + 0.8) * 0.012));
    ctx.drawImage(sprite, -sprite.width / 2, -10);
    ctx.restore();
  }
}

function paintWaterGlints(ctx: CanvasRenderingContext2D, glints: Glint[], time: number): void {
  for (const glint of glints) {
    const shimmer = 0.55 + 0.45 * Math.sin(time * glint.speed + glint.phase);
    const alpha = glint.alpha * shimmer;
    if (alpha <= 0.004) continue;
    const offset = Math.sin(time * glint.speed * 0.62 + glint.phase * 1.7) * glint.w * 0.08;
    ctx.fillStyle = glint.cool
      ? `rgba(202, 188, 228, ${alpha.toFixed(3)})`
      : `rgba(248, 204, 214, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.roundRect(glint.x + offset - glint.w / 2, glint.y, glint.w, glint.h, glint.h / 2);
    ctx.fill();
  }
}

function paintMotes(ctx: CanvasRenderingContext2D, motes: Mote[], time: number): void {
  for (const mote of motes) {
    const cycle = ((time * mote.speed) / 14 + mote.offset) % 1;
    const x = mote.x + Math.sin(time * mote.speed * 0.7 + mote.phase) * 14 + cycle * mote.drift;
    const y = mote.y - cycle * 34 + Math.cos(time * mote.speed * 0.5 + mote.phase) * 6;
    const alpha = Math.sin(Math.PI * cycle) * (0.24 + 0.14 * Math.sin(time * mote.speed * 2 + mote.phase));
    if (alpha <= 0.004) continue;
    ctx.fillStyle = `rgba(255, 232, 214, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, mote.size, 0, TAU);
    ctx.fill();
  }
}

function drawPetalShape(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.beginPath();
  ctx.moveTo(-size, 0);
  ctx.bezierCurveTo(-size * 0.35, -size * 0.72, size * 0.42, -size * 0.62, size * 0.95, -size * 0.06);
  ctx.quadraticCurveTo(size * 1.06, 0, size * 0.92, size * 0.12);
  ctx.bezierCurveTo(size * 0.4, size * 0.66, -size * 0.35, size * 0.72, -size, 0);
  ctx.closePath();
}

function paintPetals(ctx: CanvasRenderingContext2D, petals: Petal[], time: number): void {
  for (const petal of petals) {
    const u = ((time / petal.duration + petal.offset) % 1 + 1) % 1;
    const x =
      petal.x0 +
      petal.driftX * u +
      Math.sin(u * petal.swayCycles * TAU + petal.phase) * petal.swayAmp;
    const y =
      petal.y0 +
      petal.driftY * u +
      Math.cos(u * petal.swayCycles * TAU * 0.8 + petal.phase + 0.9) * petal.swayAmp * 0.32;
    if (x < -40 || x > SAKURA_WIDTH + 40 || y < -40 || y > SAKURA_HEIGHT + 40) continue;

    const fade = smoothstep(Math.min(u / 0.1, 1)) * smoothstep(Math.min((1 - u) / 0.12, 1));
    const alpha = petal.alpha * fade;
    if (alpha <= 0.004) continue;

    const tone = PETAL_TONES[clamp(petal.tone, 0, PETAL_TONES.length - 1)];
    const rotation = petal.rot0 + u * petal.spin * TAU;
    const flip = 0.32 + 0.68 * Math.abs(Math.cos(u * petal.tiltSpeed * TAU + petal.phase));

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(flip, 1);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = rgba(tone, 1);
    drawPetalShape(ctx, petal.size);
    ctx.fill();
    if (petal.size > 7.5) {
      ctx.fillStyle = "rgba(255, 246, 249, 0.35)";
      ctx.beginPath();
      ctx.ellipse(petal.size * 0.24, -petal.size * 0.1, petal.size * 0.52, petal.size * 0.22, 0.1, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
}

export type SakuraCache = {
  layout: SakuraLayout;
  staticLayer: HTMLCanvasElement;
  sprigSprites: Array<HTMLCanvasElement | null>;
};

let cachedSakura: SakuraCache | null = null;

export function getSakuraCache(): SakuraCache | null {
  if (typeof document === "undefined") return null;
  if (cachedSakura) return cachedSakura;
  const layout = buildLayout();
  const treeLayer = buildTreeLayer(layout);
  if (!treeLayer) return null;
  const staticLayer = document.createElement("canvas");
  staticLayer.width = SAKURA_WIDTH;
  staticLayer.height = SAKURA_HEIGHT;
  const ctx = staticLayer.getContext("2d");
  if (!ctx) return null;
  paintStaticScene(ctx, treeLayer, layout);
  const sprigSprites = [0, 1, 2, 3].map((index) => buildSprigSprite(4100 + index * 353));
  cachedSakura = { layout, staticLayer, sprigSprites };
  return cachedSakura;
}

export function paintSakuraFrame(ctx: CanvasRenderingContext2D, cache: SakuraCache, time: number): void {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(cache.staticLayer, 0, 0);
  paintWaterGlints(ctx, cache.layout.glints, time);
  paintSprigs(ctx, cache, time);
  paintMotes(ctx, cache.layout.motes, time);
  paintPetals(ctx, cache.layout.petals, time);
}
