import { useState } from 'react';
import { track } from '@vercel/analytics/react';
import type { Analysis } from '../utils/pslMath';
import { buildLocalTips, type Tip } from '../utils/improveTips';

interface Props {
  analysis: Analysis;
}

type Source = 'ai' | 'local';

export function ImprovePanel({ analysis }: Props) {
  const [tips, setTips] = useState<Tip[] | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    const payload = {
      psl: Number(analysis.psl.toFixed(1)),
      tier: analysis.tier.label,
      metrics: analysis.metrics.map((m) => ({
        label: m.spec.label,
        formatted: m.formatted,
        idealLabel: m.idealLabel,
        subScore: m.subScore,
      })),
    };

    try {
      const response = await fetch('/api/improve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const data = await response.json();
      if (!Array.isArray(data.tips) || data.tips.length === 0) {
        throw new Error('No tips returned');
      }
      setTips(data.tips);
      setSource('ai');
      track('improve_ai');
    } catch {
      setTips(buildLocalTips(analysis));
      setSource('local');
      track('improve_local');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="section-title">Improve your look</p>
          <p className="mt-1 section-note">Tailored to your weakest ratios</p>
        </div>
        <span className="chip">{source === 'local' ? 'Offline' : 'AI'}</span>
      </div>

      {tips === null && (
        <>
          <p className="mt-3 text-[13px] leading-relaxed text-[#86868B]">
            Get a prioritised plan — skincare, grooming, hair, body and photo tips — generated from
            your measured geometry. No photo leaves your device; only the ratios are sent.
          </p>
          <button
            type="button"
            className="btn btn-accent mt-4 w-full py-3"
            onClick={generate}
            disabled={loading}
          >
            {loading ? 'Generating…' : 'Generate my plan'}
          </button>
          {error && <p className="mt-2 text-[12px] text-rose-300">{error}</p>}
        </>
      )}

      {tips !== null && (
        <div className="mt-4 space-y-3">
          {source === 'local' && (
            <p className="text-[11.5px] leading-relaxed text-[#6E6E73]">
              Showing the built-in offline plan (AI endpoint unavailable).
            </p>
          )}
          {tips.map((tip, index) => (
            <div key={`${tip.title}-${index}`} className="rounded-2xl bg-white/[0.04] p-4">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#A1A1A6]">
                  {tip.category}
                </span>
                <p className="text-[13.5px] font-semibold text-white">{tip.title}</p>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#C9C9CE]">{tip.body}</p>
            </div>
          ))}
          <button
            type="button"
            className="btn mt-1 w-full py-2.5 text-[12px]"
            onClick={() => {
              setTips(null);
              setSource(null);
            }}
          >
            Start over
          </button>
        </div>
      )}
    </section>
  );
}