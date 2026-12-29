import { Icon } from './kit';
import { SCHOOL } from '../lib/schoolInfo';

const POINTS = [['result', 'Instant results and report sheets'], ['shield', 'Private and secure'], ['users', 'For pupils, teachers and the Admin']];

export default function AuthLayout({ head, blurb, children }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[5fr_6fr]">
      <aside className="relative hidden flex-col gap-5 overflow-hidden bg-gradient-to-br from-[#0A2A20] to-[#1F6B4F] p-14 text-[#FBF6E9] lg:flex">
        <i className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-[#F2C14E]/15" />
        <i className="pointer-events-none absolute -bottom-16 -left-10 h-64 w-64 rounded-full bg-[#F2C14E]/10" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#F2C14E] text-[#0A2A20]"><Icon name="cap" size={26} /></span>
          <b className="text-lg">{SCHOOL.name}</b>
        </div>
        <div className="relative mt-auto grid gap-4">
          <h2 className="max-w-md text-5xl font-extrabold">{head}</h2>
          <p className="max-w-md text-lg opacity-80">{blurb}</p>
          <ul className="mt-4 grid gap-3">
            {POINTS.map(([ic, t]) => (
              <li key={t} className="flex items-center gap-3 font-medium">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#1F6B4F] text-[#F2C14E]"><Icon name={ic} size={20} /></span>{t}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex flex-col bg-[#FBF6E9]">
        <header className="rounded-b-[32px] bg-gradient-to-br from-[#0A2A20] to-[#1F6B4F] px-6 pb-8 pt-12 text-[#FBF6E9] lg:hidden">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#F2C14E] text-[#0A2A20]"><Icon name="cap" size={20} /></span>
            <b>{SCHOOL.name}</b>
          </div>
          <h2 className="text-3xl font-extrabold">{head}</h2>
          <p className="mt-1 text-sm opacity-80">{blurb}</p>
        </header>
        <div className="flex flex-1 items-center justify-center p-6 lg:p-12"><div className="w-full max-w-md">{children}</div></div>
      </div>
    </main>
  );
}
