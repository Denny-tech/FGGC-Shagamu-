import { useEffect, useState } from 'react';
import { loadTerms } from '../services/admin';
import { loadClasses } from '../services/people';
import { loadBroadsheet, saveHeadFields } from '../services/broadsheet';

const input = 'rounded border border-slate-400 p-2 w-full';
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export default function Broadsheet() {
  const [term, setTerm] = useState(null);
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [sheet, setSheet] = useState(null);
  const [status, setStatus] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([loadTerms(), loadClasses()]).then(([terms, cls]) => {
      setTerm(terms.find((t) => t.is_active) ?? false);
      setClasses(cls);
      setClassId(cls[0]?.id ?? '');
    }).catch((e) => setError(e.message));
  }, []);

  const refresh = () => loadBroadsheet(classId, term.id).then(setSheet).catch((e) => setError(e.message));
  useEffect(() => { if (term && classId) { setSheet(null); refresh(); } }, [term, classId]);

  if (error) return <p role="alert" className="p-4 text-red-700">{error}</p>;
  if (term === null) return <p className="p-4">Loading…</p>;
  if (term === false) return <p className="p-4">There is no active term yet.</p>;

  const byKey = sheet && Object.fromEntries(sheet.scores.map((s) => [`${s.student_id}:${s.subject_id}`, s]));
  const complete = (s) => s && s.ca_score != null && s.exam_score != null;
  const missing = sheet ? sheet.pupils.reduce((n, p) => n + sheet.subjects.filter((s) => !complete(byKey[`${p.student_id}:${s.id}`])).length, 0) : 0;

  function exportCsv() {
    const head = ['Pupil', 'Admission no.', ...sheet.subjects.map((s) => s.name), 'Average %', 'Position', 'Promoted to', 'Head teacher comment'];
    const rows = sheet.pupils.map((p) => [p.full_name, p.admission_number,
      ...sheet.subjects.map((s) => byKey[`${p.student_id}:${s.id}`]?.total_score ?? ''),
      p.overall_percentage, p.class_position, p.promoted_to, p.head_teacher_comment]);
    const blob = new Blob([[head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob),
      download: `broadsheet-${classes.find((c) => c.id === classId)?.name}-${term.term_name}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function saveField(p, field, value) {
    const v = value.trim() || null;
    if (v === (p[field] ?? null)) return;
    setStatus((s) => ({ ...s, [p.id]: 'Saving…' }));
    try {
      await saveHeadFields(p.id, { [field]: v });
      setSheet((sh) => ({ ...sh, pupils: sh.pupils.map((x) => x.id === p.id ? { ...x, [field]: v } : x) }));
      setStatus((s) => ({ ...s, [p.id]: 'Saved' }));
    } catch (e) { setStatus((s) => ({ ...s, [p.id]: `Not saved: ${e.message}` })); }
  }

  return (
    <main className="mx-auto max-w-5xl p-3 text-slate-900">
      <h1 className="mb-1 text-xl font-bold">Broadsheet</h1>
      <p className="mb-3 text-slate-600">{term.term_name}, {term.session_year}</p>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <select className="rounded border border-slate-400 p-2" value={classId} onChange={(e) => setClassId(e.target.value)} aria-label="Class">
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {sheet && <button className="underline" onClick={exportCsv}>Download CSV</button>}
        {sheet && <span className={missing ? 'text-red-700' : 'text-emerald-800'}>
          {missing ? `${missing} subject result${missing > 1 ? 's' : ''} still missing. Publishing is blocked until they are in.` : 'All results are in.'}</span>}
      </div>

      {!sheet ? <p>Loading…</p> : !sheet.pupils.length ? <p>No pupils in this class this term.</p> : (
        <>
          <div className="mb-4 overflow-x-auto border border-slate-400">
            <table className="border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className="sticky left-0 min-w-40 bg-slate-100 p-2 text-left">Pupil</th>
                  {sheet.subjects.map((s) => <th key={s.id} className="min-w-20 border border-slate-300 p-1 font-medium">{s.name}</th>)}
                  <th className="border border-slate-300 p-1">Average %</th>
                  <th className="border border-slate-300 p-1">Position</th>
                </tr>
              </thead>
              <tbody>
                {sheet.pupils.map((p) => (
                  <tr key={p.id}>
                    <th scope="row" className="sticky left-0 border border-slate-300 bg-white p-2 text-left font-medium">{p.full_name}</th>
                    {sheet.subjects.map((s) => {
                      const sc = byKey[`${p.student_id}:${s.id}`];
                      return (
                        <td key={s.id} title={complete(sc) ? '' : 'Score missing'}
                          className={`border border-slate-300 p-2 text-center tabular-nums ${complete(sc) ? '' : 'bg-red-100 text-red-800'}`}>
                          {sc?.total_score ?? '–'}{sc && !complete(sc) && '!'}
                        </td>
                      );
                    })}
                    <td className="border border-slate-300 p-2 text-center font-semibold tabular-nums">{p.overall_percentage ?? '–'}</td>
                    <td className="border border-slate-300 p-2 text-center font-semibold">{p.class_position ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 className="mb-2 font-semibold">Head teacher’s comment and promotion</h2>
          <datalist id="promo">{classes.map((c) => <option key={c.id} value={c.name} />)}<option value="Repeat" /></datalist>
          {sheet.pupils.map((p) => (
            <div key={p.id} className="mb-3 grid gap-2 rounded-lg border border-slate-300 bg-white p-3 sm:grid-cols-3">
              <b className="sm:col-span-3">{p.full_name} <small className="font-normal text-slate-600">{status[p.id]}</small></b>
              <label className="text-sm">Promoted to
                <input list="promo" className={input} defaultValue={p.promoted_to ?? ''} onBlur={(e) => saveField(p, 'promoted_to', e.target.value)} />
              </label>
              <label className="text-sm sm:col-span-2">Head teacher’s comment
                <input className={input} defaultValue={p.head_teacher_comment ?? ''} onBlur={(e) => saveField(p, 'head_teacher_comment', e.target.value)} />
              </label>
            </div>
          ))}
        </>
      )}
    </main>
  );
}
