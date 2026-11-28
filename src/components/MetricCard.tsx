import type { MetricResult } from '../utils/pslMath';

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function MetricCard({ metric, index }: { metric: MetricResult; index: number }) {
  const { spec } = metric;
  const fill = clamp(metric.subScore);

  return (
    <div className="rounded-2xl bg-white/[0.035] p-4 ring-1 ring-inset ring-white/[0.06]">
      <div className="flex items-baseline justify-between gap-2">
        <p className="truncate text-[12px] font-medium text-[#A1A1A6]">{spec.shortLabel}</p>
        <span className="num text-[11px] text-[#6E6E73]">{String(index + 1).padStart(2, '0')}</span>
      </div>

      <div className="mt-2 flex items-end gap-1">
        <span className="num text-[28px] font-semibold leading-none tracking-[-0.02em] text-white">
          {metric.subScore.toFixed(0)}
        </span>
        <span className="num pb-0.5 text-[12px] text-[#86868B]">/100</span>
      </div>

      <div className="pill-track mt-3.5">
        <div
          className={`h-full rounded-full ${metric.inIdeal ? 'bg-accent' : 'bg-white/70'}`}
          style={{ width: `${fill}%` }}
        />
      </div>

      <p className="mt-3 truncate text-[12px] text-[#A1A1A6]">{metric.formatted}</p>
      <p className="mt-0.5 truncate text-[11px] text-[#6E6E73]">ideal {metric.idealLabel}</p>
    </div>
  );
}
