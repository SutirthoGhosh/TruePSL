// Renders the shareable PNG analysis card entirely on a canvas — no network,
// no server-side rendering. The same numbers shown in the dashboard are drawn here.
import { FaceLandmarker } from '@mediapipe/tasks-vision';
import type { Landmark3 } from '../types';
import { axisPoints, polygonPath, valuePoints } from './radar';
import { toPixelSpace, type Analysis } from './pslMath';
import { LM } from './landmarks';

const W = 1200;
const H = 1460;
const PAD = 56;
const RIGHT = W - PAD;

const C = {
  bg: '#000000',
  panel: '#111113',
  line: '#222226',
  text: '#FFFFFF',
  soft: '#9CA3AF',
  muted: '#71717A',
  accent: '#22C55E',
  accentSoft: 'rgba(34, 197, 94, 0.18)',
};

const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
const SANS = 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';

export interface ReportCardOptions {
  image: ImageBitmap | HTMLImageElement;
  imageWidth: number;
  imageHeight: number;
  landmarks: Landmark3[];
  analysis: Analysis;
  blurEyes: boolean;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function faceBox(landmarks: Landmark3[], imageWidth: number, imageHeight: number): Box {
  const xs = landmarks.map((p) => p.x * imageWidth);
  const ys = landmarks.map((p) => p.y * imageHeight);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const padX = (maxX - minX) * 0.18;
  const padY = (maxY - minY) * 0.22;
  return {
    x: Math.max(0, minX - padX),
    y: Math.max(0, minY - padY),
    w: Math.min(imageWidth, maxX + padX) - Math.max(0, minX - padX),
    h: Math.min(imageHeight, maxY + padY) - Math.max(0, minY - padY),
  };
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign = 'left',
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
  ctx.textAlign = 'start';
}

function hairline(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number, color = C.line) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x1, y + 0.5);
  ctx.lineTo(x2, y + 0.5);
  ctx.stroke();
}

function radar(
  ctx: CanvasRenderingContext2D,
  analysis: Analysis,
  cx: number,
  cy: number,
  radius: number,
) {
  const metrics = analysis.metrics;
  const count = metrics.length;
  const rings = [25, 50, 75, 100];

  for (const ring of rings) {
    const pts = axisPoints(count, cx, cy, (radius * ring) / 100);
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = ring === 100 ? '#31313A' : C.line;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  const outer = axisPoints(count, cx, cy, radius);
  for (const p of outer) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = C.line;
    ctx.stroke();
  }

  const shape = valuePoints(
    metrics.map((m) => m.subScore),
    cx,
    cy,
    radius,
  );
  ctx.beginPath();
  shape.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = C.accentSoft;
  ctx.fill();
  ctx.strokeStyle = C.accent;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  for (const p of shape) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#86EFAC';
    ctx.fill();
  }

  metrics.forEach((metric, i) => {
    const anchor = outer[i];
    const dx = (anchor.x - cx) * 1.2;
    const dy = (anchor.y - cy) * 1.2;
    const lx = cx + dx;
    const ly = cy + dy;
    const align: CanvasTextAlign = Math.abs(dx) < 8 ? 'center' : dx > 0 ? 'left' : 'right';
    text(ctx, metric.spec.shortLabel.toUpperCase(), lx, ly - 4, `500 10px ${MONO}`, C.muted, align);
    text(ctx, metric.subScore.toFixed(0), lx, ly + 11, `600 13px ${MONO}`, C.text, align);
  });
}

function pslScale(ctx: CanvasRenderingContext2D, analysis: Analysis, x: number, y: number, width: number) {
  ctx.fillStyle = '#1B1B20';
  ctx.fillRect(x, y, width, 5);
  for (let i = 1; i <= 8; i += 1) {
    const tx = x + ((i - 1) / 7) * width;
    ctx.fillStyle = i >= 7 ? C.accent : '#3F3F46';
    ctx.fillRect(tx - 0.5, y - 4, 1, 13);
    text(ctx, String(i), tx, y + 26, `500 10px ${MONO}`, i >= 7 ? C.accent : C.muted, 'center');
  }
  const marker = x + ((analysis.psl - 1) / 7) * width;
  ctx.fillStyle = C.text;
  ctx.fillRect(marker - 1, y - 7, 2, 19);
  ctx.beginPath();
  ctx.moveTo(marker, y - 9);
  ctx.lineTo(marker - 5, y - 16);
  ctx.lineTo(marker + 5, y - 16);
  ctx.closePath();
  ctx.fillStyle = C.text;
  ctx.fill();
}

