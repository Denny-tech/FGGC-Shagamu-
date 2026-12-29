import { useEffect, useRef, useState } from 'react';
import { loadTeaching, loadSheet, saveScore } from '../services/scores';

const MAX = { ca: 40, exam: 60 };
const BLOCKS = [
  { field: 'ca', label: 'C/A (max 40)', tint: 'bg-sky-100' },
  { field: 'exam', label: 'Exam (max 60)', tint: 'bg-amber-100' },
  { field: 'total', label: 'Total (auto)', tint: 'bg-emerald-100' },
];
const ok = (v, f) => v === '' || (Number(v) >= 0 && Number(v) <= MAX[f]);
const num = (v) => (v === '' ? null : Number(v));
const total = (c) => (c.ca === '' && c.exam === '' ? '–' : Number(c.ca) + Number(c.exam));
const EMPTY = { ca: '', exam: '' };

export default function TeacherMatrixGrid({ teacherId }) {
  const [data, setData] = useState(null);
  const [classId, setClassId] = useState('');
  const [unsaved, setUnsaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTeaching(teacherId)
      .then((d) => { setData(d); setClassId(d.classes[0]?.id ?? ''); })
      .catch((e) => setError(e.message));
  }, [teacherId]);

  if (error) return <p role="alert" className="p-4 text-red-700">Could not load your classes: {error}</p>;
  if (!data) return <p className="p-4">Loading your classes…</p>;
  const cls = data.classes.find((c) => c.id === classId);
  if (!cls) return <p className="p-4">No subjects to grade yet. Claim your subjects when the Admin opens the claim window.</p>;

  return (
    <section className="p-3 text-slate-900">
      <label className="flex items-center gap-2 font-semibold">
        Class
        <select className="rounded border border-slate-400 bg-white p-2" value={classId}
          disabled={unsaved} onChange={(e) => setClassId(e.target.value)}>
          {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <Sheet key={cls.id} cls={cls} term={data.term} onUnsaved={setUnsaved} />
    </section>
  );
}

