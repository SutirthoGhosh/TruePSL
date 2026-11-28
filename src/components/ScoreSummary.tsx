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
  tone: 'paper' | 'flare';
}) {
  return (
    <div>
      <div className="micro flex items-baseline justify-between gap-3">
        <span className="text-paper">{label}</span>
        <span className="text-paper">
          {value}
          <span className="ml-1 text-[#aaa]">{suffix}</span>
        </span>
      </div>
      <div className={`pst-bar ${tone === 'flare' ? 'pst-bar-flare' : ''}`}>
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ScoreSummary({ analysis, image }: Props) {
  const pslPct = clamp(((analysis.psl - 1) / 7) * 100);
  const overallPct = clamp(analysis.overallSubScore);
  const symmetry = analysis.metrics[4]?.value ?? 0;

  return (
    <section className="pst-card animate-rise">
      <div className="mb-4 flex items-center gap-3 border-b-[1.5px] border-[#333] pb-3.5">
        <Avatar image={image ?? null} size={44} />
        <div className="min-w-0">
          <b className="pst-cond block text-[22px] leading-none">Your scan</b>
          <span className="micro text-[#aaa]">478-point mesh · measured</span>
        </div>
        <span className="pst-chip micro ml-auto shrink-0">
          <span className="pst-dot" />
          Deterministic
        </span>
      </div>

      <div className="pb-4 pt-2.5 text-center">
        <div className="micro text-lime">PSL score</div>
        <div className="mt-1">
          <span className="pst-cond text-[96px] leading-none text-lime sm:text-[128px]">
            {analysis.psl.toFixed(1)}
          </span>
          <span className="micro ml-1.5 text-[14px] text-paper">/ 8.0</span>
        </div>
        <p className="pst-cond mt-1 text-[20px] leading-none text-paper">{analysis.tier.label}</p>
        <p className="mt-1.5 text-[11.5px] leading-[1.7] tracking-[0.04em] text-[#ccc]">
          {analysis.tier.note}
        </p>
      </div>

      <ComparisonRow
        label="Overall"
        value={analysis.overallSubScore.toFixed(1)}
        suffix="/100"
        pct={overallPct}
        tone="paper"
      />
      <ComparisonRow
        label="PSL rating"
        value={analysis.psl.toFixed(1)}
        suffix="/8.0"
        pct={pslPct}
        tone="flare"
      />

      <div className="mt-3.5 grid grid-cols-2 border-t-[1.5px] border-[#333]">
        <div className="py-3.5">
          <span className="micro text-lime">Symmetry</span>
          <span className="pst-cond mt-0.5 block text-[36px] leading-none text-paper">
            {symmetry.toFixed(1)}
            <small className="micro ml-1"> %</small>
          </span>
        </div>
        <div className="border-l-[1.5px] border-[#333] py-3.5 pl-4">
          <span className="micro text-lime">IPD reference</span>
          <span className="pst-cond mt-0.5 block text-[36px] leading-none text-paper">
            {analysis.ipdPx.toFixed(0)}
            <small className="micro ml-1"> px</small>
          </span>
        </div>
      </div>

      <p className="mt-3 text-[9.5px] uppercase leading-[1.6] tracking-[0.14em] text-[#aaa]">
        4.0–4.5 average · 5.0–5.5 HTN · 6.0–6.5 Chadlite · 7.0+ Chad/Model
      </p>
    </section>
  );
}
