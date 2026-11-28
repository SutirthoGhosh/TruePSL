/**
 * pslMath.ts — the deterministic facial geometry engine.
 *
 * Input: the 478 normalized 3D landmarks produced by MediaPipe Face Landmarker.
 * Output: five measured ratios, their Gaussian sub-scores, and a weighted PSL value
 * combined as a geometric mean, so every ratio has to hold at once.
 *
 * Every distance is expressed in pixels and normalized by interpupillary distance
 * (IPD), so the same face photographed from 40 cm or 2 m produces the same ratios.
 * There is no randomness, no model guesswork and no server call in this file.
 */

import type { HeadPose, Landmark3, MetricId, Vec3 } from '../types';
import { LM, MIDLINE_POINTS, SYMMETRY_PAIRS } from './landmarks';

const RAD2DEG = 180 / Math.PI;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export const POSE_LIMIT_DEG = 15;

// ---------------------------------------------------------------------------
// geometry primitives
// ---------------------------------------------------------------------------

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

export function dist2(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function dist3(a: Vec3, b: Vec3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/**
 * Projects normalized landmarks into pixel space. MediaPipe reports x and y as
 * fractions of image width/height, and z at roughly the same scale as x, so both
 * are scaled by the image width for a metrically consistent cloud. y is flipped
 * so that +y points up, which makes every angle below read like anatomy.
 */
export function toPixelSpace(landmarks: Landmark3[], width: number, height: number): Vec3[] {
  return landmarks.map((p) => ({ x: p.x * width, y: -p.y * height, z: p.z * width }));
}

function midpoint(a: Vec3, b: Vec3): Vec3 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}

/** Iris centres, falling back to the eyelid corners if the refined points are missing. */
export function irisCenters(px: Vec3[]): { r: Vec3; l: Vec3 } {
  if (px.length > LM.irisL) {
    return { r: px[LM.irisR], l: px[LM.irisL] };
  }
  return {
    r: midpoint(px[LM.medialCanthusR], px[LM.lateralCanthusR]),
    l: midpoint(px[LM.medialCanthusL], px[LM.lateralCanthusL]),
  };
}

/** Principal-axis line fit through the midline points (y-up pixel space). */
export function fitMidline(px: Vec3[]): { x: number; y: number; dx: number; dy: number } {
  const points = MIDLINE_POINTS.map((i) => px[i]).filter(Boolean);
  const cx = mean(points.map((p) => p.x));
  const cy = mean(points.map((p) => p.y));
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    const dx = p.x - cx;
    const dy = p.y - cy;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  let dx = Math.cos(angle);
  let dy = Math.sin(angle);
  // force the direction to point up the face
  if (dy < 0) {
    dx = -dx;
    dy = -dy;
  }
  return { x: cx, y: cy, dx, dy };
}

/** Midline in image space (y down) for drawing. */
export function fitMidlineImageSpace(
  landmarks: Landmark3[],
  width: number,
  height: number,
): { x: number; y: number; dx: number; dy: number } {
  const points = MIDLINE_POINTS.map((i) => landmarks[i]).filter(Boolean);
  const cx = mean(points.map((p) => p.x * width));
  const cy = mean(points.map((p) => p.y * height));
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    const dx = p.x * width - cx;
    const dy = p.y * height - cy;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  const angle = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  return { x: cx, y: cy, dx: Math.cos(angle), dy: Math.sin(angle) };
}

// ---------------------------------------------------------------------------
// metric 1 — canthal tilt
// ---------------------------------------------------------------------------

export interface CanthalTilt {
  right: number;
  left: number;
  average: number;
  /** Head roll removed from the measurement, in degrees. */
  rollCorrection: number;
}

/**
 * Angle between the medial and lateral canthus of each eye, relative to the
 * true horizontal of the face. Positive values mean the outer corner sits higher
 * than the inner corner. The subject's own eye axis is used to cancel head roll,
 * so a 6° tilt does not read as 6° + whatever the head was doing.
 */
export function computeCanthalTilt(px: Vec3[]): CanthalTilt {
  const { r: irisR, l: irisL } = irisCenters(px);
  const rollCorrection = Math.atan2(irisL.y - irisR.y, irisL.x - irisR.x) * RAD2DEG;

  const eye = (medial: Vec3, lateral: Vec3) => {
    const dy = lateral.y - medial.y;
    const dx = Math.abs(lateral.x - medial.x);
    return Math.atan2(dy, dx) * RAD2DEG - rollCorrection;
  };

  const right = eye(px[LM.medialCanthusR], px[LM.lateralCanthusR]);
  const left = eye(px[LM.medialCanthusL], px[LM.lateralCanthusL]);
  return { right, left, average: (right + left) / 2, rollCorrection };
}

// ---------------------------------------------------------------------------
// metric 5 — bilateral symmetry
// ---------------------------------------------------------------------------

export interface SymmetryPairResult {
  label: string;
  r: number;
  l: number;
  deviationPct: number;
}

export function computeSymmetry(px: Vec3[]): { percent: number; pairs: SymmetryPairResult[] } {
  const line = fitMidline(px);
  // normal of the midline direction
  const nx = -line.dy;
  const ny = line.dx;
  const perpendicular = (p: Vec3) => Math.abs((p.x - line.x) * nx + (p.y - line.y) * ny);

  const pairs: SymmetryPairResult[] = SYMMETRY_PAIRS.map((pair) => {
    const r = perpendicular(px[pair.r]);
    const l = perpendicular(px[pair.l]);
    const scale = Math.max(r, l, 1e-6);
    const deviationPct = (Math.abs(r - l) / scale) * 100;
    return { label: pair.label, r, l, deviationPct };
  });

  const percent = clamp(100 - mean(pairs.map((p) => p.deviationPct)), 0, 100);
  return { percent, pairs };
}

// ---------------------------------------------------------------------------
// metric definitions
// ---------------------------------------------------------------------------

export interface MetricSpec {
  id: MetricId;
  label: string;
  shortLabel: string;
  unit: string;
  idealMin: number;
  idealMax: number;
  /** Gaussian width: how many units outside the ideal range cost ~61% of the score. */
  sigma: number;
  weight: number;
  decimals: number;
  signed: boolean;
  /** Display window for the range bar. */
  domain: [number, number];
  formula: string;
  description: string;
}

export const METRIC_SPECS: MetricSpec[] = [
  {
    id: 'canthalTilt',
    label: 'Canthal Tilt',
    shortLabel: 'Canthal',
    unit: '°',
    idealMin: 4.5,
    idealMax: 8,
    sigma: 2,
    weight: 0.18,
    decimals: 1,
    signed: true,
    domain: [-8, 16],
    formula: 'atan2(Δy lateral − medial, Δx) averaged over both eyes, head roll removed',
    description:
      'The upward cant of the eye opening. A positive tilt lifts the outer canthus above the inner one; 4.5°–8° is the harmonic window.',
  },
  {
    id: 'fwhr',
    label: 'Facial Width-to-Height',
    shortLabel: 'fWHR',
    unit: '',
    idealMin: 1.88,
    idealMax: 2.02,
    sigma: 0.12,
    weight: 0.24,
    decimals: 2,
    signed: false,
    domain: [1.45, 2.45],
    formula: 'bizygomatic width (234→454) ÷ nasion→upper lip height (168→0)',
    description:
      'Total facial width over upper facial height — the dominant driver of a masculine, dominant facial frame.',
  },
  {
    id: 'midface',
    label: 'Midface Ratio',
    shortLabel: 'Midface',
    unit: '',
    idealMin: 0.96,
    idealMax: 1.04,
    sigma: 0.085,
    weight: 0.2,
    decimals: 2,
    signed: false,
    domain: [0.72, 1.3],
    formula: 'interpupillary distance ÷ vertical pupil line→upper lip distance',
    description:
      'Compactness of the midface. A ratio near 1.0 means the eyes sit close to the mouth without looking compressed.',
  },
  {
    id: 'jawCheek',
    label: 'Jaw-to-Cheekbone',
    shortLabel: 'Jaw/Cheek',
    unit: '',
    idealMin: 0.79,
    idealMax: 0.84,
    sigma: 0.04,
    weight: 0.16,
    decimals: 3,
    signed: false,
    domain: [0.58, 1.02],
    formula: 'bigonial width (172→397) ÷ bizygomatic width (234→454)',
    description:
      'Taper of the lower third. Too low reads narrow and soft; too high reads blocky and loses the cheekbone shadow.',
  },
  {
    id: 'symmetry',
    label: 'Bilateral Symmetry',
    shortLabel: 'Symmetry',
    unit: '%',
    idealMin: 97,
    idealMax: 100,
    sigma: 6,
    weight: 0.22,
    decimals: 1,
    signed: false,
    domain: [75, 100],
    formula: '1 − mean(|d_left − d_right| / max) across five paired landmarks, vs. the fitted midline',
    description:
      'Mirror agreement of cheekbones, jaw corners, eye corners and mouth corners against the nose-bridge midline.',
  },
];

export function formatMetricValue(spec: MetricSpec, value: number): string {
  const text = value.toFixed(spec.decimals);
  const sign = spec.signed && value > 0 ? '+' : '';
  return `${sign}${text}${spec.unit}`;
}

export function formatIdealRange(spec: MetricSpec): string {
  if (spec.id === 'symmetry') return `${spec.idealMin.toFixed(0)}–100%`;
  const lo = spec.signed && spec.idealMin > 0 ? `+${spec.idealMin.toFixed(spec.decimals)}` : spec.idealMin.toFixed(spec.decimals);
  const hi = spec.signed && spec.idealMax > 0 ? `+${spec.idealMax.toFixed(spec.decimals)}` : spec.idealMax.toFixed(spec.decimals);
  return `${lo}${spec.unit === '°' ? '°' : ''} – ${hi}${spec.unit === '°' ? '°' : ''}`;
}

// ---------------------------------------------------------------------------
// scoring
// ---------------------------------------------------------------------------

/**
 * Points the ideal range gives up at its own edges. Only the exact centre of the
 * range scores 100; the edges score 100 − INNER_TAPER, so merely landing inside
 * the harmonic band is not full marks.
 */
export const INNER_TAPER = 14;

/**
 * Gaussian bell mapping of a measurement onto 0–100.
 * Inside the harmonic range the score tapers quadratically from 100 at the range
 * centre to 100 − INNER_TAPER at its edges. Outside the range it continues from
 * that edge value as exp(-d² / 2σ²) with the metric's own tolerance σ.
 */
export function gaussianSubScore(value: number, min: number, max: number, sigma: number): {
  subScore: number;
  deviation: number;
} {
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(sigma) || sigma <= 0) {
    return { subScore: 0, deviation: Number.NaN };
  }
  const centre = (min + max) / 2;
  const halfWidth = Math.max((max - min) / 2, 1e-6);
  const delta = value < min ? min - value : value > max ? value - max : 0;
  const edgeScore = 100 - INNER_TAPER;
  const subScore =
    delta === 0
      ? 100 - INNER_TAPER * Math.pow((value - centre) / halfWidth, 2)
      : edgeScore * Math.exp(-Math.pow(delta, 2) / (2 * Math.pow(sigma, 2)));
  return { subScore: clamp(subScore, 0, 100), deviation: delta };
}

