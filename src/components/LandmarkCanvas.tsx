import { useCallback, useEffect, useRef } from 'react';
import { FaceLandmarker } from '@mediapipe/tasks-vision';
import type { Landmark3 } from '../types';
import { DRAGGABLE_ANCHORS, LM } from '../utils/landmarks';
import { computeCanthalTilt, fitMidlineImageSpace, toPixelSpace } from '../utils/pslMath';

export interface OverlayState {
  mesh: boolean;
  thirds: boolean;
  canthal: boolean;
  widths: boolean;
  midline: boolean;
  handles: boolean;
}

export const DEFAULT_OVERLAYS: OverlayState = {
  mesh: true,
  thirds: true,
  canthal: true,
  widths: true,
  midline: true,
  handles: true,
};

const CYAN = '#22C55E';
const CYAN_SOFT = 'rgba(34, 197, 94, 0.35)';
const WHITE = '#E4E4E7';
const MUTED = '#71717A';

interface Props {
  image: ImageBitmap | null;
  imageWidth: number;
  imageHeight: number;
  landmarks: Landmark3[] | null;
  overlays: OverlayState;
  className?: string;
}

const tesselation = () =>
  (FaceLandmarker as unknown as { FACE_LANDMARKS_TESSELATION?: { start: number; end: number }[] })
    .FACE_LANDMARKS_TESSELATION ?? [];

