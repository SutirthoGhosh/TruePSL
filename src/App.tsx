import { useState } from 'react';
import { AnalyzeView } from './components/AnalyzeView';
import { CompareView } from './components/CompareView';

type Tab = 'analyze' | 'compare';

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: 'analyze', label: 'Analyze', hint: 'Single portrait' },
  { id: 'compare', label: 'Compare', hint: 'A / B delta' },
];

function TabIcon({ id, active }: { id: Tab; active: boolean }) {
  const stroke = active ? '#22C55E' : '#71717A';
  if (id === 'analyze') {
    return (
      <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" aria-hidden="true">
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
    <svg viewBox="0 0 24 24" className="h-[21px] w-[21px]" fill="none" aria-hidden="true">
      <rect x="3.5" y="4.5" width="7" height="15" rx="2" stroke={stroke} strokeWidth="1.5" />
      <rect x="13.5" y="4.5" width="7" height="15" rx="2" stroke={stroke} strokeWidth="1.5" />
      <path d="M6 9h2M16 9h2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>('analyze');

  return (
    <div className="min-h-screen pb-24">
      <div className="mx-auto w-full max-w-[440px] px-4">
        <header className="sticky top-0 z-30 -mx-4 mb-4 border-b border-white/[0.06] bg-black/70 px-4 py-3 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#16161A] ring-1 ring-white/10">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-accent" fill="none" aria-hidden="true">
                <path d="M3 8V5h3M21 8V5h-3M3 16v3h3M21 16v3h-3" stroke="currentColor" strokeWidth="1.6" />
                <path d="M8.5 12h7M12 8.5v7" stroke="currentColor" strokeWidth="1" opacity="0.5" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-[15px] font-semibold leading-tight tracking-tight text-white">
                True<span className="text-accent">PSL</span>
              </h1>
              <p className="text-[9px] font-medium uppercase tracking-label text-zinc-500">
                Facial geometry
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="chip chip-accent">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                On-device
              </span>
            </div>
          </div>
        </header>

        <main key={tab} className="animate-fade">
          {tab === 'analyze' ? <AnalyzeView /> : <CompareView />}
        </main>

        <p className="mt-6 px-1 text-center text-[10px] leading-relaxed text-zinc-600">
          Geometric self-assessment only — not medical, psychological or diagnostic advice.
        </p>

        <p className="mt-2 px-1 text-center text-[10px] text-zinc-600">
          made by{' '}
          <a
            href="https://github.com/SutirthoGhosh"
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-zinc-400 underline decoration-white/20 underline-offset-2 transition-colors hover:text-accent"
          >
            Sutirtho Ghosh
          </a>
        </p>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-black/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[440px] items-stretch px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2">
          {TABS.map((entry) => {
            const active = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setTab(entry.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5 transition-colors"
              >
                <TabIcon id={entry.id} active={active} />
                <span
                  className={[
                    'text-[10px] font-medium tracking-[0.1em] uppercase transition-colors',
                    active ? 'text-white' : 'text-zinc-500',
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
