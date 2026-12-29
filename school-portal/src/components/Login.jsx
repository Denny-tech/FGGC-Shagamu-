import { useState } from 'react';
import { signIn } from '../services/auth';
import { Icon } from './kit';
import { ActionButton, PasswordField } from './ui/controls';
import AuthLayout from './AuthLayout';

const TEXT = {
  student: { head: 'Welcome back', blurb: 'See your term results and print your report sheet.', title: 'Student login', label: 'Admission number or email', icon: 'user', hint: 'Use your admission number and the password the school gave you.' },
  teacher: { head: 'Good to see you', blurb: 'Enter scores, attendance and comments for your classes.', title: 'Teacher login', label: 'Email', icon: 'mail', hint: 'Sign in with your school email.' },
  admin: { head: 'Manage your school', blurb: 'Terms, classes, teachers and results, all in one place.', title: 'Admin login', label: 'Email', icon: 'mail', hint: 'Sign in with your admin email.' },
};

export default function Login({ role, notice, onSignedIn }) {
  const t = TEXT[role];
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit() {
    setError('');
    if (!id.trim() || !password) throw new Error('Enter your details to sign in');
    await signIn(id, password);
    onSignedIn?.();
  }

  const box = 'w-full rounded-[14px] border border-stone-300 bg-white py-4 pl-12 pr-4 text-base outline-none focus:border-[#1F6B4F] focus:ring-2 focus:ring-[#1F6B4F]/30';
  return (
    <AuthLayout head={t.head} blurb={t.blurb}>
      <a href="#/" className="text-sm font-semibold text-[#1F6B4F] hover:underline">{'\u2190'} Back to home</a>
      <h1 className="mt-3 text-3xl font-extrabold text-[#0F3D2E] md:text-4xl">{t.title}</h1>
      {t.hint && <p className="mt-1 text-stone-600">{t.hint}</p>}
      <form onSubmit={(e) => e.preventDefault()} className="mt-6 grid gap-3">
        <label className="grid gap-1.5 text-sm font-semibold">{t.label}
          <span className="relative block">
            <Icon name={t.icon} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />
            <input required autoComplete="username" type={role === 'student' ? 'text' : 'email'} className={box} value={id} onChange={(e) => setId(e.target.value)} />
          </span>
        </label>
        <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="current-password" guidance={false} />
        {(notice || error) && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-800">{error || notice}</p>}
        <ActionButton type="submit" successLabel="Signed in" loadingLabel="Signing in\u2026" onClick={submit} onError={(e) => setError(e.message)} className="w-full py-4 text-base">
          Sign in {'\u2192'}
        </ActionButton>
        {role === 'student' && <p className="text-sm text-stone-600">First sign-in? Use the password the school gave you. We will ask for a parent\u2019s email next.</p>}
      </form>
    </AuthLayout>
  );
}
