import { useEffect, useState } from 'react';
import { loadTeacherSummary } from '../services/dashboard';
import { Banner, StatCard, FeatureCard, Panel, ProgressRow, Spinner } from './kit';

export default function TeacherDashboard({ userId, name, go }) {
  const [d, setD] = useState();
  const [error, setError] = useState('');
  useEffect(() => { loadTeacherSummary(userId).then(setD).catch((e) => setError(e.message)); }, [userId]);
  if (error) return <p role="alert" className="text-red-700">Could not load your dashboard: {error}</p>;
  if (!d) return <Spinner />;
  if (!d.term) return <p>There is no active term yet. Please ask the Admin.</p>;

  const first = name.split(/\s+/)[1] ?? name;
  const expected = d.rows.reduce((n, r) => n + r.pupils, 0), done = d.rows.reduce((n, r) => n + r.entered, 0);
  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Banner eyebrow="WELCOME BACK" title={first} sub={`Homeroom ${d.homeroom ?? 'none'} \u00B7 ${d.term.term_name} ${d.term.session_year}`}
        pill={d.term.teacher_claim_window_open ? 'Claim window open' : null} />
      <div className="grid gap-5 md:grid-cols-3">
        <StatCard icon="book" tone="green" label="Subjects you teach" value={d.rows.length} hint="this term" />
        <StatCard icon="users" tone="blue" label="Pupils in your class" value={d.homeroom ? d.homeroomPupils : '\u2013'} hint={d.homeroom ?? 'No homeroom class'} />
        <StatCard icon="check" tone="gold" label="Scores entered" value={expected ? `${Math.round((100 * done) / expected)}%` : '\u2013'} hint={`${done} of ${expected}`} />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        <FeatureCard n={1} icon="user" tone="green" title="My profile" desc="Pick your homeroom class and the subjects you teach." onClick={() => go(1)} />
        <FeatureCard n={2} icon="book" tone="blue" title="My subjects" desc="Enter C/A and exam scores for your subjects." onClick={() => go(2)} />
        <FeatureCard n={3} icon="users" tone="gold" title="My class" desc="Attendance, behaviour ratings and comments." onClick={() => go(3)} />
      </div>
      {d.rows.length > 0 && (
        <Panel title="Scores still to enter" sub="Progress for each class and subject you teach">
          {d.rows.map((r) => {
            const pct = r.pupils ? Math.round((100 * r.entered) / r.pupils) : 0;
            return <ProgressRow key={r.label} label={r.label} pct={pct} right={`${r.entered} / ${r.pupils}`} tone={pct === 100 ? 'green' : 'blue'} accent={pct === 0} />;
          })}
        </Panel>
      )}
    </div>
  );
}
