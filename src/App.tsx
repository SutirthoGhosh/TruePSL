import { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AnalyzeView } from './components/AnalyzeView';
import { CompareView } from './components/CompareView';

type Tab = 'analyze' | 'compare';

const TABS: { id: Tab; label: string }[] = [
  { id: 'analyze', label: 'Analyze' },
  { id: 'compare', label: 'Compare' },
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
  const stroke = active ? '#F5F5F7' : '#6E6E73';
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
    <div className="flex min-h-screen flex-col bg-black">
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-black/70 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 w-full max-w-content items-center gap-3 px-5 sm:h-16 sm:px-8">
          <div className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-white/[0.07] ring-1 ring-inset ring-white/10">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" aria-hidden="true">
                <path d="M3 8V5h3M21 8V5h-3M3 16v3h3M21 16v3h-3" stroke="currentColor" strokeWidth="1.6" />
                <path d="M8.5 12h7M12 8.5v7" stroke="currentColor" strokeWidth="1" opacity="0.45" />
              </svg>
            </div>
            <div className="leading-none">
              <p className="text-[16px] font-semibold tracking-[-0.01em] text-white">TruePSL</p>
              <p className="mt-[5px] text-[10.5px] font-medium tracking-[0.02em] text-[#6E6E73]">
                Facial geometry
              </p>
            </div>
          </div>

          <nav
            aria-label="Views"
            className="mx-auto hidden items-center gap-1 rounded-full bg-white/[0.06] p-1 md:flex"
          >
            {TABS.map((entry) => {
              const active = tab === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setTab(entry.id)}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors duration-200',
                    active ? 'bg-[#F5F5F7] text-black' : 'text-[#A1A1A6] hover:text-white',
                  ].join(' ')}
                >
                  {entry.label}
                </button>
              );
            })}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
            <button
              type="button"
              onClick={() => setTab(prevTab(tab))}
              className="btn px-3 py-1.5 text-[12px]"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setTab(nextTab(tab))}
              className="btn btn-accent px-3 py-1.5 text-[12px]"
            >
              Next
            </button>
            <span className="chip text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              On-device
            </span>
            <a
              href="https://github.com/SutirthoGhosh"
              target="_blank"
              rel="noreferrer noopener"
              aria-label="GitHub profile"
              className="hidden h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-[#A1A1A6] transition-colors hover:bg-white/[0.12] hover:text-white md:flex"
            >
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.5 2.87 8.32 6.84 9.67.5.09.68-.22.68-.49v-1.7c-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.62.07-.62 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.7 0 0 .84-.28 2.75 1.05a9.3 9.3 0 015 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.4.2 2.44.1 2.7.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.8-4.57 5.06.36.32.68.94.68 1.9v2.82c0 .27.18.59.69.49A10.1 10.1 0 0022 12.26C22 6.58 17.52 2 12 2z" />
              </svg>
            </a>
          </div>
        </div>
      </header>

      <main key={tab} className="animate-fade mx-auto w-full max-w-content flex-1 px-5 pb-28 pt-6 sm:px-8 md:pb-16 md:pt-10">
        {tab === 'analyze' ? <AnalyzeView /> : <CompareView />}
      </main>

      <footer className="mx-auto w-full max-w-content px-5 pb-28 text-center sm:px-8 md:pb-12">
        <p className="text-[12px] leading-relaxed text-[#6E6E73]">
          Geometric self-assessment only — not medical, psychological or diagnostic advice.
        </p>
        <p className="mt-2 text-[12px] text-[#6E6E73]">
          made by{' '}
          <a
            href="https://github.com/SutirthoGhosh"
            target="_blank"
            rel="noreferrer noopener"
            className="font-medium text-[#A1A1A6] underline decoration-white/20 underline-offset-2 transition-colors hover:text-white"
          >
            Sutirtho Ghosh
          </a>
        </p>
      </footer>

      <nav
        aria-label="Views"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-black/80 backdrop-blur-xl backdrop-saturate-150 md:hidden"
      >
        <div className="mx-auto flex w-full max-w-content items-stretch px-6 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5">
          {TABS.map((entry) => {
            const active = tab === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setTab(entry.id)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-1 flex-col items-center gap-1 rounded-2xl py-1.5"
              >
                <TabIcon id={entry.id} active={active} />
                <span
                  className={[
                    'text-[11px] font-medium transition-colors',
                    active ? 'text-white' : 'text-[#6E6E73]',
                  ].join(' ')}
                >
                  {entry.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      <Analytics />
    </div>
  );
}