/**
 * Weighted 0–100 geometry score → 1.0–8.0 PSL scale.
 * Piecewise-linear over fixed anchors so the mapping is auditable. The top band
 * is deliberately steep: 6.0 needs a geometry score of ~94, 7.0 needs ~98, and
 * 7.5+ is reserved for geometry that sits on the centre of every ideal range.
 */
export const PSL_ANCHORS: [number, number][] = [
  [0, 1.0],
  [10, 1.3],
  [20, 1.6],
  [30, 2.0],
  [40, 2.4],
  [50, 2.8],
  [60, 3.2],
  [70, 3.7],
  [75, 4.0],
  [80, 4.4],
  [85, 4.8],
  [88, 5.1],
  [90, 5.4],
  [92, 5.7],
  [94, 6.1],
  [96, 6.5],
  [98, 7.0],
  [99, 7.4],
  [100, 8.0],
];

export function pslFromSubScore(score: number): number {
  const s = clamp(score, 0, 100);
  for (let i = 0; i < PSL_ANCHORS.length - 1; i += 1) {
    const [x0, y0] = PSL_ANCHORS[i];
    const [x1, y1] = PSL_ANCHORS[i + 1];
    if (s >= x0 && s <= x1) {
      const t = x1 === x0 ? 0 : (s - x0) / (x1 - x0);
      return y0 + (y1 - y0) * t;
    }
  }
  return 8;
}