export async function renderReportCard(options: ReportCardOptions): Promise<Blob> {
  const { image, imageWidth, imageHeight, landmarks, analysis, blurEyes } = options;

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* fonts are best-effort */
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create the export canvas.');

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);

  // ---- header ------------------------------------------------------------
  text(ctx, 'TruePSL', PAD, 70, `700 24px ${SANS}`, C.text);
  text(ctx, 'CLINICAL GEOMETRY REPORT', RIGHT, 52, `500 10px ${MONO}`, C.muted, 'right');
  text(ctx, new Date().toISOString().slice(0, 10), RIGHT, 70, `500 12px ${MONO}`, C.soft, 'right');
  hairline(ctx, PAD, 96, RIGHT);
  text(
    ctx,
    '478-point MediaPipe mesh · 5 Euclidean ratios · normalized by interpupillary distance',
    PAD,
    120,
    `400 11px ${MONO}`,
    C.muted,
  );
  text(ctx, '100% ON-DEVICE', RIGHT, 120, `500 10px ${MONO}`, C.accent, 'right');

  // ---- portrait ----------------------------------------------------------
  const box: Box = { x: PAD, y: 152, w: 520, h: 620 };
  ctx.fillStyle = C.panel;
  ctx.fillRect(box.x, box.y, box.w, box.h);

  const crop = faceBox(landmarks, imageWidth, imageHeight);
  const scale = Math.max(box.w / crop.w, box.h / crop.h);
  const drawW = crop.w * scale;
  const drawH = crop.h * scale;
  const drawX = box.x + (box.w - drawW) / 2;
  const drawY = box.y + (box.h - drawH) / 2;
  const mapX = (x: number) => drawX + (x - crop.x) * scale;
  const mapY = (y: number) => drawY + (y - crop.y) * scale;

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, drawX, drawY, drawW, drawH);

  if (blurEyes) {
    const eyeIdx = [LM.lateralCanthusR, LM.medialCanthusR, LM.lateralCanthusL, LM.medialCanthusL];
    const ex = eyeIdx.map((i) => landmarks[i].x * imageWidth);
    const ey = eyeIdx.map((i) => landmarks[i].y * imageHeight);
    const x0 = Math.min(...ex);
    const x1 = Math.max(...ex);
    const y0 = Math.min(...ey);
    const y1 = Math.max(...ey);
    const padX = (x1 - x0) * 0.22;
    const padY = (y1 - y0) * 1.6;
    ctx.filter = 'blur(14px)';
    ctx.beginPath();
    ctx.rect(mapX(x0 - padX), mapY(y0 - padY), (x1 - x0 + padX * 2) * scale, (y1 - y0 + padY * 2) * scale);
    ctx.clip();
    ctx.drawImage(image, crop.x, crop.y, crop.w, crop.h, drawX, drawY, drawW, drawH);
    ctx.filter = 'none';
  }

  // wireframe
  const point = (i: number) => ({
    x: mapX(landmarks[i].x * imageWidth),
    y: mapY(landmarks[i].y * imageHeight),
  });
  const connections =
    (FaceLandmarker as unknown as { FACE_LANDMARKS_TESSELATION?: { start: number; end: number }[] })
      .FACE_LANDMARKS_TESSELATION ?? [];
  ctx.strokeStyle = 'rgba(34, 197, 94, 0.22)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  for (const c of connections) {
    const a = point(c.start);
    const b = point(c.end);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  const line = (i: number, j: number, color: string, width = 1.4, dash?: number[]) => {
    const a = point(i);
    const b = point(j);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    if (dash) ctx.setLineDash(dash.map((d) => d * 3));
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  };

  line(LM.zygomaticR, LM.zygomaticL, C.accent, 1.6);
  line(LM.gonionR, LM.gonionL, 'rgba(34, 197, 94, 0.7)', 1.4);
  line(LM.medialCanthusR, LM.lateralCanthusR, '#F4F4F5', 1.2);
  line(LM.medialCanthusL, LM.lateralCanthusL, '#F4F4F5', 1.2);
  ctx.restore();

  ctx.strokeStyle = C.line;
  ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
  ctx.fillStyle = 'rgba(10, 10, 12, 0.82)';
  ctx.fillRect(box.x, box.y + box.h - 30, 168, 30);
  text(ctx, '478 LM WIREFRAME', box.x + 10, box.y + box.h - 11, `500 10px ${MONO}`, C.accent);

  // ---- score block -------------------------------------------------------
  const sx = 612;
  text(ctx, 'PSL SCORE', sx, 168, `500 10px ${MONO}`, C.muted);
  text(ctx, analysis.psl.toFixed(1), sx - 4, 268, `700 104px ${MONO}`, C.text);
  const pslWidth = ctx.measureText(analysis.psl.toFixed(1)).width;
  text(ctx, '/ 8.0', sx + pslWidth + 8, 268, `500 16px ${MONO}`, C.muted);
  text(ctx, analysis.tier.label.toUpperCase(), sx, 306, `600 22px ${SANS}`, C.accent);
  text(
    ctx,
    `weighted geometry ${analysis.overallSubScore.toFixed(1)} / 100`,
    sx,
    330,
    `400 11px ${MONO}`,
    C.soft,
  );

  pslScale(ctx, analysis, sx, 372, RIGHT - sx);

  // ---- radar -------------------------------------------------------------
  hairline(ctx, sx, 430, RIGHT);
  text(ctx, 'RATIO RADAR', sx, 456, `500 10px ${MONO}`, C.muted);
  radar(ctx, analysis, sx + (RIGHT - sx) / 2, 618, 128);

  // ---- metric table ------------------------------------------------------
  hairline(ctx, PAD, 800, RIGHT);
  text(ctx, 'MEASURED RATIOS', PAD, 830, `500 10px ${MONO}`, C.muted);
  text(ctx, 'MEASURED', 470, 830, `500 10px ${MONO}`, C.muted);
  text(ctx, 'IDEAL', 640, 830, `500 10px ${MONO}`, C.muted);
  text(ctx, 'SUB-SCORE', RIGHT, 830, `500 10px ${MONO}`, C.muted, 'right');

  let rowY = 862;
  analysis.metrics.forEach((metric) => {
    hairline(ctx, PAD, rowY - 18, RIGHT, '#1F1F24');
    text(ctx, metric.spec.label, PAD, rowY + 14, `500 14px ${SANS}`, C.text);
    text(ctx, metric.spec.formula.slice(0, 62), PAD, rowY + 32, `400 9px ${MONO}`, C.muted);
    text(ctx, metric.formatted, 470, rowY + 14, `600 15px ${MONO}`, C.text);
    text(ctx, metric.idealLabel, 640, rowY + 14, `400 12px ${MONO}`, C.soft);

    const barX = 800;
    const barW = 240;
    ctx.fillStyle = '#1B1B20';
    ctx.fillRect(barX, rowY + 4, barW, 6);
    const idealStart = barX + metric.idealStart * barW;
    const idealWidth = Math.max(3, (metric.idealEnd - metric.idealStart) * barW);
    ctx.fillStyle = C.accentSoft;
    ctx.fillRect(idealStart, rowY + 4, idealWidth, 6);
    ctx.fillStyle = C.accent;
    ctx.fillRect(idealStart, rowY + 4, 1, 6);
    ctx.fillRect(idealStart + idealWidth - 1, rowY + 4, 1, 6);
    ctx.fillStyle = C.text;
    ctx.fillRect(barX + metric.position * barW - 1, rowY + 1, 2, 12);

    text(ctx, metric.subScore.toFixed(0), RIGHT, rowY + 16, `600 16px ${MONO}`, C.text, 'right');
    rowY += 62;
  });

  // ---- footer ------------------------------------------------------------
  hairline(ctx, PAD, 1258, RIGHT);
  text(
    ctx,
    'Computed in the browser with MediaPipe Face Landmarker. The photo and landmarks never left this device.',
    PAD,
    1288,
    `400 11px ${MONO}`,
    C.soft,
  );
  text(
    ctx,
    'Gaussian sub-scores over harmonic ideal ranges, weighted and mapped to the 1.0–8.0 PSL scale.',
    PAD,
    1310,
    `400 11px ${MONO}`,
    C.muted,
  );
  text(
    ctx,
    '4.0–4.5 average · 5.0–5.5 HTN · 6.0–6.5 Chadlite · 7.0+ Chad/Model',
    PAD,
    1332,
    `400 11px ${MONO}`,
    C.muted,
  );
  text(
    ctx,
    'Geometric analysis for self-assessment only — not a medical, psychological or diagnostic instrument.',
    PAD,
    1354,
    `400 11px ${MONO}`,
    C.muted,
  );

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('PNG encoding failed.'));
    }, 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
