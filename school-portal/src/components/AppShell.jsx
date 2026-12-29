import { Icon } from './kit';
import { SCHOOL } from '../lib/schoolInfo';

const initials = (name = '') => name.split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
const ROLE_LABEL = { admin: 'Admin', teacher: 'Teacher', student: 'Pupil' };

// Sidebar on desktop, top bar and bottom tabs on phones
export default function AppShell({ role, name, nav, page, onPage, onSignOut, children }) {
  return (
    <div className="min-h-screen bg-[#FBF6E9] md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-1.5 bg-[#0A2A20] p-5 text-[#FBF6E9] md:flex print:hidden">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#F2C14E] text-[#0A2A20]"><Icon name="cap" size={26} /></span>
          <span><b className="block leading-tight">{SCHOOL.name}</b><small className="opacity-65">Result portal</small></span>
        </div>
        {nav.map(([label, icon], i) => (
          <button key={label} onClick={() => onPage(i)} aria-current={page === i ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-left text-[15px] transition ${page === i ? 'bg-[#F2C14E] font-bold text-[#0A2A20]' : 'font-medium hover:bg-white/10'}`}>
            <Icon name={icon} size={20} />{label}
          </button>
        ))}
        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-[#1F6B4F] p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F2C14E] text-sm font-bold text-[#0A2A20]">{initials(name)}</span>
          <span className="min-w-0"><b className="block truncate text-sm">{name}</b><small className="opacity-70">{ROLE_LABEL[role]}</small></span>
        </div>
        <button onClick={onSignOut} className="py-2 text-sm opacity-75 hover:opacity-100">Sign out</button>
      </aside>

      <header className="flex items-center gap-3 bg-[#0A2A20] px-4 py-3 text-[#FBF6E9] md:hidden print:hidden">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#F2C14E] text-[#0A2A20]"><Icon name="cap" size={20} /></span>
        <b className="mr-auto">{SCHOOL.name}</b>
        <button onClick={onSignOut} className="text-sm opacity-80">Sign out</button>
      </header>

      <div className="min-w-0 flex-1 p-4 pb-28 md:p-10 print:p-0">{children}</div>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-stone-300 bg-white px-2 py-2 md:hidden print:hidden" aria-label="Main">
        {nav.map(([label, icon], i) => (
          <button key={label} onClick={() => onPage(i)} aria-current={page === i ? 'page' : undefined}
            className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] ${page === i ? 'bg-[#DDF3E6] font-bold text-[#0F3D2E]' : 'font-medium text-stone-600'}`}>
            <Icon name={icon} size={22} />{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
