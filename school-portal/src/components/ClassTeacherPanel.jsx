import { useEffect, useState } from 'react';
import { loadPanel, savePupil, setSchoolOpened } from '../services/classTeacher';
import { TRAITS } from '../lib/reportFields';

const box = 'rounded-lg border border-slate-300 bg-white p-4 mb-3';
const TRAIT_COUNT = TRAITS.reduce((n, [, t]) => n + t.length, 0);

export default function ClassTeacherPanel({ teacherId }) {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [opened, setOpened] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = () => loadPanel(teacherId)
    .then((d) => { setData(d); setOpened(d.pupils?.[0]?.times_school_opened ?? ''); })
    .catch((e) => setMsg({ type: 'error', text: e.message }));
  useEffect(() => { load(); }, []);

  if (!data) return <p className="p-4">{msg.text || 'Loading…'}</p>;
  if (!data.term) return <p className="p-4">There is no active term yet.</p>;
  if (!data.room) return <p className="p-4">You are not a class teacher this term.</p>;
  const { term, room, pupils } = data;
  const locked = term.results_published;

  async function applyOpened() {
    try {
      await setSchoolOpened(term.id, room.class_id, Number(opened));
      setMsg({ type: 'ok', text: 'Saved for the whole class.' });
      await load();
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
  }

  return (
    <main className="mx-auto max-w-3xl p-3 text-slate-900">
      <h1 className="mb-3 text-xl font-bold">Class teacher: {room.name}</h1>
      {locked && <p className="mb-3 rounded bg-amber-100 p-3">Results are published, so these records are locked.</p>}
      <section className={`${box} flex flex-wrap items-end gap-2`}>
        <label className="text-sm">No. of times school opened (whole class)
          <input type="number" min="0" inputMode="numeric" disabled={locked} className="block w-32 rounded border border-slate-400 p-2"
            value={opened} onChange={(e) => setOpened(e.target.value)} />
        </label>
        <button disabled={locked || opened === ''} className="rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50" onClick={applyOpened}>Apply to all</button>
      </section>
      {msg.text && <p role={msg.type === 'error' ? 'alert' : 'status'}
        className={`mb-3 rounded p-3 ${msg.type === 'error' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-900'}`}>{msg.text}</p>}
      <p className="mb-2 text-sm text-slate-600">Ratings: 5 Excellent, 4 Very Good, 3 Good, 2 Fair, 1 Poor.</p>

      {pupils.map((p) => (
        <section key={p.id} className={box}>
          <button className="flex w-full items-center justify-between text-left" aria-expanded={open === p.id}
            onClick={() => setOpen(open === p.id ? null : p.id)}>
            <b>{p.full_name}</b>
            <small className="text-slate-600">{Object.keys(p.affective_psychomotor_ratings).length}/{TRAIT_COUNT} rated</small>
          </button>
          {open === p.id && <PupilForm key={p.id + (p.total_behavioral_score ?? '')} pupil={p} opened={p.times_school_opened} locked={locked}
            onSaved={(saved) => { setMsg({ type: 'ok', text: `${p.full_name} saved.` });
              setData({ ...data, pupils: pupils.map((x) => x.id === p.id ? { ...x, ...saved } : x) }); }}
            onError={(text) => setMsg({ type: 'error', text })} />}
        </section>
      ))}
      {!pupils.length && <p>No pupils are in this class this term.</p>}
    </main>
  );
}

function PupilForm({ pupil, opened, locked, onSaved, onError }) {
  const [present, setPresent] = useState(pupil.times_present ?? '');
  const [ratings, setRatings] = useState(pupil.affective_psychomotor_ratings);
  const [comment, setComment] = useState(pupil.class_teacher_comment ?? '');
  const [busy, setBusy] = useState(false);

  async function save() {
    if (opened != null && present !== '' && Number(present) > opened) return onError(`Times present cannot be more than ${opened}, the number of times school opened.`);
    setBusy(true);
    try {
      onSaved(await savePupil(pupil.id, {
        times_present: present === '' ? null : Number(present),
        affective_psychomotor_ratings: ratings,
        class_teacher_comment: comment.trim() || null,
      }));
    } catch (e) { onError(e.message); }
    setBusy(false);
  }

  return (
    <div className="mt-3 grid gap-3">
      <label className="text-sm">No. of times present {opened != null && `(out of ${opened})`}
        <input type="number" min="0" inputMode="numeric" disabled={locked} className="block w-32 rounded border border-slate-400 p-2"
          value={present} onChange={(e) => setPresent(e.target.value)} />
      </label>
      {TRAITS.map(([group, traits]) => (
        <fieldset key={group}>
          <legend className="mb-1 font-medium">{group}</legend>
          {traits.map((t) => (
            <div key={t} className="flex items-center justify-between gap-2 border-t border-slate-200 py-1">
              <span className="text-sm">{t}</span>
              <span className="flex gap-1" role="group" aria-label={t}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" disabled={locked} aria-pressed={ratings[t] === n}
                    className={`h-9 w-9 rounded border ${ratings[t] === n ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-400'}`}
                    onClick={() => setRatings({ ...ratings, [t]: n })}>{n}</button>
                ))}
              </span>
            </div>
          ))}
        </fieldset>
      ))}
      <label className="text-sm">Class teacher’s comment
        <textarea rows="3" disabled={locked} className="w-full rounded border border-slate-400 p-2" value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <button disabled={busy || locked} className="rounded bg-slate-900 p-3 text-white disabled:opacity-50" onClick={save}>
        {busy ? 'Saving…' : 'Save this pupil'}
      </button>
    </div>
  );
}
