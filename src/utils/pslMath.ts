/**
 * Local facial-landmark geometry utilities. This module reports descriptive
 * image measurements only; it contains no attractiveness scoring or ranking.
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
  decimals: number;
  signed: boolean;
  /** A display scale only, not a target or ideal range. */
  domain: [number, number];
}

export const METRIC_SPECS: MetricSpec[] = [
  { id: 'canthalTilt', label: 'Eye-corner angle', shortLabel: 'Canthal', unit: '°', decimals: 1, signed: true, domain: [-8, 16] },
  { id: 'fwhr', label: 'Width / height ratio', shortLabel: 'Width/height', unit: '', decimals: 2, signed: false, domain: [1.45, 2.45] },
  { id: 'midface', label: 'Midface ratio', shortLabel: 'Midface', unit: '', decimals: 2, signed: false, domain: [0.72, 1.3] },
  { id: 'jawCheek', label: 'Jaw / cheek width ratio', shortLabel: 'Jaw/Cheek', unit: '', decimals: 3, signed: false, domain: [0.58, 1.02] },
  { id: 'gonialAngle', label: 'Jaw-corner angle', shortLabel: 'Gonial', unit: '°', decimals: 1, signed: false, domain: [70, 160] },
  { id: 'symmetry', label: 'Landmark bilateral difference', shortLabel: 'Symmetry', unit: '%', decimals: 1, signed: false, domain: [75, 100] },
  { id: 'forehead', label: 'Upper / middle vertical ratio', shortLabel: 'Upper third', unit: '', decimals: 2, signed: false, domain: [0.2, 1.6] },
  { id: 'lowerThird', label: 'Lower / middle vertical ratio', shortLabel: 'Lower third', unit: '', decimals: 2, signed: false, domain: [0.5, 1.7] },
  { id: 'eyeFissure', label: 'Eye opening ratio', shortLabel: 'Eye opening', unit: '', decimals: 2, signed: false, domain: [0.1, 0.65] },
  { id: 'noseProjection', label: 'Nose depth ratio', shortLabel: 'Nose depth', unit: '', decimals: 2, signed: false, domain: [0.05, 0.95] },
];

export function formatMetricValue(spec: MetricSpec, value: number): string {
  const text = value.toFixed(spec.decimals);
  const sign = spec.signed && value > 0 ? '+' : '';
  return `${sign}${text}${spec.unit}`;
}

// ---------------------------------------------------------------------------
// full analysis
// ---------------------------------------------------------------------------

export interface MetricResult {
  spec: MetricSpec;
  value: number;
  formatted: string;
  /** Position on the neutral display scale. */
  position: number;
}

export interface Analysis {
  metrics: MetricResult[];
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
  const [lo, hi] = spec.domain;
  return { spec, value, formatted: formatMetricValue(spec, value), position: clamp((value - lo) / (hi - lo), 0, 1) };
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
  return {
    metrics,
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
