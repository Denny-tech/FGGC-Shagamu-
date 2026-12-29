import { useEffect, useState } from 'react';
import * as api from '../services/people';
import { generatePassphrase } from '../lib/passphrase';

const box = 'rounded-lg border border-slate-300 bg-white p-4 mb-4';
const field = 'rounded border border-slate-400 p-2 w-full';

// Same rule as the database: first and middle name initials
const initialsOf = (name) => {
  const p = name.trim().split(/\s+/);
  if (p.length < 2) return '';
  return (p.length >= 3 ? p[1][0] + p[2][0] : p[0][0] + p[1][0]).toUpperCase();
};

export default function PeopleManager() {
  const [tab, setTab] = useState('teacher');
  const [classes, setClasses] = useState([]);
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(form.password ?? ''); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const reload = async (t = tab) => {
    try { setRows(t === 'teacher' ? await api.loadTeachers() : await api.loadPupils()); }
    catch (e) { setMsg({ type: 'error', text: e.message }); }
  };
  useEffect(() => { api.loadClasses().then(setClasses).catch((e) => setMsg({ type: 'error', text: e.message })); }, []);
  useEffect(() => { setForm({}); setMsg({ type: '', text: '' }); reload(tab); }, [tab]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createPerson({ ...form, role: tab });
      setMsg({ type: 'ok', text: `${form.full_name} added. Give them the password you set.` });
      setForm({});
      await reload();
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
    setBusy(false);
  }

  return (
    <main className="mx-auto max-w-3xl p-3 text-slate-900">
      <h1 className="mb-3 text-xl font-bold">Teachers and pupils</h1>
      <div className="mb-3 flex gap-2">
        {[['teacher', 'Teachers'], ['student', 'Pupils']].map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`rounded px-4 py-2 ${tab === k ? 'bg-slate-900 text-white' : 'border border-slate-400'}`}>{label}</button>
        ))}
      </div>

      <form onSubmit={submit} className={`${box} grid gap-3 sm:grid-cols-2`}>
        <label className="sm:col-span-2 text-sm">Full name (Surname FirstName MiddleName)
          <input required className={field} value={form.full_name ?? ''} onChange={set('full_name')} />
          {tab === 'teacher' && initialsOf(form.full_name ?? '') &&
            <small className="text-slate-600">Signature initials on report sheets: {initialsOf(form.full_name)}</small>}
        </label>
        {tab === 'student' && (
          <>
            <label className="text-sm">Admission number
              <input required className={field} value={form.admission_number ?? ''} onChange={set('admission_number')} />
            </label>
            <label className="text-sm">Class
              <select required className={field} value={form.class_id ?? ''} onChange={set('class_id')}>
                <option value="">Choose…</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          </>
        )}
        <label className="text-sm">Email {tab === 'student' && '(optional)'}
          <input type="email" required={tab === 'teacher'} className={field} value={form.email ?? ''} onChange={set('email')} />
        </label>
        <div className="text-sm">Starting password (8+ characters)
          <div className="flex gap-2">
            <input required minLength={8} className={field} value={form.password ?? ''} onChange={set('password')} />
            <button type="button" className="whitespace-nowrap rounded border border-slate-400 px-3 hover:shadow-[0_0_14px_rgba(242,193,78,.55)]"
              onClick={() => setForm({ ...form, password: generatePassphrase() })}>Generate</button>
            <button type="button" disabled={!form.password} className="whitespace-nowrap rounded border border-slate-400 px-3 disabled:opacity-50" onClick={copy}>{copied ? 'Copied \u2713' : 'Copy'}</button>
          </div>
        </div>
        <button disabled={busy} className="rounded bg-slate-900 px-4 py-2 text-white disabled:opacity-50 sm:col-span-2">
          {busy ? 'Adding…' : `Add ${tab === 'teacher' ? 'teacher' : 'pupil'}`}
        </button>
        {tab === 'student' && <p className="sm:col-span-2 text-sm text-slate-600">
          With no email, the pupil signs in using a login made from their admission number: {form.admission_number
            ? `${form.admission_number.toLowerCase().replace(/[^a-z0-9]/g, '')}@pupils.example.com` : 'shown here once you type it'}.
        </p>}
      </form>

      {msg.text && <p role={msg.type === 'error' ? 'alert' : 'status'}
        className={`mb-3 rounded p-3 ${msg.type === 'error' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-900'}`}>{msg.text}</p>}

      <section className={box}>
        <h2 className="mb-2 font-semibold">{tab === 'teacher' ? 'Teachers' : 'Pupils'} ({rows.length})</h2>
        {rows.map((r) => tab === 'teacher' ? (
          <p key={r.id} className="border-t border-slate-200 py-2">{r.full_name} <small className="text-slate-600">· {r.email} · {r.initials}</small></p>
        ) : (
          <p key={r.user_id} className="flex flex-wrap items-center gap-2 border-t border-slate-200 py-2">
            <span className="flex-1">{r.users.full_name} <small className="text-slate-600">· {r.admission_number}</small></span>
            <select className="rounded border border-slate-400 p-1" value={r.class_id} aria-label={`Class for ${r.users.full_name}`}
              onChange={async (e) => {
                try { await api.moveStudent(r.user_id, e.target.value); await reload(); }
                catch (err) { setMsg({ type: 'error', text: err.message }); }
              }}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </p>
        ))}
        {!rows.length && <p className="text-slate-600">{tab === 'teacher' ? 'No teachers yet. Add the first one in the form above.' : 'No pupils yet. Add the first one in the form above.'}</p>}
      </section>
    </main>
  );
}
