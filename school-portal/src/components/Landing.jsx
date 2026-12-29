import { SCHOOL } from '../lib/schoolInfo';
import { Icon, Tile } from './kit';

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
const GLOW = 'transition duration-200 hover:scale-[1.03] hover:shadow-[0_0_0_2px_#F2C14E,0_10px_30px_rgba(242,193,78,.4)] active:scale-[1.05]';
const LOGINS = [
  ['student', 'Student login', 'user', 'green', 'See your term result and print your report sheet.'],
  ['teacher', 'Teacher login', 'teach', 'blue', 'Enter scores, attendance and comments for your classes.'],
  ['admin', 'Admin login', 'sliders', 'gold', 'Manage terms, classes, teachers and results.'],
];
const FEATURES = [
  ['chart', 'green', 'Instant totals and grades', 'Worked out as scores are entered.'],
  ['check', 'blue', 'Attendance and behaviour', 'Recorded by the class teacher.'],
  ['result', 'gold', 'Printable report sheets', 'Clean A4, ready to print.'],
  ['shield', 'rose', 'Safe for every role', 'Pupils, teachers and the Admin.'],
];
const LEVELS = [
  ['Nursery 1 and 2', 'rose', 'book', 'Add what children learn and do here.'],
  ['Kindergarten 1 and 2', 'gold', 'cap', 'Add subjects and activities here.'],
  ['Primary 1 to 6', 'green', 'chart', 'Add subjects, clubs and sports here.'],
];
const eyebrow = 'text-xs font-bold tracking-[0.15em] text-[#A8660B]';