/** Lowest sub-score the geometric mean sees: below this, a ratio is simply "off". */
export const SUB_SCORE_FLOOR = 20;

export interface PslTier {
  label: string;
  note: string;
}

export function tierForPsl(psl: number): PslTier {
  if (psl >= 7) return { label: 'Chad / Model', note: 'Top of the scale' };
  if (psl >= 6.5) return { label: 'High Chadlite', note: 'Model-adjacent geometry' };
  if (psl >= 6) return { label: 'Chadlite', note: '6.0–6.5 band' };
  if (psl >= 5.5) return { label: 'Low Chadlite', note: 'Just under the chadlite band' };
  if (psl >= 5) return { label: 'HTN', note: '5.0–5.5 high tier normie' };
  if (psl >= 4.5) return { label: 'Above Average', note: 'Upper normie range' };
  if (psl >= 4) return { label: 'Average', note: '4.0–4.5 is the population centre' };
  if (psl >= 3) return { label: 'Below Average', note: 'Several ratios outside harmony' };
  return { label: 'Low Tier', note: 'Large deviation from every harmonic range' };
}

// ---------------------------------------------------------------------------
// full analysis
// ---------------------------------------------------------------------------

export interface MetricResult {
  spec: MetricSpec;
  value: number;
  formatted: string;
  idealLabel: string;
  subScore: number;
  deviation: number;
  inIdeal: boolean;
  /** 0..1 position inside the display domain, for the range bar. */
  position: number;
  idealStart: number;
  idealEnd: number;
  contribution: number;
}

