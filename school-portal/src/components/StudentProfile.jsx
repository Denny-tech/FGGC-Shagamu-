import { useEffect, useState } from 'react';
import { loadMyProfile } from '../services/dashboard';
import { Spinner } from './kit';

const Section = ({ title, rows }) => (
  <section className="rounded-[20px] border border-stone-300 bg-white p-6">
    <h2 className="mb-2 text-lg font-bold text-[#0F3D2E]">{title}</h2>
    {rows.map(([k, v]) => (
      <div key={k} className="flex flex-wrap gap-2 border-t border-stone-200 py-3 first:border-0">
        <span className="w-48 text-sm text-stone-600">{k}</span><b>{v || '\u2013'}</b>
      </div>
    ))}
  </section>
);

export default function StudentProfile({ userId }) {
  const [d, setD] = useState();
  const [error, setError] = useState('');
  useEffect(() => { loadMyProfile(userId).then(setD).catch((e) => setError(e.message)); }, [userId]);
  if (error) return <p role="alert" className="text-red-700">Could not load your profile: {error}</p>;
  if (!d) return <Spinner />;
  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <h1 className="text-3xl font-extrabold text-[#0F3D2E]">My profile</h1>
      <Section title="Pupil details" rows={[['Full name', d.name], ['Admission number', d.admission_number], ['Class', d.className]]} />
      <Section title="Parent or guardian" rows={[['Name', d.parent_name], ['Email', d.parent_contact], ['Verified', d.onboarding_completed ? 'Yes' : 'Not yet']]} />
    </div>
  );
}
