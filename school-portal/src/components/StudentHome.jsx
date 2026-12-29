import { useEffect, useState } from 'react';
import { loadStudentHome } from '../services/dashboard';
import { Banner, StatCard, FeatureCard, Panel, ProgressRow, Spinner, ordinal } from './kit';

export default function StudentHome({ userId, name, go }) {
  const [d, setD] = useState();
  const [error, setError] = useState('');
  useEffect(() => { loadStudentHome(userId).then(setD).catch((e) => setError(e.message)); }, [userId]);
  if (error) return <p role="alert" className="text-red-700">Could not load your dashboard: {error}</p>;
  if (!d) return <Spinner />;

  const r = d.report, first = name.split(/\s+/)[1] ?? name;
  const best = (r?.scores ?? []).filter((s) => s.total != null).sort((a, b) => b.total - a.total).slice(0, 4);
  const att = r?.report?.times_school_opened ? `${r.report.times_present ?? 0} / ${r.report.times_school_opened}` : '\u2013';
  return (
    <div className="mx-auto grid max-w-5xl gap-6">
      <Banner eyebrow="WELCOME" title={first} sub={`${d.className}${d.term ? ` \u00B7 ${d.term.term_name} ${d.term.session_year}` : ''}`}
        pill={r ? 'Results published' : 'Results being prepared'} />
      <div className="grid gap-5 md:grid-cols-3">
        <StatCard icon="chart" tone="green" label="Average score" value={r ? `${r.report.overall_percentage ?? '\u2013'}%` : 'Not yet'} hint={r?.position ? `Position ${ordinal(r.position)} of ${r.number_on_roll}` : 'Appears once published'} />
        <StatCard icon="cal" tone="blue" label="Attendance" value={att} hint="days present" />
        <StatCard icon="cap" tone="gold" label="Class" value={d.className || '\u2013'} hint={d.term?.session_year} />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <FeatureCard n={1} icon="result" tone="green" title="Check result" desc="See your term result and print your report sheet." onClick={() => go(1)} />
        <FeatureCard n={2} icon="user" tone="gold" title="My profile" desc="Your details and your parent\u2019s contact." onClick={() => go(2)} />
      </div>
      {best.length > 0 && (
        <Panel title="Your term at a glance" sub="Your strongest subjects this term">
          {best.map((s) => <ProgressRow key={s.subject} label={s.subject} pct={s.total} right={s.total} tone={s.total >= 70 ? 'green' : s.total >= 50 ? 'blue' : 'gold'} accent={s.total < 50} />)}
        </Panel>
      )}
    </div>
  );
}
