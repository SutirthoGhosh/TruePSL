import { useMemo, useState } from 'react';
import { METRIC_SPECS, PSL_ANCHORS } from '../utils/pslMath';

/** Transparent disclosure of every constant the engine uses. */
export function Methodology() {
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
      METRIC_SPECS.map((spec) => ({
        label: spec.label,
        formula: spec.formula,
        weight: `${(spec.weight * 100).toFixed(0)}%`,
        sigma: spec.sigma,
      })),
    [],
  );

  return (
    <div className="pst-card">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <span className="pst-cond text-[26px] leading-none text-paper">Method &amp; constants</span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={`h-4 w-4 shrink-0 text-lime transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div className="mt-3.5 border-t-[1.5px] border-[#333] pt-4">
          <div className="space-y-3.5">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[1fr_auto] gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-paper">{row.label}</p>
                  <p className="micro mt-1 break-words leading-[1.7] tracking-[0.06em] text-[#aaa]">
                    {row.formula}
                  </p>
                </div>
                <div className="micro shrink-0 text-right text-lime">
                  <p>w {row.weight}</p>
                  <p className="text-[#aaa]">σ {row.sigma}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 border-t-[1.5px] border-[#333] pt-4 text-[11px] leading-[1.7] text-[#aaa]">
            <p>
              inside the ideal range: sub-score = 100 − 14 · (Δ / half-width)², peaking at 100 only
              at the range centre and 86 at its edges.
            </p>
            <p>
              outside the ideal range: sub-score = 86 · exp(−d² / 2σ²), where d = distance outside
              the range.
            </p>
            <p>
              overall = exp(Σ(weight × ln max(sub-score, 20)) / Σ(weight)) — a weighted geometric
              mean, so one weak ratio drags the score → mapped to the PSL scale:
            </p>
            <p className="break-words text-[#ccc]">
              {PSL_ANCHORS.map(([x, y]) => `${x}→${y.toFixed(1)}`).join(' · ')}
            </p>
            <p className="pt-1 text-[#ccc]">
              All lengths are pixel distances normalized by interpupillary distance. Canthal tilt
              removes head roll using the subject&apos;s own pupil line.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