function MiniReport() {
  return (
    <div className="-rotate-[4deg] rounded-3xl bg-white p-6 shadow-[0_24px_48px_rgba(0,0,0,.25)]">
      <div className="mb-4 flex items-center gap-3">
        <Tile icon="result" tone="green" size={40} />
        <div className="mr-auto"><b className="block text-[#0F3D2E]">Report Sheet</b><small className="text-stone-600">First Term 2026/2027</small></div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#F2C14E] font-extrabold text-[#0A2A20]">A</span>
      </div>
      {[['English', 90], ['Mathematics', 73], ['Social Studies', 72], ['History', 98]].map(([s, v]) => (
        <div key={s} className="mb-3 flex items-center gap-3 text-sm">
          <span className="w-28 font-medium">{s}</span>
          <span className="h-2.5 flex-1 rounded-full bg-[#DDF3E6]"><i className="block h-full rounded-full bg-[#1F6B4F]" style={{ width: `${v}%` }} /></span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#FBF6E9] text-stone-900">
      <header className="sticky top-0 z-20 flex items-center gap-3 bg-[#0A2A20] px-4 py-3 text-[#FBF6E9] md:gap-7 md:px-12 md:py-4">
        <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[#F2C14E] text-[#0A2A20]"><Icon name="cap" size={22} /></span>
        <b className="mr-auto text-[15px] md:text-lg">{SCHOOL.name}</b>
        {[['about', 'About'], ['academics', 'Academics'], ['contact', 'Contact']].map(([id, l]) => (
          <button key={id} className="hidden font-medium hover:underline md:block" onClick={() => go(id)}>{l}</button>
        ))}
        <button className={`rounded-[10px] bg-[#F2C14E] px-4 py-2 font-bold text-[#0A2A20] ${GLOW}`} onClick={() => go('portal')}>Portal login</button>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-[#0A2A20] to-[#1F6B4F] px-5 pb-12 pt-12 text-[#FBF6E9] md:px-24 md:pb-28 md:pt-24">
        <i className="pointer-events-none absolute -right-24 -top-32 h-[420px] w-[420px] rounded-full bg-[#F2C14E]/10" />
        <i className="pointer-events-none absolute bottom-[-80px] right-24 h-60 w-60 rounded-full bg-[#F2C14E]/10" />
        <div className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="grid gap-5">
            <span className="w-fit rounded-full bg-[#1F6B4F] px-3.5 py-2 text-[13px] font-semibold text-[#F2C14E]">Result portal</span>
            <h1 className="text-4xl font-extrabold leading-[1.05] md:text-6xl">Results, attendance and report sheets in one place</h1>
            <p className="max-w-xl text-lg opacity-80">{SCHOOL.tagline}</p>
            <div className="flex flex-wrap gap-3">
              <button className={`rounded-xl bg-[#F2C14E] px-7 py-4 text-base font-bold text-[#0A2A20] ${GLOW}`} onClick={() => go('portal')}>Go to the result portal {'\u2192'}</button>
              <button className={`rounded-xl border-[1.5px] border-[#FBF6E9] px-6 py-4 font-bold ${GLOW}`} onClick={() => go('about')}>About us {'\u2192'}</button>
            </div>
          </div>
          <div className="relative hidden lg:block"><MiniReport />
            <div className="absolute -bottom-6 -left-6 flex rotate-3 items-center gap-3 rounded-2xl bg-[#F2C14E] px-4 py-3 text-[#0A2A20]">
              <Icon name="cal" size={22} /><span><small className="block text-xs">Attendance</small><b>96.7% present</b></span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 px-5 py-10 sm:grid-cols-2 md:px-24 lg:grid-cols-4">
        {FEATURES.map(([ic, tone, t, d]) => (
          <div key={t} className="flex items-center gap-3.5"><Tile icon={ic} tone={tone} size={52} />
            <div><b className="block text-[#0F3D2E]">{t}</b><small className="text-stone-600">{d}</small></div></div>
        ))}
      </section>

      <section id="about" className="scroll-mt-16 px-5 py-16 md:px-24 lg:grid lg:grid-cols-[1fr_420px] lg:gap-16">
        <div className="grid content-start gap-4">
          <p className={eyebrow}>ABOUT US</p>
          <h2 className="text-3xl font-extrabold text-[#0F3D2E] md:text-5xl">Write your school{'\u2019'}s story here</h2>
          {SCHOOL.about.map((p) => <p key={p} className="max-w-[65ch] text-lg leading-relaxed">{p}</p>)}
        </div>
        <div className="relative mt-8 grid content-start gap-4 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0A2A20] to-[#1F6B4F] p-8 text-[#FBF6E9] lg:mt-0">
          <i className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-[#F2C14E]/15" />
          <span className="relative grid h-16 w-16 place-items-center rounded-[20px] bg-[#F2C14E] text-[#0A2A20]"><Icon name="cap" size={34} /></span>
          <b className="relative text-2xl">From the youngest to Primary 6</b>
          {['Nursery 1 and 2', 'Kindergarten 1 and 2', 'Primary 1 to 6'].map((s) => <span key={s} className="relative rounded-2xl bg-[#1F6B4F] px-4 py-3 font-semibold">{s}</span>)}
        </div>
      </section>

      <section id="academics" className="scroll-mt-16 px-5 pb-16 md:px-24">
        <p className={eyebrow}>ACADEMICS</p>
        <h2 className="mb-2 mt-2 text-3xl font-extrabold text-[#0F3D2E] md:text-5xl">Learning at every stage</h2>
        <p className="mb-6 max-w-[65ch] text-lg leading-relaxed">{SCHOOL.academics}</p>
        <div className="grid gap-5 md:grid-cols-3">
          {LEVELS.map(([t, tone, ic, d]) => (
            <div key={t} className="grid gap-3 rounded-3xl p-7" style={{ background: { rose: '#FBE0E4', gold: '#FFF0C7', green: '#DDF3E6' }[tone] }}>
              <span className="grid h-[52px] w-[52px] place-items-center rounded-2xl bg-white text-[#0F3D2E]"><Icon name={ic} size={26} /></span>
              <b className="text-2xl text-[#0F3D2E]">{t}</b><p className="text-[15px]">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="portal" className="scroll-mt-16 px-5 pb-16 md:px-24">
        <p className={eyebrow}>RESULT PORTAL</p>
        <h2 className="mb-6 mt-2 text-3xl font-extrabold text-[#0F3D2E] md:text-5xl">Choose how you want to sign in</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {LOGINS.map(([role, title, ic, tone, d]) => (
            <a key={role} href={`#/login/${role}`}
              className="grid gap-3 rounded-3xl border border-stone-300 bg-white p-8 transition duration-200 hover:scale-[1.02] hover:shadow-[0_0_0_2px_#F2C14E,0_12px_32px_rgba(242,193,78,.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F6B4F] active:scale-[1.03]">
              <Tile icon={ic} tone={tone} size={64} />
              <b className="text-2xl text-[#0F3D2E]">{title}</b>
              <span className="text-stone-600">{d}</span>
              <span className="font-bold text-[#A8660B]">Sign in {'\u2192'}</span>
            </a>
          ))}
        </div>
      </section>

      <section id="contact" className="scroll-mt-16 px-5 pb-16 md:px-24">
        <p className={eyebrow}>CONTACT</p>
        <h2 className="mb-6 mt-2 text-3xl font-extrabold text-[#0F3D2E] md:text-5xl">Get in touch</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['home', 'Address', 'address'], ['user', 'Phone', 'phone'], ['mail', 'Email', 'email'], ['cal', 'Office hours', 'hours']].map(([ic, l, k]) => (
            <div key={k} className="flex items-center gap-3.5 rounded-[18px] border border-stone-300 bg-white p-[18px]">
              <Tile icon={ic} tone="green" size={44} /><div><small className="block text-stone-600">{l}</small><b>{SCHOOL.contact[k]}</b></div>
            </div>
          ))}
        </div>
      </section>
      <footer className="bg-[#0A2A20] p-6 text-center text-sm text-[#FBF6E9]/70">{'\u00A9'} {new Date().getFullYear()} {SCHOOL.name}</footer>
    </div>
  );
}
