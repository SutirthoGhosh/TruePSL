import type { MetricResult } from '../utils/pslMath';

const clamp = (value: number) => Math.min(100, Math.max(0, value));

export function MetricCard({ metric, index }: { metric: MetricResult; index: number }) {
  const { spec } = metric;
  const fill = clamp(metric.subScore);

  return (
    <div className="rounded-2xl border border-white/[0.05] bg-[#0D0D10] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[9.5px] font-medium uppercase tracking-[0.1em] text-zinc-500">
          {spec.shortLabel}
        </p>
        <span className="num text-[9px] text-zinc-700">{String(index + 1).padStart(2, '0')}</span>
      </div>

      <div className="mt-1.5 flex items-end gap-1">
        <span className="num text-[26px] font-semibold leading-none tracking-tight text-white">
          {metric.subScore.toFixed(0)}
        </span>
        <span className="num pb-0.5 text-[10px] text-zinc-500">/100</span>
      </div>

      <div className="pill-track mt-3">
        <div
          className={`h-full rounded-full ${metric.inIdeal ? 'bg-accent' : 'bg-white/70'}`}
          style={{ width: `${fill}%` }}
        />
      </div>

      <p className="mt-2 truncate text-[10px] text-zinc-500">{metric.formatted}</p>
      <p className="mt-0.5 truncate text-[9.5px] text-zinc-600">ideal {metric.idealLabel}</p>
    </div>
  );
}