export interface Analysis {
  metrics: MetricResult[];
  overallSubScore: number;
  psl: number;
  tier: PslTier;
  ipdPx: number;
  canthal: CanthalTilt;
  symmetryPairs: SymmetryPairResult[];
  midlineRoll: number;
}

export interface AnalysisInput {
  landmarks: Landmark3[];
  width: number;
  height: number;
}

function buildMetric(spec: MetricSpec, value: number): MetricResult {
  const { subScore, deviation } = gaussianSubScore(value, spec.idealMin, spec.idealMax, spec.sigma);
  const [lo, hi] = spec.domain;
  const position = clamp((value - lo) / (hi - lo), 0, 1);
  return {
    spec,
    value,
    formatted: formatMetricValue(spec, value),
    idealLabel: formatIdealRange(spec),
    subScore,
    deviation,
    inIdeal: deviation === 0,
    position,
    idealStart: clamp((spec.idealMin - lo) / (hi - lo), 0, 1),
    idealEnd: clamp((spec.idealMax - lo) / (hi - lo), 0, 1),
    contribution: subScore * spec.weight,
  };
}

export function computeAnalysis({ landmarks, width, height }: AnalysisInput): Analysis {
  const px = toPixelSpace(landmarks, width, height);
  const { r: irisR, l: irisL } = irisCenters(px);
  const ipd = Math.max(dist2(irisR, irisL), 1e-6);

  const canthal = computeCanthalTilt(px);
  const symmetry = computeSymmetry(px);

  const biometricWidth = Math.abs(px[LM.zygomaticL].x - px[LM.zygomaticR].x);
  const jawWidth = Math.abs(px[LM.gonionL].x - px[LM.gonionR].x);
  const upperFaceHeight = Math.abs(px[LM.upperLip].y - px[LM.nasion].y);
  const midfaceHeight = Math.abs(px[LM.upperLip].y - (irisR.y + irisL.y) / 2);

  const fwhr = upperFaceHeight > 1e-6 ? biometricWidth / upperFaceHeight : 0;
  const midface = midfaceHeight > 1e-6 ? ipd / midfaceHeight : 0;
  const jawCheek = biometricWidth > 1e-6 ? jawWidth / biometricWidth : 0;

  const raw: Record<MetricId, number> = {
    canthalTilt: canthal.average,
    fwhr,
    midface,
    jawCheek,
    symmetry: symmetry.percent,
  };

  const metrics = METRIC_SPECS.map((spec) => buildMetric(spec, raw[spec.id]));
  const weightSum = METRIC_SPECS.reduce((sum, spec) => sum + spec.weight, 0);
  // Weighted geometric mean: the five ratios are independent constraints, so one
  // weak ratio cannot be averaged away by four strong ones. Sub-scores are floored
  // at SUB_SCORE_FLOOR before the log so a single noisy landmark (one metric at 0)
  // cannot zero out an otherwise measured face.
  const overallSubScore = clamp(
    Math.exp(
      metrics.reduce(
        (sum, metric) => sum + metric.spec.weight * Math.log(Math.max(metric.subScore, SUB_SCORE_FLOOR)),
        0,
      ) / weightSum,
    ),
    0,
    100,
  );
  const psl = pslFromSubScore(overallSubScore);

  return {
    metrics,
    overallSubScore,
    psl,
    tier: tierForPsl(psl),
    ipdPx: ipd,
    canthal,
    symmetryPairs: symmetry.pairs,
    midlineRoll: canthal.rollCorrection,
  };
}

// ---------------------------------------------------------------------------
// pose validation
// ---------------------------------------------------------------------------

export interface PoseIssue {
  axis: 'yaw' | 'pitch' | 'roll';
  value: number;
  message: string;
}

/** Any rotation beyond POSE_LIMIT_DEG invalidates a frontal-photo measurement. */
export function poseIssues(pose: HeadPose | null): PoseIssue[] {
  if (!pose) return [];
  const issues: PoseIssue[] = [];
  if (pose.yaw > POSE_LIMIT_DEG) {
    issues.push({ axis: 'yaw', value: pose.yaw, message: 'Head is turned left or right' });
  }
  if (pose.pitch > POSE_LIMIT_DEG) {
    issues.push({ axis: 'pitch', value: pose.pitch, message: 'Head is tilted up or down' });
  }
  if (pose.roll > POSE_LIMIT_DEG) {
    issues.push({ axis: 'roll', value: pose.roll, message: 'Head is tilted sideways' });
  }
  return issues;
}
