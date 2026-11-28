import { useState } from 'react';
import { AnalyzeView } from './components/AnalyzeView';
import { CompareView } from './components/CompareView';

type Tab = 'analyze' | 'compare';

const TABS: { id: Tab; label: string }[] = [
  { id: 'analyze', label: 'Analyze' },
  { id: 'compare', label: 'Compare' },
];

const STRIP_STATS: [string, string, string][] = [
  ['478', 'landmarks', 'MediaPipe Face Landmarker 3D'],
  ['5', 'core ratios', 'IPD-normalized, Gaussian scored'],
  ['0', 'uploads', 'Model and wasm served locally'],
];

function nextTab(current: Tab): Tab {
  const idx = TABS.findIndex((t) => t.id === current);
  return TABS[(idx + 1) % TABS.length].id;
}
function prevTab(current: Tab): Tab {
  const idx = TABS.findIndex((t) => t.id === current);
  return TABS[(idx - 1 + TABS.length) % TABS.length].id;
}

function TabIcon({ id, active }: { id: Tab; active: boolean }) {
  const stroke = active ? '#D7FF3E' : '#6E6E73';
  if (id === 'analyze') {
    return (
      <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" aria-hidden="true">
        <path
          d="M4 8V6a2 2 0 012-2h2M20 8V6a2 2 0 00-2-2h-2M4 16v2a2 2 0 002 2h2M20 16v2a2 2 0 01-2 2h-2"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="9" cy="11" r="1" fill={stroke} />
        <circle cx="15" cy="11" r="1" fill={stroke} />
        <path d="M9.5 14.5c1.5 1.1 3.5 1.1 5 0" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-[22px] w-[22px]" fill="none" aria-hidden="true">
      <rect x="3.5" y="4.5" width="7" height="15" rx="2" stroke={stroke} strokeWidth="1.5" />
      <rect x="13.5" y="4.5" width="7" height="15" rx="2" stroke={stroke} strokeWidth="1.5" />
      <path d="M6 9h2M16 9h2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('analyze');

  return (
    <div className="flex min-h-screen flex-col bg-coal">
      <div className="relative mx-auto flex w-full max-w-[935px] flex-1 flex-col overflow-hidden bg-coal shadow-[0_0_0_1px_#222]">
        <header className="relative z-40 flex flex-wrap items-center gap-x-3.5 gap-y-3 border-b-2 border-lime bg-coal px-5 py-3.5 sm:px-7 sm:py-4">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-[34px] w-[34px] -rotate-6 items-center justify-center bg-lime">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden="true">
                <path d="M3 8V5h3M21 8V5h-3M3 16v3h3M21 16v3h-3" stroke="#0B0B0B" strokeWidth="2" />
                <path d="M8.5 12h7M12 8.5v7" stroke="#0B0B0B" strokeWidth="1.4" />
              </svg>
            </div>
            <div>
              <p className="pst-cond text-[24px] leading-none tracking-[0.02em] text-paper">TruePSL</p>
              <p className="micro mt-1 text-lime">Facial geometry</p>
            </div>
          </div>

          <nav aria-label="Views" className="ml-9 hidden border-[1.5px] border-paper md:flex">
            {TABS.map((entry) => {
              const active = tab === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setTab(entry.id)}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'micro px-4 py-2 transition-colors duration-200',
                    active ? 'bg-paper text-coal' : 'text-paper hover:bg-lime hover:text-coal',
                  ].join(' ')}
                >
                  {entry.label}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setTab(prevTab(tab))}
              className="pst-btn micro hidden px-3.5 py-2 sm:inline-flex"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setTab(nextTab(tab))}
              className="pst-btn pst-btn-ac micro hidden px-3.5 py-2 sm:inline-flex"
            >
              Next
            </button>
            <span className="pst-chip micro hidden sm:inline-flex">
              <span className="pst-dot" />
              On-device
            </span>
            <a
              href="https://github.com/SutirthoGhosh"
              target="_blank"
              rel="noreferrer noopener"
              aria-label="GitHub profile"
              className="hidden h-8 w-8 items-center justify-center border-[1.5px] border-paper text-paper transition-colors hover:bg-lime hover:text-coal sm:flex"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.5 2.87 8.32 6.84 9.67.5.09.68-.22.68-.49v-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.28 2.75 1.05a9.3 9.3 0 015 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.1 10.1 0 0022 12.26C22 6.58 17.52 2 12 2z" />
              </svg>
            </a>
          </div>
        </header>

        <main key={tab} className="animate-fade relative flex-1">
          {tab === 'analyze' ? (
            <AnalyzeView />
          ) : (
            <div className="px-5 pb-28 pt-6 sm:px-8 md:pb-16 md:pt-10">
              <CompareView />
            </div>
          )}
        </main>

        <footer className="border-t-2 border-lime bg-coal px-5 pb-28 pt-8 sm:px-7 md:pb-10 lg:pb-10 lg:pl-[28px] lg:pr-[90px] lg:pt-[34px]">
          <p className="micro leading-[1.8] tracking-[0.06em] text-paper">
            Geometric self-assessment only — not medical, psychological or diagnostic advice.
          </p>
          <p className="micro mt-2 leading-[1.8] tracking-[0.06em] text-paper">
            made by{' '}
            <a
              href="https://github.com/SutirthoGhosh"
              target="_blank"
              rel="noreferrer noopener"
              className="text-lime underline underline-offset-2 transition-colors hover:text-flare"
            >
              Sutirtho Ghosh
            </a>
          </p>
        </footer>

        {/* Vertical lime ticker running down the right edge of the poster */}
        <aside
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 top-[68px] z-30 hidden w-[62px] overflow-hidden border-l-2 border-coal bg-lime lg:block"
        >
          <div className="pst-track">
            {[...STRIP_STATS, ...STRIP_STATS].map(([value, label, note], index) => (
              <div key={`${label}-${index}`} className="pst-sg">
                <span className="pst-sg-n pst-cond">{value}</span>
                <span className="pst-sg-l">{label}</span>
                <span className="pst-sg-d">{note}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      <nav
        aria-label="Views"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-lime bg-coal md:hidden"
      >
        <div className="mx-auto flex w-full items-stretch px-6 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5">
          {TABS.map((entry) => {
            const active = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setTab(entry.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-1 py-1.5"
              >
                <TabIcon id={entry.id} active={active} />
                <span
                  className={[
                    'micro transition-colors',
                    active ? 'text-lime' : 'text-[#6E6E73]',
                  ].join(' ')}
                >
                  {entry.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
