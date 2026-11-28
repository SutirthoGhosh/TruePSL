import type { Analysis } from '../utils/pslMath';
import { Avatar } from './Avatar';

interface Props {
  analysis: Analysis;
  image?: ImageBitmap | null;
}

const clamp = (value: number) => Math.min(100, Math.max(0, value));

function ComparisonRow({
  label,
  value,
  suffix,
  pct,
  tone,
}: {
  label: string;
  value: string;
  suffix: string;
  pct: number;
  tone: 'white' | 'green';
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] text-zinc-400">{label}</span>
        <span className="num text-[13px] font-medium text-white">
          {value}
          <span className="ml-1 text-[10px] font-normal text-zinc-500">{suffix}</span>
        </span>
      </div>
      <div className="pill-track mt-2">
        <div
          className={`h-full rounded-full ${tone === 'green' ? 'bg-accent' : 'bg-white'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ScoreSummary({ analysis, image }: Props) {
  const pslPct = clamp(((analysis.psl - 1) / 7) * 100);
  const overallPct = clamp(analysis.overallSubScore);
  const symmetry = analysis.metrics[4]?.value ?? 0;

  return (
    <section className="card animate-rise overflow-hidden">
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3.5">
        <Avatar image={image ?? null} size={44} />
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-white">Your scan</p>
          <p className="truncate text-[10px] text-zinc-500">478-point mesh · measured</p>
        </div>
        <span className="chip chip-accent ml-auto shrink-0">Deterministic</span>
      </div>

      <div className="px-4 pt-5 text-center">
        <p className="label">PSL score</p>
        <div className="mt-2 flex items-end justify-center gap-1.5">
          <span className="num text-[52px] font-semibold leading-none tracking-tight text-white">
            {analysis.psl.toFixed(1)}
          </span>
          <span className="num pb-1.5 text-[12px] text-zinc-500">/ 8.0</span>
        </div>
        <p className="mt-2.5 text-[12.5px] font-medium text-accent">{analysis.tier.label}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-zinc-500">{analysis.tier.note}</p>
      </div>

      <div className="mt-5 space-y-4 px-4">
        <ComparisonRow
          label="Overall"
          value={analysis.overallSubScore.toFixed(1)}
          suffix="/100"
          pct={overallPct}
          tone="white"
        />
        <ComparisonRow
          label="PSL rating"
          value={analysis.psl.toFixed(1)}
          suffix="/8.0"
          pct={pslPct}
          tone="green"
        />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-px border-t border-white/[0.06] bg-white/[0.06]">
        <div className="bg-panel px-4 py-3">
          <p className="label">Symmetry</p>
          <p className="num mt-1 text-[15px] font-medium text-white">
            {symmetry.toFixed(1)}
            <span className="ml-1 text-[10px] font-normal text-zinc-500">%</span>
          </p>
        </div>
        <div className="bg-panel px-4 py-3">
          <p className="label">IPD ref</p>
          <p className="num mt-1 text-[15px] font-medium text-white">
            {analysis.ipdPx.toFixed(0)}
            <span className="ml-1 text-[10px] font-normal text-zinc-500">px</span>
          </p>
        </div>
      </div>

      <p className="px-4 pb-4 pt-3 text-[9.5px] leading-relaxed text-zinc-600">
        4.0–4.5 average · 5.0–5.5 HTN · 6.0–6.5 Chadlite · 7.0+ Chad/Model
      </p>
    </section>
  );
}
