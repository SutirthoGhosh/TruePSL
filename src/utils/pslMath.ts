/**
 * pslMath.ts — the deterministic facial geometry engine.
 *
 * Input: the 478 normalized 3D landmarks produced by MediaPipe Face Landmarker.
 * Output: five measured ratios, their Gaussian sub-scores, and a weighted PSL value.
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
    idealMin: 4,
    idealMax: 8,
    sigma: 2.2,
    weight: 0.15,
    decimals: 1,
    signed: true,
    domain: [-8, 16],
    formula: 'atan2(Δy lateral − medial, Δx) averaged over both eyes, head roll removed',
    description:
      'The upward cant of the eye opening. A positive tilt lifts the outer canthus above the inner one; 4°–8° is the harmonic window.',
  },
  {
    id: 'fwhr',
    label: 'Facial Width-to-Height',
    shortLabel: 'fWHR',
    unit: '',
    idealMin: 1.72,
    idealMax: 2.18,
    sigma: 0.18,
    weight: 0.17,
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
    idealMin: 0.95,
    idealMax: 1.05,
    sigma: 0.1,
    weight: 0.14,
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
    idealMin: 0.78,
    idealMax: 0.85,
    sigma: 0.045,
    weight: 0.13,
    decimals: 3,
    signed: false,
    domain: [0.58, 1.02],
    formula: 'bigonial width (172→397) ÷ bizygomatic width (234→454)',
    description:
      'Taper of the lower third. Too low reads narrow and soft; too high reads blocky and loses the cheekbone shadow.',
  },
  {
    id: 'gonialAngle',
    label: 'Gonial Angle',
    shortLabel: 'Gonial',
    unit: '°',
    idealMin: 108,
    idealMax: 128,
    sigma: 12,
    weight: 0.06,
    decimals: 1,
    signed: false,
    domain: [70, 160],
    formula: 'angle at each jaw corner (gonion 172/397) between the ramus (toward cheekbone 234/454) and the jawline (toward menton 152), averaged',
    description:
      'Sharpness of the jaw corner. An obtuse angle reads round and soft; a tighter angle near 108°–128° gives a defined, chiseled jawline.',
  },
  {
    id: 'symmetry',
    label: 'Bilateral Symmetry',
    shortLabel: 'Symmetry',
    unit: '%',
    idealMin: 92,
    idealMax: 100,
    sigma: 7,
    weight: 0.14,
    decimals: 1,
    signed: false,
    domain: [75, 100],
    formula: '1 − mean(|d_left − d_right| / max) across five paired landmarks, vs. the fitted midline',
    description:
      'Mirror agreement of cheekbones, jaw corners, eye corners and mouth corners against the nose-bridge midline.',
  },
  {
    id: 'forehead',
    label: 'Forehead / Hairline',
    shortLabel: 'Forehead',
    unit: '',
    idealMin: 0.35,
    idealMax: 0.8,
    sigma: 0.28,
    weight: 0.08,
    decimals: 2,
    signed: false,
    domain: [0.2, 1.6],
    formula: 'upper third (forehead top 10 → glabella 9) ÷ middle third (glabella 9 → subnasale 2)',
    description:
      'Upper-to-middle face height. A high ratio means a tall forehead — the landmark rides up over a receded hairline, so a maturing hairline costs a little score here.',
  },
  {
    id: 'lowerThird',
    label: 'Lower-Third Balance',
    shortLabel: 'Lower 1/3',
    unit: '',
    idealMin: 0.82,
    idealMax: 1.22,
    sigma: 0.2,
    weight: 0.07,
    decimals: 2,
    signed: false,
    domain: [0.5, 1.7],
    formula: 'lower third (subnasale 2 → menton 152) ÷ middle third (glabella 9 → subnasale 2)',
    description:
      'Chin and jaw height against the midface. A short lower third reads as a weak, retruded chin; an oversized one reads long-faced.',
  },
  {
    id: 'eyeFissure',
    label: 'Palpebral Aperture',
    shortLabel: 'Eye Aperture',
    unit: '',
    idealMin: 0.24,
    idealMax: 0.5,
    sigma: 0.12,
    weight: 0.04,
    decimals: 2,
    signed: false,
    domain: [0.1, 0.65],
    formula: 'eye height (upper lid → lower lid) ÷ eye width (medial → lateral canthus), averaged',
    description:
      'Openness of the eye opening. Small ratios read narrow and hooded; large ratios read wide and startled.',
  },
  {
    id: 'noseProjection',
    label: 'Nasal Projection',
    shortLabel: 'Nose Proj.',
    unit: '',
    idealMin: 0.18,
    idealMax: 0.7,
    sigma: 0.28,
    weight: 0.02,
    decimals: 2,
    signed: false,
    domain: [0.05, 0.95],
    formula: 'depth (nose tip 1 → subnasale 2, z) ÷ interpupillary distance',
    description:
      'How far the nose projects from the face, scaled to eye spacing. Flat profiles score low; an over-projected nose scores low on the other side.',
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
 * Gaussian bell mapping of a measurement onto 0–100.
 * Inside the harmonic range the metric is fully satisfied (100). Outside it the
 * score decays as exp(-d² / 2σ²) with the metric's own tolerance σ.
 */
export function gaussianSubScore(value: number, min: number, max: number, sigma: number): {
  subScore: number;
  deviation: number;
} {
  if (!Number.isFinite(value) || !Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(sigma) || sigma <= 0) {
    return { subScore: 0, deviation: Number.NaN };
  }
  const delta = value < min ? min - value : value > max ? value - max : 0;
  const subScore = delta === 0 ? 100 : 100 * Math.exp(-Math.pow(delta, 2) / (2 * Math.pow(sigma, 2)));
  return { subScore: clamp(subScore, 0, 100), deviation: delta };
}

