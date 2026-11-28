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
    <div className="card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-white">
          Method &amp; constants
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className={`h-4 w-4 text-[#86868B] transition-transform ${open ? 'rotate-180' : ''}`}
        >
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div className="border-t border-white/[0.07] p-5">
          <div className="space-y-3.5">
            {rows.map((row) => (
              <div key={row.label} className="grid grid-cols-[1fr_auto] gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#E4E4E7]">{row.label}</p>
                  <p className="mt-0.5 break-words font-mono text-[11px] leading-relaxed text-[#86868B]">
                    {row.formula}
                  </p>
                </div>
                <div className="shrink-0 text-right font-mono text-[11px] text-[#86868B]">
                  <p>w {row.weight}</p>
                  <p className="text-[#6E6E73]">σ {row.sigma}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2 border-t border-white/[0.07] pt-4 font-mono text-[11px] leading-relaxed text-[#86868B]">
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
            <p className="break-words text-[#6E6E73]">
              {PSL_ANCHORS.map(([x, y]) => `${x}→${y.toFixed(1)}`).join(' · ')}
            </p>
            <p className="pt-1 text-[#6E6E73]">
              All lengths are pixel distances normalized by interpupillary distance. Canthal tilt
              removes head roll using the subject&apos;s own pupil line.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
