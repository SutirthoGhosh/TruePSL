import type { MetricResult } from '../utils/pslMath';
import { axisPoints, polygonPath, valuePoints } from '../utils/radar';

interface Props {
  metrics: MetricResult[];
  size?: number;
}

/** SVG radar of the five sub-scores, share/export friendly. */
export function RadarChart({ metrics, size = 320 }: Props) {
  const count = metrics.length;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.31;
  const rings = [25, 50, 75, 100];
  const values = metrics.map((m) => m.subScore);
  const outer = axisPoints(count, cx, cy, radius);
  const shape = valuePoints(values, cx, cy, radius);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="h-auto w-full"
      role="img"
      aria-label="Radar chart of the five facial ratios"
    >
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={axisPoints(count, cx, cy, (radius * ring) / 100)
            .map((p) => `${p.x},${p.y}`)
            .join(' ')}
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth={ring === 100 ? 1 : 0.75}
        />
      ))}

      {outer.map((point, i) => (
        <line
          key={i}
          x1={cx}
          y1={cy}
          x2={point.x}
          y2={point.y}
          stroke="rgba(255, 255, 255, 0.06)"
          strokeWidth={0.75}
        />
      ))}

      <path d={polygonPath(shape)} fill="rgba(48, 209, 88, 0.12)" stroke="#30D158" strokeWidth={1.5} />

      {shape.map((point, i) => (
        <circle key={i} cx={point.x} cy={point.y} r={2.4} fill="#F5F5F7" />
      ))}

      {metrics.map((metric, i) => {
        const anchor = outer[i];
        const dx = anchor.x - cx;
        const dy = anchor.y - cy;
        const lx = cx + dx * 1.2;
        const ly = cy + dy * 1.2;
        const anchorSide = Math.abs(dx) < 6 ? 'middle' : dx > 0 ? 'start' : 'end';
        return (
          <g key={metric.spec.id}>
            <text
              x={lx}
              y={ly - 4}
              textAnchor={anchorSide}
              style={{
                fontSize: 9,
                fontFamily: 'inherit',
                letterSpacing: '0.08em',
                fill: '#86868B',
              }}
            >
              {metric.spec.shortLabel.toUpperCase()}
            </text>
            <text
              x={lx}
              y={ly + 10}
              textAnchor={anchorSide}
              style={{ fontSize: 11.5, fontWeight: 600, fontFamily: 'inherit', fill: '#F5F5F7' }}
            >
              {metric.subScore.toFixed(0)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
