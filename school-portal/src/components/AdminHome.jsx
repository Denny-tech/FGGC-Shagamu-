import { useEffect, useState } from 'react';
import { loadAdminSummary } from '../services/dashboard';
import { Banner, StatCard, FeatureCard, Panel, ProgressRow, Spinner } from './kit';

export default function AdminHome({ go }) {
  const [d, setD] = useState();
  const [error, setError] = useState('');
  useEffect(() => { loadAdminSummary().then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <p role="alert" className="text-red-700">Could not load the overview: {error}</p>;
  if (!d) return <Spinner />;
  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Banner eyebrow="ADMIN OVERVIEW" title="Welcome, Admin" sub={d.term ? `${d.term.term_name} ${d.term.session_year}` : 'No active term yet'}
        pill={d.term ? (d.term.results_published ? 'Results published' : 'Results not yet published') : null} />
      <div className="grid gap-5 md:grid-cols-3">
        <StatCard icon="users" tone="green" label="Pupils" value={d.pupils} hint="active pupils" />
        <StatCard icon="teach" tone="blue" label="Teaching staff" value={d.teachers} hint="teacher accounts" />
        <StatCard icon="check" tone="gold" label="Results complete" value={d.term ? `${d.overall}%` : '\u2013'} hint="Publishing needs 100%" />
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        <FeatureCard n={1} icon="teach" tone="green" title="Teachers and pupils" desc="Add teachers and pupils and move pupils between classes." onClick={() => go(1)} />
        <FeatureCard n={2} icon="sliders" tone="blue" title="Term and classes" desc="Term dates, claim window, publishing and class subjects." onClick={() => go(2)} />
        <FeatureCard n={3} icon="chart" tone="gold" title="Broadsheet" desc="Review class results, add comments and promote pupils." onClick={() => go(3)} />
      </div>
      {d.classes.length > 0 && (
        <Panel title="Results completion by class" sub="Every class must reach 100% before you can publish">
          {d.classes.map((c) => {
            const pct = c.expected ? Math.round((100 * c.done) / c.expected) : 0;
            return <ProgressRow key={c.name} label={c.name} pct={pct} right={`${pct}%`} tone={pct === 100 ? 'green' : 'blue'} accent={pct < 50} />;
          })}
        </Panel>
      )}
    </div>
  );
}
