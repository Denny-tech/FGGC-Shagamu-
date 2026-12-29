// Shared building blocks that match the Figma designs.
export const TONES = {
  green: { bg: '#DDF3E6', fg: '#0F3D2E' },
  blue: { bg: '#DCEBFA', fg: '#1F5F99' },
  gold: { bg: '#FFF0C7', fg: '#A8660B' },
  rose: { bg: '#FBE0E4', fg: '#B42318' },
};

const PATHS = {
  home: <path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />,
  result: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.5.6 4 2.2 4 5" /></>,
  book: <><path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" /><path d="M8 8h7M8 12h5" /></>,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  chart: <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />,
  check: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 12l2 2 4-4" /></>,
  cap: <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></>,
  teach: <><circle cx="12" cy="7" r="3.5" /><path d="M5 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5" /><path d="M9 17h6" /></>,
  sliders: <><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
};

export function Icon({ name, size = 20, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">{PATHS[name]}</svg>
  );
}

export function Tile({ icon, tone = 'green', size = 48 }) {
  const t = TONES[tone];
  return (
    <span className="grid shrink-0 place-items-center" style={{ width: size, height: size, borderRadius: size * 0.3, background: t.bg, color: t.fg }}>
      <Icon name={icon} size={Math.round(size * 0.5)} />
    </span>
  );
}

// Green ring of dots: shown while data loads, so people know something is happening
export function Spinner({ label = 'Loading\u2026' }) {
  return (
    <div role="status" className="grid min-h-[40vh] place-items-center">
      <div className="text-center">
        <div className="relative mx-auto h-14 w-14">
          {[...Array(8)].map((_, i) => (
            <i key={i} className="dotspin" style={{ transform: `rotate(${i * 45}deg) translateY(-22px)`, animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
        <p className="mt-3 text-sm text-stone-600">{label}</p>
      </div>
    </div>
  );
}

export function Bar({ pct, tone = 'green', accent = false }) {
  return (
    <div className="h-3 flex-1 overflow-hidden rounded-full" style={{ background: TONES[tone].bg }}>
      <div className="h-full rounded-full transition-all" style={{ width: `${pct > 0 ? Math.max(3, pct) : 0}%`, background: accent ? '#F2C14E' : '#1F6B4F' }} />
    </div>
  );
}

export function Banner({ eyebrow, title, sub, pill }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A2A20] to-[#1F6B4F] p-6 text-[#FBF6E9] md:p-10">
      <i className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#F2C14E]/15" />
      <i className="pointer-events-none absolute bottom-[-60px] right-40 h-36 w-36 rounded-full bg-[#F2C14E]/10" />
      <div className="relative flex flex-wrap items-center gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-[#F2C14E]">{eyebrow}</p>
          <h1 className="text-3xl font-extrabold md:text-5xl">{title}</h1>
          <p className="mt-1 opacity-80">{sub}</p>
        </div>
        {pill && (
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F2C14E] px-4 py-2 text-sm font-bold text-[#0A2A20] md:ml-auto">
            <i className="h-2.5 w-2.5 rounded-full bg-[#0A2A20]" />{pill}
          </span>
        )}
      </div>
    </section>
  );
}

export function StatCard({ icon, tone, label, value, hint }) {
  return (
    <div className="flex items-center gap-4 rounded-[18px] border border-stone-300 bg-white p-5">
      <Tile icon={icon} tone={tone} size={52} />
      <div className="min-w-0">
        <p className="text-sm font-medium text-stone-600">{label}</p>
        <p className="text-2xl font-extrabold">{value}</p>
        {hint && <p className="text-xs text-stone-600">{hint}</p>}
      </div>
    </div>
  );
}

export function FeatureCard({ n, icon, tone, title, desc, onClick }) {
  return (
    <button onClick={onClick}
      className="flex flex-col gap-3 rounded-[20px] border border-stone-300 bg-white p-6 text-left transition duration-200 hover:scale-[1.02] hover:shadow-[0_0_0_2px_#F2C14E,0_12px_32px_rgba(242,193,78,.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F6B4F] active:scale-[1.03]">
      <span className="flex w-full items-center">
        <Tile icon={icon} tone={tone} size={56} />
        <span className="ml-auto text-sm font-bold text-stone-400">0{n}</span>
      </span>
      <span className="text-xl font-bold text-[#0F3D2E]">{title}</span>
      <span className="text-[15px] text-stone-600">{desc}</span>
      <span className="text-sm font-bold text-[#A8660B]">Open {'\u2192'}</span>
    </button>
  );
}

export function Panel({ title, sub, children }) {
  return (
    <section className="rounded-[20px] border border-stone-300 bg-white p-6 md:p-7">
      <h2 className="text-xl font-bold text-[#0F3D2E]">{title}</h2>
      {sub && <p className="mb-4 text-sm text-stone-600">{sub}</p>}
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

export function ProgressRow({ label, pct, right, tone, accent }) {
  return (
    <div className="flex items-center gap-4">
      <span className="w-40 shrink-0 text-[15px] font-medium sm:w-52">{label}</span>
      <Bar pct={pct} tone={tone} accent={accent} />
      <span className="w-16 shrink-0 text-right text-sm font-semibold">{right}</span>
    </div>
  );
}

export const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
