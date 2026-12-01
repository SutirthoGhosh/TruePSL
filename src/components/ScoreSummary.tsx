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
        <span className="text-[13px] text-[#A1A1A6]">{label}</span>
        <span className="num text-[13px] font-medium text-white">
          {value}
          <span className="ml-1 text-[12px] font-normal text-[#86868B]">{suffix}</span>
        </span>
      </div>
      <div className="pill-track mt-2.5">
        <div
          className={`h-full rounded-full ${tone === 'green' ? 'bg-accent' : 'bg-[#F5F5F7]'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ScoreSummary({ analysis, image }: Props) {
  const pslPct = clamp(((analysis.psl - 1) / 7) * 100);
  const overallPct = clamp(analysis.overallSubScore);
  const symmetry = analysis.metrics.find((m) => m.spec.id === 'symmetry')?.value ?? 0;

  return (
    <section className="card animate-rise overflow-hidden">
      <div className="flex items-center gap-3 border-b border-white/[0.07] px-5 py-4">
        <Avatar image={image ?? null} size={44} />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-white">Your scan</p>
          <p className="mt-0.5 truncate text-[12px] text-[#86868B]">478-point mesh · measured</p>
        </div>
        <span className="chip ml-auto shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Deterministic
        </span>
      </div>

      <div className="px-5 pb-7 pt-8 text-center">
        <p className="label">PSL score</p>
        <div className="mt-2 flex items-end justify-center gap-2">
          <span className="num text-[60px] font-semibold leading-none tracking-[-0.04em] text-white sm:text-[68px]">
            {analysis.psl.toFixed(1)}
          </span>
          <span className="num pb-2 text-[15px] text-[#86868B]">/ 8.0</span>
        </div>
        <p className="mt-3 text-[15px] font-medium text-white">{analysis.tier.label}</p>
        <p className="mx-auto mt-1 max-w-[22rem] text-[12.5px] leading-relaxed text-[#86868B]">
          {analysis.tier.note}
        </p>
      </div>

      <div className="space-y-4 px-5">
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

      <div className="mt-6 grid grid-cols-2 divide-x divide-white/[0.07] border-t border-white/[0.07]">
        <div className="px-5 py-4">
          <p className="label">Symmetry</p>
          <p className="num mt-1.5 text-[18px] font-semibold text-white">
            {symmetry.toFixed(1)}
            <span className="ml-1 text-[12px] font-normal text-[#86868B]">%</span>
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="label">IPD reference</p>
          <p className="num mt-1.5 text-[18px] font-semibold text-white">
            {analysis.ipdPx.toFixed(0)}
            <span className="ml-1 text-[12px] font-normal text-[#86868B]">px</span>
          </p>
        </div>
      </div>

      <div className="mt-6 border-t border-white/[0.07] px-5 py-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="label">Potential</p>
          <span className="num text-[13px] font-medium text-accent">
            {analysis.potential.potentialPsl.toFixed(1)}
            <span className="ml-1 text-[12px] font-normal text-[#86868B]">/ 8.0</span>
          </span>
        </div>
        <p className="mt-1.5 text-[12px] leading-relaxed text-[#86868B]">
          {analysis.potential.gap < 0.05
            ? 'You are already at your measured ceiling — every ratio sits in its ideal window.'
            : `Reach ${analysis.potential.gap.toFixed(1)} higher by bringing your two weakest ratios into range.`}
        </p>

        {analysis.potential.limiting.length > 0 && (
          <ul className="mt-3 space-y-2">
            {analysis.potential.limiting.slice(0, 3).map((factor) => (
              <li key={factor.id} className="flex items-center justify-between gap-3">
                <span className="truncate text-[12.5px] text-[#C9C9CE]">{factor.label}</span>
                <span className="num shrink-0 text-[12px] text-[#86868B]">
                  {factor.subScore.toFixed(0)}/100
                  <span className="ml-2 text-accent">+{factor.gainPsl.toFixed(1)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="border-t border-white/[0.07] px-5 py-4 text-[11px] leading-relaxed text-[#6E6E73]">
        4.0–4.5 average · 5.0–5.5 HTN · 6.0–6.5 Chadlite · 7.0+ Chad/Model
      </p>
    </section>
  );
}
