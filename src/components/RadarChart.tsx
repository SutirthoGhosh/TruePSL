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
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full" role="img" aria-label="Radar chart of the five facial ratios">
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={axisPoints(count, cx, cy, (radius * ring) / 100)
            .map((p) => `${p.x},${p.y}`)
            .join(' ')}
          fill="none"
          stroke="#222226"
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
          stroke="#222226"
          strokeWidth={0.75}
        />
      ))}

      <path d={polygonPath(shape)} fill="rgba(34, 197, 94, 0.16)" stroke="#22C55E" strokeWidth={1.5} />

      {shape.map((point, i) => (
        <circle key={i} cx={point.x} cy={point.y} r={2.6} fill="#86EFAC" />
      ))}

      {metrics.map((metric, i) => {
        const anchor = outer[i];
        const dx = anchor.x - cx;
        const dy = anchor.y - cy;
        const lx = cx + dx * 1.19;
        const ly = cy + dy * 1.19;
        const anchorSide = Math.abs(dx) < 6 ? 'middle' : dx > 0 ? 'start' : 'end';
        return (
          <g key={metric.spec.id}>
            <text
              x={lx}
              y={ly - 3}
              textAnchor={anchorSide}
              className="fill-zinc-500"
              style={{ fontSize: 9, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.12em' }}
            >
              {metric.spec.shortLabel.toUpperCase()}
            </text>
            <text
              x={lx}
              y={ly + 9}
              textAnchor={anchorSide}
              className="fill-white"
              style={{ fontSize: 10.5, fontFamily: 'JetBrains Mono, monospace' }}
            >
              {metric.subScore.toFixed(0)}
            </text>
          </g>
        );
      })}

      <text
        x={cx}
        y={cy + 3}
        textAnchor="middle"
        className="fill-zinc-600"
        style={{ fontSize: 8, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.16em' }}
      >
        SUB-SCORES
      </text>
    </svg>
  );
}