/**
 * Weighted 0–100 geometry score → 1.0–8.0 PSL scale.
 * Piecewise-linear over fixed anchors so the mapping is auditable: a score of
 * 100 lands on 8.0, 100-point sub-scores below 40 fall into the low tiers.
 */
export const PSL_ANCHORS: [number, number][] = [
  [0, 1.0],
  [10, 1.3],
  [20, 1.7],
  [30, 2.2],
  [40, 3.0],
  [50, 3.6],
  [60, 4.1],
  [70, 4.6],
  [80, 5.3],
  [85, 5.9],
  [90, 6.5],
  [93, 7.0],
  [96, 7.5],
  [98, 7.8],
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

export interface LimitingFactor {
  id: MetricId;
  label: string;
  subScore: number;
  /** PSL points gained if this single metric reached its ideal (100 sub-score). */
  gainPsl: number;
}

export interface PotentialResult {
  /** Overall sub-score if the two weakest metrics reached their ideal. */
  potentialSubScore: number;
  potentialPsl: number;
  /** potentialPsl − current psl. */
  gap: number;
  /** Metrics ranked by how much they hold the score back (largest first). */
  limiting: LimitingFactor[];
}

export interface Analysis {
  metrics: MetricResult[];
  overallSubScore: number;
  psl: number;
  tier: PslTier;
  potential: PotentialResult;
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

  // vertical thirds — a receded hairline inflates the upper third
  const upperThird = Math.abs(px[LM.glabella].y - px[LM.foreheadTop].y);
  const middleThird = Math.abs(px[LM.subnasale].y - px[LM.glabella].y);
  const lowerThird = Math.abs(px[LM.menton].y - px[LM.subnasale].y);
  const forehead = middleThird > 1e-6 ? upperThird / middleThird : 0;
  const lowerThirdRatio = middleThird > 1e-6 ? lowerThird / middleThird : 0;

  // palpebral aperture — eye opening height over width, averaged
  const eyeAperture = (upperLid: number, lowerLid: number, medial: number, lateral: number) => {
    const height = Math.abs(px[lowerLid].y - px[upperLid].y);
    const width = Math.abs(px[lateral].x - px[medial].x);
    return width > 1e-6 ? height / width : 0;
  };
  const eyeFissure =
    (eyeAperture(LM.upperLidR, LM.lowerLidR, LM.medialCanthusR, LM.lateralCanthusR) +
      eyeAperture(LM.upperLidL, LM.lowerLidL, LM.medialCanthusL, LM.lateralCanthusL)) /
    2;

  // gonial angle — jaw-corner sharpness (obtuse = round/soft, ~108–128° = defined)
  const gonial = (gonion: Vec3, ramus: Vec3, chin: Vec3) => {
    const ax = ramus.x - gonion.x;
    const ay = ramus.y - gonion.y;
    const bx = chin.x - gonion.x;
    const by = chin.y - gonion.y;
    const denom = Math.hypot(ax, ay) * Math.hypot(bx, by);
    if (denom < 1e-6) return Number.NaN;
    const cosine = clamp((ax * bx + ay * by) / denom, -1, 1);
    return Math.acos(cosine) * RAD2DEG;
  };
  const gonialAngle = mean(
    [
      gonial(px[LM.gonionR], px[LM.zygomaticR], px[LM.menton]),
      gonial(px[LM.gonionL], px[LM.zygomaticL], px[LM.menton]),
    ].filter((v) => Number.isFinite(v)),
  );

  // nasal projection — tip-to-subnasale depth over interpupillary distance
  const noseProjection = ipd > 1e-6 ? dist3(px[LM.noseTip], px[LM.subnasale]) / ipd : 0;

  const raw: Record<MetricId, number> = {
    canthalTilt: canthal.average,
    fwhr,
    midface,
    jawCheek,
    gonialAngle: Number.isFinite(gonialAngle) ? gonialAngle : 0,
    symmetry: symmetry.percent,
    forehead,
    lowerThird: lowerThirdRatio,
    eyeFissure,
    noseProjection,
  };

  const metrics = METRIC_SPECS.map((spec) => buildMetric(spec, raw[spec.id]));
  const weightSum = METRIC_SPECS.reduce((sum, spec) => sum + spec.weight, 0);
  const overallSubScore = clamp(
    metrics.reduce((sum, metric) => sum + metric.contribution, 0) / weightSum,
    0,
    100,
  );
  const psl = pslFromSubScore(overallSubScore);

  // potential — what the score becomes if the two weakest metrics reach ideal
  const ranked = metrics
    .map((metric) => ({
      id: metric.spec.id,
      label: metric.spec.shortLabel,
      subScore: metric.subScore,
      gain: ((100 - metric.subScore) * metric.spec.weight) / weightSum,
    }))
    .sort((a, b) => b.gain - a.gain);
  const potentialSubScore = clamp(
    overallSubScore + ranked.slice(0, 2).reduce((sum, m) => sum + m.gain, 0),
    0,
    100,
  );
  const potentialPsl = pslFromSubScore(potentialSubScore);
  const potential: PotentialResult = {
    potentialSubScore,
    potentialPsl,
    gap: potentialPsl - psl,
    limiting: ranked
      .filter((m) => m.gain > 0.05)
      .map((m) => ({
        id: m.id,
        label: m.label,
        subScore: m.subScore,
        gainPsl: pslFromSubScore(clamp(overallSubScore + m.gain, 0, 100)) - psl,
      })),
  };

  return {
    metrics,
    overallSubScore,
    psl,
    tier: tierForPsl(psl),
    potential,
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
