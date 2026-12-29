import { useEffect, useState } from 'react';
import * as api from '../services/claims';

const box = 'rounded-lg border border-slate-300 bg-white p-4 mb-4';

export default function TeacherHome({ teacherId }) {
  const [state, setState] = useState(null);
  const [error, setError] = useState('');
  const reload = () => api.loadClaimState().then(setState).catch((e) => setError(e.message));
  useEffect(() => { reload(); }, []);

  async function act(fn) {
    setError('');
    try { await fn(); } catch (e) {
      // A taken class or subject comes back as a duplicate-key error
      setError(/duplicate|unique|already/i.test(e.message) ? 'Someone else has just claimed that. Please check the list.' : e.message);
    }
    await reload();
  }

  if (!state) return <p className="p-4">{error || 'Loading…'}</p>;
  if (!state.term) return <p className="p-4">There is no active term yet.</p>;

  const { term, offered, assignments, homerooms, names } = state;
  const className = (id) => offered.find((o) => o.class_id === id)?.classes.name ?? 'Class';
  const mine = assignments.filter((a) => a.teacher_id === teacherId);
  const myRoom = homerooms.find((h) => h.teacher_id === teacherId);
  const classes = [...new Map(offered.map((o) => [o.class_id, o.classes.name]))].sort((a, b) => a[1].localeCompare(b[1]));
  const open = term.teacher_claim_window_open && !term.results_published;

  const teaching = classes.map(([id, name]) => {
    const subs = mine.filter((a) => a.class_id === id)
      .map((a) => offered.find((o) => o.class_id === id && o.subject_id === a.subject_id)?.subjects.name).filter(Boolean).sort();
    return subs.length ? `${name}: ${subs.join(', ')}` : null;
  }).filter(Boolean);

  return (
    <main className="mx-auto max-w-3xl p-3 text-slate-900">
      <section className={box}>
        <p><b>Homeroom Class Assigned:</b> {myRoom ? className(myRoom.class_id) : 'None'}</p>
        <p className="mt-2"><b>Subject Teaching Assignments:</b></p>
        {teaching.length ? <ul className="list-disc pl-5">{teaching.map((t) => <li key={t}>{t}</li>)}</ul> : <p>None yet</p>}
      </section>

      {error && <p role="alert" className="mb-3 rounded bg-red-100 p-3 text-red-800">{error}</p>}

      {!open ? (
        <p className={box}>The claim window is closed. Ask the Admin if your classes or subjects need changing.</p>
      ) : (
        <>
          <section className={box}>
            <h2 className="mb-2 font-semibold">Your homeroom class</h2>
            {myRoom ? (
              <p>{className(myRoom.class_id)} <button className="ml-2 underline"
                onClick={() => act(() => api.releaseHomeroom(term.id, myRoom.class_id, teacherId))}>Release</button></p>
            ) : (
              <select className="rounded border border-slate-400 p-2" value="" aria-label="Choose homeroom class"
                onChange={(e) => e.target.value && act(() => api.claimHomeroom(term.id, e.target.value, teacherId))}>
                <option value="">Not a class teacher</option>
                {classes.filter(([id]) => !homerooms.some((h) => h.class_id === id))
                  .map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            )}
          </section>

          <section className={box}>
            <h2 className="mb-1 font-semibold">Subjects you teach</h2>
            <p className="mb-3 text-sm text-slate-600">Tick the subjects you teach in each class. Subjects taken by someone else are greyed out.</p>
            {classes.map(([classId, name]) => (
              <div key={classId} className="mb-3">
                <h3 className="font-medium">{name}</h3>
                <div className="grid gap-1 sm:grid-cols-2">
                  {offered.filter((o) => o.class_id === classId)
                    .sort((a, b) => a.subjects.name.localeCompare(b.subjects.name)).map((o) => {
                      const taken = assignments.find((a) => a.class_id === classId && a.subject_id === o.subject_id);
                      const byMe = taken?.teacher_id === teacherId;
                      return (
                        <label key={o.subject_id} className={`flex items-center gap-2 py-1 ${taken && !byMe ? 'text-slate-500' : ''}`}>
                          <input type="checkbox" className="h-5 w-5" checked={!!taken} disabled={taken && !byMe}
                            onChange={(e) => act(() => e.target.checked
                              ? api.claimSubject(term.id, classId, o.subject_id, teacherId)
                              : api.releaseSubject(term.id, classId, o.subject_id, teacherId))} />
                          <span>{o.subjects.name}{taken && !byMe && <small> ({names[taken.teacher_id] ?? 'another teacher'})</small>}</span>
                        </label>
                      );
                    })}
                </div>
              </div>
            ))}
            {!classes.length && <p>The Admin has not chosen subjects for any class yet.</p>}
          </section>
        </>
      )}
    </main>
  );
}
