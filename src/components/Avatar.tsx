import { useEffect, useRef } from 'react';

interface Props {
  image: ImageBitmap | null;
  size?: number;
  className?: string;
}

/** Circular avatar thumbnail of the scanned photo — presentation only. */
export function Avatar({ image, size = 48, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const px = Math.round(size * dpr);
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, px, px);
    if (!image) return;

    const side = Math.min(image.width, image.height);
    const sx = (image.width - side) / 2;
    // bias the crop slightly upward so the face sits inside the circle
    const sy = Math.max(0, (image.height - side) / 2 - side * 0.06);
    ctx.drawImage(image, sx, sy, side, side, 0, 0, px, px);
  }, [image, size]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full bg-[#1A1A1E] ring-1 ring-white/15 ${className}`}
    />
  );
}
