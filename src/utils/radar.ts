// Radar geometry shared by the SVG chart and the PNG export card.
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface Point2 {
  x: number;
  y: number;
}

const START = -Math.PI / 2;

/** Vertex of the outer ring for axis `index` of `count`. */
export function axisPoint(count: number, index: number, cx: number, cy: number, radius: number): Point2 {
  const angle = START + (index * 2 * Math.PI) / count;
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
}

/** Outer ring vertices (100%) for every axis. */
export function axisPoints(count: number, cx: number, cy: number, radius: number): Point2[] {
  return Array.from({ length: count }, (_, i) => axisPoint(count, i, cx, cy, radius));
}

/** Value polygon: each axis placed at `value` percent of the radius. */
export function valuePoints(
  values: number[],
  cx: number,
  cy: number,
  radius: number,
): Point2[] {
  return values.map((value, i) => {
    const ratio = clamp(value, 0, 100) / 100;
    return axisPoint(values.length, i, cx, cy, radius * ratio);
  });
}

export function polygonPath(points: Point2[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ') + ' Z';
}
