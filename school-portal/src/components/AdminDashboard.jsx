import { useEffect, useState } from 'react';
import * as api from '../services/admin';
import { HoldButton, Switch } from './ui/controls';

const card = 'rounded-lg border border-slate-300 bg-white p-4 mb-4';
const input = 'rounded border border-slate-400 p-2';
const btn = 'rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50';

export default function AdminDashboard() {
  const [msg, setMsg] = useState('');
  const run = async (fn) => {
    try { setMsg(''); return await fn(); } catch (e) { setMsg(e.message); }
  };
  return (
    <main className="mx-auto max-w-3xl p-3 text-slate-900">
      <h1 className="mb-3 text-xl font-bold">Admin</h1>
      {msg && <p role="alert" className="mb-3 rounded bg-red-100 p-3 text-red-800">{msg}</p>}
      <TermCard run={run} />
      <ClassSubjectsCard run={run} />
    </main>
  );
}

const TOGGLES = [
  ['teacher_claim_window_open', 'Teacher claim window', 'Teachers can claim classes and subjects'],
  ['results_published', 'Publish term results', 'Pupils and parents can see results'],
  ['show_class_position', 'Show class position', 'Position appears on report sheets'],
];

function TermCard({ run }) {
  const [terms, setTerms] = useState([]);
  const [draft, setDraft] = useState({ term_name: 'First Term', session_year: '' });
  const reload = () => run(async () => setTerms(await api.loadTerms()));
  useEffect(() => { reload(); }, []);
  const active = terms.find((t) => t.is_active);
  const patch = (id, p) => run(async () => { await api.updateTerm(id, p); await reload(); });

  return (
    <section className={card}>
      <h2 className="mb-2 font-semibold">Term settings</h2>
      {active ? (
        <>
          <p className="mb-3">Active: <b>{active.term_name}, {active.session_year}</b></p>
          <div className="mb-3 grid gap-3 sm:grid-cols-3">
            {[['term_ending_date', 'Term ending'], ['next_term_begins', 'Next term begins'], ['next_term_ends', 'Next term ends']]
              .map(([k, label]) => (
                <label key={k} className="text-sm">{label}
                  <input type="date" className={`${input} w-full`} defaultValue={active[k] ?? ''}
                    onBlur={(e) => e.target.value !== (active[k] ?? '') && patch(active.id, { [k]: e.target.value || null })} />
                </label>
              ))}
          </div>
          {TOGGLES.map(([k, label, hint]) => (
            <div key={k} className="flex items-center justify-between gap-3 border-t border-slate-200 py-3">
              <span>{label}<br /><small className="text-slate-600">{hint}</small></span>
              {k === 'results_published' && !active[k]
                ? <HoldButton onConfirm={() => patch(active.id, { [k]: true })}>Publish results</HoldButton>
                : <Switch checked={active[k]} label={label} onChange={(v) => patch(active.id, { [k]: v })} />}
            </div>
          ))}
        </>
      ) : <p className="mb-3">No active term. Create one below, then make it active.</p>}

      <h3 className="mt-4 mb-2 font-medium">New term</h3>
      <div className="flex flex-wrap gap-2">
        <select className={input} value={draft.term_name} onChange={(e) => setDraft({ ...draft, term_name: e.target.value })}>
          {['First Term', 'Second Term', 'Third Term'].map((n) => <option key={n}>{n}</option>)}
        </select>
        <input className={input} placeholder="Session, e.g. 2026/2027" value={draft.session_year}
          onChange={(e) => setDraft({ ...draft, session_year: e.target.value })} />
        <button className={btn} disabled={!/^\d{4}\/\d{4}$/.test(draft.session_year)}
          onClick={() => run(async () => { await api.createTerm(draft); await reload(); })}>Create</button>
        {draft.session_year && !/^\d{4}\/\d{4}$/.test(draft.session_year) && <small className="basis-full text-slate-600">Write the session like 2026/2027</small>}
      </div>
      {terms.filter((t) => !t.is_active).map((t) => (
        <p key={t.id} className="mt-2 flex items-center gap-2">
          {t.term_name}, {t.session_year}
          <button className="underline" onClick={() => {
            if (window.confirm('Make this the active term? Class changes for pupils should be done first.'))
              run(async () => { await api.activateTerm(t.id); await reload(); });
          }}>Make active</button>
        </p>
      ))}
    </section>
  );
}

function ClassSubjectsCard({ run }) {
  const [setup, setSetup] = useState(null);
  const [classId, setClassId] = useState('');
  const reload = () => run(async () => {
    const s = await api.loadClassSetup();
    setSetup(s);
    setClassId((c) => c || s.classes[0]?.id || '');
  });
  useEffect(() => { reload(); }, []);
  if (!setup) return <section className={card}>Loading classes…</section>;
  const on = new Set(setup.links.filter((l) => l.class_id === classId).map((l) => l.subject_id));

  return (
    <section className={card}>
      <h2 className="mb-1 font-semibold">Subjects each class offers</h2>
      <p className="mb-3 text-sm text-slate-600">Tick only subjects the class takes. Every ticked subject needs scores before results can be published.</p>
      <select className={`${input} mb-3`} value={classId} onChange={(e) => setClassId(e.target.value)}>
        {setup.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <div className="grid gap-1 sm:grid-cols-2">
        {setup.subjects.map((s) => (
          <label key={s.id} className="flex items-center gap-2 py-1">
            <input type="checkbox" className="h-5 w-5" checked={on.has(s.id)}
              onChange={(e) => run(async () => {
                await (e.target.checked ? api.addClassSubject(classId, s.id) : api.removeClassSubject(classId, s.id));
                await reload();
              })} />
            {s.name}
          </label>
        ))}
      </div>
    </section>
  );
}