function Sheet({ cls, term, onUnsaved }) {
  const [students, setStudents] = useState(null);
  const [cells, setCells] = useState({});
  const [status, setStatus] = useState({});
  const [error, setError] = useState('');
  const latest = useRef({});
  const timers = useRef({});
  const chains = useRef({});
  const locked = term.results_published;

  const mark = (key, s) => setStatus((all) => ({ ...all, [key]: s }));

  function save(key) {
    clearTimeout(timers.current[key]);
    delete timers.current[key];
    // Saves for one cell run in order, so an old value never overwrites a newer one
    chains.current[key] = (chains.current[key] ?? Promise.resolve()).then(async () => {
      const c = latest.current[key];
      if (!ok(c.ca, 'ca') || !ok(c.exam, 'exam')) return;
      const [student_id, subject_id] = key.split(':');
      mark(key, 'saving');
      try {
        await saveScore({ student_id, subject_id, class_id: cls.id, term_id: term.id,
          ca_score: num(c.ca), exam_score: num(c.exam) });
        mark(key, timers.current[key] ? 'pending' : 'saved');
        setError('');
      } catch (e) {
        mark(key, 'error');
        setError(e.message);
      }
    });
  }

  useEffect(() => {
    loadSheet(cls.id, term.id, cls.subjects.map((s) => s.id))
      .then(({ students, scores }) => {
        scores.forEach((s) => {
          latest.current[`${s.student_id}:${s.subject_id}`] =
            { ca: String(s.ca_score ?? ''), exam: String(s.exam_score ?? '') };
        });
        setCells({ ...latest.current });
        setStudents(students);
      })
      .catch((e) => setError(e.message));
    return () => Object.keys(timers.current).forEach(save);
  }, []);

  const states = Object.values(status);
  const busy = states.some((s) => s !== 'saved');
  useEffect(() => {
    onUnsaved(busy);
    const warn = (e) => { if (busy) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy, onUnsaved]);

  function change(key, field, value) {
    if (!/^\d{0,2}(\.\d{0,2})?$/.test(value) || value === '.') return;
    const next = { ...(latest.current[key] ?? EMPTY), [field]: value };
    latest.current[key] = next;
    setCells((all) => ({ ...all, [key]: next }));
    clearTimeout(timers.current[key]);
    delete timers.current[key];
    if (ok(next.ca, 'ca') && ok(next.exam, 'exam')) {
      mark(key, 'pending');
      timers.current[key] = setTimeout(() => save(key), 700);
    } else mark(key, 'invalid');
  }

  // Enter moves down the same column, like a spreadsheet
  function onKeyDown(e) {
    if (e.key !== 'Enter') return;
    const column = [...document.querySelectorAll(`[data-col="${e.target.dataset.col}"]`)];
    column[column.indexOf(e.target) + 1]?.focus();
  }

  if (!students) return <p className="py-4">{error || 'Loading scores…'}</p>;
  if (!students.length) return <p className="py-4">No pupils are enrolled in this class this term.</p>;

  const message = locked ? 'Results are published, so scores are locked.'
    : states.includes('invalid') ? 'Fix the scores in red. They are not saved.'
    : states.includes('error') ? `Not saved: ${error}`
    : busy ? 'Saving…' : states.length ? 'All changes saved' : 'Scores save as you type';

  return (
    <>
      <p role="status" className="my-3 text-sm">
        {message}
        {states.includes('error') && (
          <button className="ml-2 underline" onClick={() =>
            Object.keys(status).filter((k) => status[k] === 'error').forEach(save)}>Retry</button>
        )}
      </p>
      <div className="overflow-x-auto border border-slate-400">
        <table className="border-collapse text-sm">
          <thead>
            <tr>
              <th rowSpan={2} className="sticky left-0 z-10 min-w-40 bg-white p-2 text-left">Pupil</th>
              {BLOCKS.map((b) => (
                <th key={b.field} colSpan={cls.subjects.length} className={`border-l-2 border-slate-500 p-2 ${b.tint}`}>{b.label}</th>
              ))}
            </tr>
            <tr>
              {BLOCKS.map((b) => cls.subjects.map((s, i) => (
                <th key={b.field + s.id} className={`min-w-20 border border-slate-300 p-1 font-medium ${b.tint} ${i === 0 ? 'border-l-2 border-l-slate-500' : ''}`}>{s.name}</th>
              )))}
            </tr>
          </thead>
          <tbody>
            {students.map((p) => (
              <tr key={p.student_id}>
                <th scope="row" className="sticky left-0 border border-slate-300 bg-white p-2 text-left font-medium">{p.full_name}</th>
                {BLOCKS.map((b) => cls.subjects.map((s, i) => {
                  const key = `${p.student_id}:${s.id}`;
                  const c = cells[key] ?? EMPTY;
                  const edge = i === 0 ? 'border-l-2 border-l-slate-500' : '';
                  if (b.field === 'total') {
                    const valid = ok(c.ca, 'ca') && ok(c.exam, 'exam');
                    return <td key={b.field + s.id} className={`border border-slate-300 bg-emerald-50 p-2 text-center font-semibold tabular-nums ${edge}`}>{valid ? total(c) : '–'}</td>;
                  }
                  const bad = !ok(c[b.field], b.field);
                  return (
                    <td key={b.field + s.id} className={`border border-slate-300 p-0 ${edge}`}>
                      <input inputMode="decimal" data-col={b.field + s.id} value={c[b.field]} disabled={locked}
                        aria-label={`${p.full_name}, ${s.name}, ${b.label}`} aria-invalid={bad}
                        className={`h-11 w-full text-center tabular-nums focus:outline focus:outline-2 focus:outline-sky-600 ${bad || status[key] === 'error' ? 'bg-red-100 text-red-800' : 'bg-white'}`}
                        onChange={(e) => change(key, b.field, e.target.value)}
                        onBlur={() => timers.current[key] && save(key)}
                        onKeyDown={onKeyDown} />
                    </td>
                  );
                }))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
