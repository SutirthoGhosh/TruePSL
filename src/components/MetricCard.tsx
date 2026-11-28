import type { MetricResult } from '../utils/pslMath';

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function MetricCard({
  metric,
  tone = 'lime',
}: {
  metric: MetricResult;
  index?: number;
  tone?: 'lime' | 'flare';
}) {
  return (
    <div>
      <div className="micro flex items-baseline justify-between gap-3">
        <span className="truncate text-paper">{metric.spec.shortLabel}</span>
        <span className="shrink-0 text-[#aaa]">{metric.formatted}</span>
        <span className={`shrink-0 ${tone === 'flare' ? 'text-flare' : 'text-lime'}`}>
          {metric.subScore.toFixed(0)}
        </span>
      </div>
      <div className={`pst-bar ${tone === 'flare' ? 'pst-bar-flare' : ''}`}>
        <i style={{ width: `${clamp(metric.subScore)}%` }} />
      </div>
    </div>
  );
}
