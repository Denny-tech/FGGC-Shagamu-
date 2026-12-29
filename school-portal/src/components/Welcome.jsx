import { useEffect } from 'react';

// A short, warm moment after signing in, then straight on to the dashboard
export default function Welcome({ name, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 1500); return () => clearTimeout(t); }, [onDone]);
  const parts = name.trim().split(/\s+/);
  const first = parts[1] ?? parts[0];
  return (
    <main onClick={onDone} className="grid min-h-screen place-items-center p-4 text-center text-stone-900"
      style={{ background: 'linear-gradient(180deg,#bddff2 0%,#e6f0ea 45%,#f5e2b6 100%)' }}>
      <div>
        <svg viewBox="0 0 48 48" className="ui-check mx-auto h-16 w-16 text-emerald-900" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 25l9 9 19-21" /></svg>
        <h1 className="mt-4 text-2xl font-bold">Welcome back, {first}</h1>
      </div>
    </main>
  );
}
