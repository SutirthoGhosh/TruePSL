import { useState } from 'react';
import type { MetricResult } from '../utils/pslMath';

type Props = { metrics: MetricResult[] };
export function AIExplainer({ metrics }: Props) {
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function explain() {
    setBusy(true); setError(''); setText(null);
    try {
      const res = await fetch('/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ metrics: metrics.map(m => ({ label: m.spec.label, value: m.formatted, context: m.spec.shortLabel })) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI service unavailable');
      setText(data.explanation);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not get an explanation.'); }
    finally { setBusy(false); }
  }
  return <section className="card p-5 sm:p-6">
    <div className="flex items-center justify-between gap-3"><div><h2 className="section-title">AI measurement explainer</h2><p className="mt-1 text-xs text-muted">Understand what the measurements mean and their limitations.</p></div><span className="chip">Optional AI</span></div>
    <p className="mt-3 text-sm leading-6 text-muted">When you choose to run this, only the displayed measurement names and values are sent to the configured AI provider. Your image is not sent. It won't rank or rate your appearance.</p>
    <button className="btn btn-accent mt-4 w-full py-3" onClick={explain} disabled={busy}>{busy ? 'Generating explanation…' : text ? 'Regenerate explanation' : 'Explain my measurements'}</button>
    {error && <p className="mt-3 text-sm text-amber-200">{error}</p>}
    {text && <div className="mt-4 rounded-2xl bg-white/[.04] p-4"><p className="whitespace-pre-wrap text-sm leading-6 text-[#D0D0D4]">{text}</p></div>}
  </section>;
}