export function LandmarkCanvas({
  image,
  imageWidth,
  imageHeight,
  landmarks,
  overlays,
  className,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = imageWidth;
    canvas.height = imageHeight;

    const cssWidth = canvas.getBoundingClientRect().width || imageWidth;
    // image pixels per css pixel: keeps strokes and labels visually constant
    const s = Math.max(imageWidth / cssWidth, 0.35);

    ctx.clearRect(0, 0, imageWidth, imageHeight);
    ctx.drawImage(image, 0, 0, imageWidth, imageHeight);
    if (!landmarks) return;

    const p = (index: number) => ({
      x: landmarks[index].x * imageWidth,
      y: landmarks[index].y * imageHeight,
    });
    const font = (px: number, weight = 600) =>
      `${weight} ${px * s}px "JetBrains Mono", ui-monospace, monospace`;

    const chip = (
      text: string,
      x: number,
      y: number,
      color: string = WHITE,
      align: CanvasTextAlign = 'left',
    ) => {
      ctx.font = font(10);
      const padX = 5 * s;
      const h = 17 * s;
      const w = ctx.measureText(text).width + padX * 2;
      const bx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
      ctx.fillStyle = 'rgba(10, 10, 12, 0.86)';
      ctx.fillRect(bx, y - h / 2, w, h);
      ctx.strokeStyle = 'rgba(39, 39, 42, 1)';
      ctx.lineWidth = Math.max(1, s);
      ctx.strokeRect(bx, y - h / 2, w, h);
      ctx.fillStyle = color;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(text, bx + padX, y + 0.5 * s);
      ctx.textAlign = 'start';
    };

    const handleRadius = 4.2 * s;

    // ---- 478 point mesh -----------------------------------------------------
    if (overlays.mesh) {
      const points = landmarks.map((pt) => ({ x: pt.x * imageWidth, y: pt.y * imageHeight }));
      const connections = tesselation();
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.16)';
      ctx.lineWidth = Math.max(0.4, 0.55 * s);
      ctx.beginPath();
      for (const c of connections) {
        const a = points[c.start];
        const b = points[c.end];
        if (!a || !b) continue;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(134, 239, 172, 0.6)';
      for (const pt of points) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.7, 1.0 * s), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const zyR = p(LM.zygomaticR);
    const zyL = p(LM.zygomaticL);
    const faceLeft = Math.min(zyR.x, zyL.x);
    const faceRight = Math.max(zyR.x, zyL.x);
    const glabella = p(LM.glabella);
    const subnasale = p(LM.subnasale);
    const menton = p(LM.menton);

    ctx.lineCap = 'square';
    ctx.setLineDash([]);

    // ---- widths -------------------------------------------------------------
    if (overlays.widths) {
      const px = toPixelSpace(landmarks, imageWidth, imageHeight);
      const ipd = Math.hypot(px[LM.irisL].x - px[LM.irisR].x, px[LM.irisL].y - px[LM.irisR].y) || 1;
      const drawWidth = (a: { x: number; y: number }, b: { x: number; y: number }, label: string) => {
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        for (const [x, y] of [
          [a.x, a.y],
          [b.x, b.y],
        ]) {
          ctx.beginPath();
          ctx.moveTo(x, y - 6 * s);
          ctx.lineTo(x, y + 6 * s);
          ctx.strokeStyle = CYAN;
          ctx.lineWidth = 1.6 * s;
          ctx.stroke();
        }
        const width = Math.hypot(b.x - a.x, b.y - a.y);
        chip(`${label} ${(width / ipd).toFixed(2)} IPD`, (a.x + b.x) / 2, a.y - 12 * s, CYAN, 'center');
      };

      drawWidth(zyR, zyL, 'BIZYGO');
      drawWidth(p(LM.gonionR), p(LM.gonionL), 'BIGONIAL');
    }

    // ---- facial thirds ------------------------------------------------------
    if (overlays.thirds) {
      ctx.setLineDash([6 * s, 5 * s]);
      ctx.lineWidth = 1.2 * s;
      ctx.strokeStyle = 'rgba(228, 228, 231, 0.62)';
      const x0 = faceLeft - 18 * s;
      const x1 = faceRight + 18 * s;
      const hairline = 2 * glabella.y - subnasale.y;
      const lines: [number, string][] = [
        [hairline, 'HAIRLINE (EST.)'],
        [glabella.y, 'GLABELLA'],
        [subnasale.y, 'SUBNASALE'],
        [menton.y, 'MENTON'],
      ];
      for (const [y, label] of lines) {
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        ctx.setLineDash([]);
        chip(label, x1 + 4 * s, y, label.includes('EST') ? MUTED : WHITE, 'left');
        ctx.setLineDash([6 * s, 5 * s]);
      }
      ctx.setLineDash([]);
    }

    // ---- canthal tilt -------------------------------------------------------
    if (overlays.canthal) {
      const px = toPixelSpace(landmarks, imageWidth, imageHeight);
      const tilt = computeCanthalTilt(px);
      const eyes: [number, number, number][] = [
        [LM.medialCanthusR, LM.lateralCanthusR, tilt.right],
        [LM.medialCanthusL, LM.lateralCanthusL, tilt.left],
      ];
      for (const [medialIdx, lateralIdx, angle] of eyes) {
        const medial = p(medialIdx);
        const lateral = p(lateralIdx);
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath();
        ctx.moveTo(medial.x, medial.y);
        ctx.lineTo(lateral.x, lateral.y);
        ctx.stroke();

        // horizontal reference through the medial canthus
        ctx.strokeStyle = 'rgba(228, 228, 231, 0.35)';
        ctx.lineWidth = 1 * s;
        ctx.setLineDash([4 * s, 4 * s]);
        ctx.beginPath();
        ctx.moveTo(medial.x, medial.y);
        ctx.lineTo(lateral.x, medial.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // arrow head at the lateral canthus
        const dx = lateral.x - medial.x;
        const dy = lateral.y - medial.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        ctx.fillStyle = CYAN;
        ctx.beginPath();
        ctx.moveTo(lateral.x, lateral.y);
        ctx.lineTo(lateral.x - ux * 9 * s - uy * 4 * s, lateral.y - uy * 9 * s + ux * 4 * s);
        ctx.lineTo(lateral.x - ux * 9 * s + uy * 4 * s, lateral.y - uy * 9 * s - ux * 4 * s);
        ctx.closePath();
        ctx.fill();

        const sign = angle >= 0 ? '+' : '';
        chip(
          `${sign}${angle.toFixed(1)}°`,
          lateral.x,
          Math.min(medial.y, lateral.y) - 14 * s,
          CYAN,
          lateral.x > imageWidth * 0.5 ? 'left' : 'right',
        );
      }
    }

    // ---- midline ------------------------------------------------------------
    if (overlays.midline) {
      const line = fitMidlineImageSpace(landmarks, imageWidth, imageHeight);
      const top = Math.min(glabella.y, subnasale.y, menton.y) - 30 * s;
      const bottom = Math.max(menton.y) + 24 * s;
      const half = Math.abs(bottom - top) / 2;
      const cx = line.x + (line.y - (top + half)) * 0;
      ctx.strokeStyle = 'rgba(228, 228, 231, 0.5)';
      ctx.lineWidth = 1.2 * s;
      ctx.setLineDash([10 * s, 6 * s]);
      ctx.beginPath();
      ctx.moveTo(line.x - line.dx * half + (line.dx === 0 ? 0 : 0), line.y - line.dy * half);
      ctx.lineTo(line.x + line.dx * half, line.y + line.dy * half);
      ctx.stroke();
      ctx.setLineDash([]);
      chip('MIDLINE', cx + 6 * s, top, MUTED, 'left');
    }

    // ---- draggable anchors --------------------------------------------------
    if (overlays.handles) {
      for (const anchor of DRAGGABLE_ANCHORS) {
        const pt = p(anchor.index);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, handleRadius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fill();
        ctx.strokeStyle = CYAN;
        ctx.lineWidth = 1.5 * s;
        ctx.stroke();
      }
    }
  }, [
    image,
    imageWidth,
    imageHeight,
    landmarks,
    overlays,
  ]);

  useEffect(() => {
    draw();
  }, [draw]);

  // canvas is scaled by CSS; redraw when the layout width changes so label
  // sizes stay constant on screen
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    let last = canvas.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      const width = canvas.getBoundingClientRect().width;
      if (Math.abs(width - last) > 1) {
        last = width;
        draw();
      }
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [draw]);

  return (
    <div className={className}>
      <canvas
        ref={canvasRef}
        className="block w-full select-none rounded-2xl border border-white/[0.07] bg-black"
        style={{ aspectRatio: `${imageWidth} / ${imageHeight}` }}
      />
    </div>
  );
}
