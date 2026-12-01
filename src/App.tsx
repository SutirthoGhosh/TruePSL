import { useState } from 'react';
import { AnalyzeView } from './components/AnalyzeView';
import { CompareView } from './components/CompareView';

type Tab = 'analyze' | 'compare';
const TABS: { id: Tab; label: string }[] = [{ id: 'analyze', label: 'Explore' }, { id: 'compare', label: 'Compare' }];

function Brand() {
  return <a href="/" className="flex items-center gap-3 rounded-lg" aria-label="TruePSL home">
    <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/[0.045] text-accent">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none"><path d="M4 8V5h3M20 8V5h-3M4 16v3h3M20 16v3h-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/><circle cx="9" cy="11" r=".8" fill="currentColor"/><circle cx="15" cy="11" r=".8" fill="currentColor"/><path d="M9.5 15c1.5 1 3.5 1 5 0" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
    </span>
    <span><span className="block text-[15px] font-semibold tracking-tight text-white">TruePSL</span><span className="mt-1 block text-[10px] tracking-[.14em] text-muted">LANDMARK EXPLORER</span></span>
  </a>;
}

function PrivacyPage() {
  return <main className="mx-auto w-full max-w-content px-5 pb-20 pt-12 sm:px-8 sm:pt-16">
    <a href="/" className="text-sm text-accent transition hover:text-white">← Back to explorer</a>
    <div className="mt-8 max-w-3xl">
      <p className="eyebrow">TRANSPARENCY</p><h1 className="mt-3 text-4xl font-semibold tracking-tight text-white sm:text-5xl">Privacy, plainly stated.</h1>
      <p className="mt-4 text-base leading-7 text-muted">Last updated: December 1, 2026. TruePSL is a browser-based facial-landmark visualization project. This page describes what it does and what it does not do.</p>
    </div>
    <div className="mt-10 grid gap-4 sm:grid-cols-2">
      <article className="card p-5"><h2 className="section-title">Your photos</h2><p className="mt-2 text-sm leading-6 text-muted">Selected or captured photos are processed in your browser using MediaPipe. The current interface does not upload, store, or transmit your image. Clearing or refreshing the page clears the current session state.</p></article>
      <article className="card p-5"><h2 className="section-title">Measurements</h2><p className="mt-2 text-sm leading-6 text-muted">Landmarks and geometric measurements are computed locally. Measurements are computed locally. They are sent to an AI provider only when you explicitly request an AI explanation.</p></article>
      <article className="card p-5"><h2 className="section-title">Hosting & requests</h2><p className="mt-2 text-sm leading-6 text-muted">The site is hosted by Vercel. Requests to load the website and its static assets may be recorded in hosting infrastructure logs, subject to the host’s policies. MediaPipe model assets are fetched from this site when needed.</p></article>
      <article className="card p-5"><h2 className="section-title">External services</h2><p className="mt-2 text-sm leading-6 text-muted">AI explanations are optional. If you explicitly request one, only measurement names and values are sent to the configured AI provider; photos are never sent. The website host may collect basic request logs.</p></article>
      <article className="card p-5"><h2 className="section-title">Camera</h2><p className="mt-2 text-sm leading-6 text-muted">Camera use is optional and begins only after you choose camera capture and grant browser permission. The camera stream is used in-browser for capture and is not sent to TruePSL servers.</p></article>
      <article className="card p-5"><h2 className="section-title">Session data</h2><p className="mt-2 text-sm leading-6 text-muted">Images and detected points are kept in the active browser session only. This version does not provide an export or persistent save feature.</p></article>
    </div>
    <section className="card mt-5 p-5 sm:p-6"><h2 className="section-title">Important limitations</h2><p className="mt-2 text-sm leading-6 text-muted">This is an experimental visualization tool, not a medical or identity system. Measurements can be affected by image quality, lighting, lens distortion, expression, head pose, and model error. They are not an objective rating of beauty, health, identity, or personal worth. Avoid uploading images of other people without their permission.</p></section>
    <p className="mt-8 text-sm text-muted">Questions about the project <a className="text-accent underline underline-offset-4" href="https://github.com/SutirthoGhosh/TruePSL" target="_blank" rel="noreferrer">View the source on GitHub.</a></p>
  </main>;
}

function NotFoundPage() {
  return <main className="mx-auto flex min-h-[70vh] max-w-content items-center px-5 sm:px-8"><div className="max-w-xl"><p className="eyebrow">ERROR · 404</p><h1 className="mt-4 text-5xl font-semibold tracking-tight text-white">Lost in the coordinates.</h1><p className="mt-4 text-base leading-7 text-muted">That page doesn’t exist—or it may have moved. Let’s get you back to the explorer.</p><a className="btn btn-accent mt-7 inline-flex" href="/">Return home <span aria-hidden="true">↗</span></a></div></main>;
}

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/privacy' || path === '/privacy-policy') return <><header className="site-header"><div className="mx-auto flex h-16 max-w-content items-center justify-between px-5 sm:px-8"><Brand/><a href="/" className="btn px-3 py-2 text-xs">Home</a></div></header><PrivacyPage/><Footer/></>;
  if (path !== '/') return <><header className="site-header"><div className="mx-auto flex h-16 max-w-content items-center px-5 sm:px-8"><Brand/></div></header><NotFoundPage/><Footer/></>;
  return <HomeApp />;
}

function HomeApp() {
  const [tab, setTab] = useState<Tab>('analyze');
  return <div className="flex min-h-screen flex-col">
    <header className="site-header sticky top-0 z-40"><div className="mx-auto flex h-16 w-full max-w-content items-center gap-4 px-5 sm:px-8"><Brand/><nav aria-label="Main navigation" className="mx-auto hidden rounded-full border border-white/[.07] bg-white/[.035] p-1 md:flex">{TABS.map((t)=><button key={t.id} onClick={()=>setTab(t.id)} aria-current={tab===t.id?'page':undefined} className={`rounded-full px-4 py-2 text-[13px] transition ${tab===t.id?'bg-white text-black font-medium':'text-muted hover:text-white'}`}>{t.label}</button>)}</nav><a href="/privacy" className="ml-auto text-xs text-muted transition hover:text-white">Privacy</a></div></header>
    <main key={tab} className="animate-fade mx-auto w-full max-w-content flex-1 px-5 pb-28 pt-8 sm:px-8 sm:pt-12 md:pb-16">{tab==='analyze'?<AnalyzeView/>:<CompareView/>}</main>
    <Footer/>
    <nav aria-label="Main navigation" className="mobile-nav fixed inset-x-0 bottom-0 z-40 md:hidden"><div className="mx-auto flex max-w-content px-5 pb-[max(8px,env(safe-area-inset-bottom))] pt-2">{TABS.map(t=><button key={t.id} onClick={()=>setTab(t.id)} aria-current={tab===t.id?'page':undefined} className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs ${tab===t.id?'text-white':'text-muted'}`}><span className="h-1 w-1 rounded-full bg-accent" style={{opacity:tab===t.id?1:0}}/>{t.label}</button>)}</div></nav>
  </div>;
}
function Footer() {return <footer className="mx-auto w-full max-w-content px-5 pb-12 pt-5 sm:px-8"><div className="flex flex-col gap-3 border-t border-white/[.07] pt-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"><span>Experimental landmark visualization · measurements are not attractiveness scores.</span><div className="flex items-center gap-4"><a href="/privacy" className="transition hover:text-white">Privacy</a><a href="https://github.com/SutirthoGhosh/TruePSL" target="_blank" rel="noreferrer" className="transition hover:text-white">Source ↗</a></div></div></footer>}


