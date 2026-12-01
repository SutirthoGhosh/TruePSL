import type { MetricResult } from '../utils/pslMath';

export function MetricCard({ metric, index }: { metric: MetricResult; index: number }) {
  const { spec } = metric;
  const [min, max] = spec.domain;
  const pct = Math.max(0, Math.min(100, metric.position * 100));
  return <article className="metric-card">
    <div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-medium text-muted">{spec.shortLabel}</p><span className="num text-[10px] text-[#64646A]">{String(index+1).padStart(2,'0')}</span></div>
    <p className="num mt-3 text-2xl font-semibold leading-none tracking-tight text-white">{metric.formatted}</p>
    <div className="range-track mt-4"><span className="range-marker" style={{left:`${pct}%`}} /></div>
    <p className="mt-2 flex justify-between text-[10px] text-[#696970]"><span>{min}</span><span>visual scale</span><span>{max}</span></p>
  </article>;
}
