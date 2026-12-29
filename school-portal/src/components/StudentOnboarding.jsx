import { useState } from 'react';
import { completeOnboarding } from '../services/auth';
import { sendCode, verifyCode } from '../services/verification';
import { Icon } from './kit';
import { ActionButton } from './ui/controls';
import AuthLayout from './AuthLayout';
import OtpScreen from './OtpScreen';

export default function StudentOnboarding({ name, onDone }) {
  const [step, setStep] = useState('details');
  const [parent, setParent] = useState('');
  const [contact, setContact] = useState('');
  const [sent, setSent] = useState(null);
  const [error, setError] = useState('');

  async function requestCode() {
    setError('');
    if (!parent.trim() || !contact.trim()) throw new Error('Enter the parent or guardian\u2019s name and email');
    setSent(await sendCode(contact));
    setStep('code');
  }

  async function finish() {
    try { await completeOnboarding(parent, contact); onDone(); }
    catch (err) { setError(err.message); setStep('details'); }
  }

  const box = 'w-full rounded-[14px] border border-stone-300 bg-white py-4 pl-12 pr-4 text-base outline-none focus:border-[#1F6B4F] focus:ring-2 focus:ring-[#1F6B4F]/30';
  return (
    <AuthLayout head={'Let\u2019s get you set up'} blurb={'One quick step to confirm a parent or guardian\u2019s email.'}>
      {step === 'code' ? (
        <>
          <p className="mb-1 text-sm font-bold text-[#A8660B]">Step 2 of 2</p>
          <h1 className="mb-5 text-3xl font-extrabold text-[#0F3D2E]">Check your email</h1>
          <OtpScreen sentTo={sent.sentTo} testCode={sent.test_code} onSubmit={verifyCode} onResend={() => sendCode(contact)}
            onVerified={finish} onBack={() => setStep('details')} />
        </>
      ) : (
        <>
          <p className="text-sm font-bold text-[#A8660B]">Step 1 of 2</p>
          <h1 className="mt-1 text-3xl font-extrabold text-[#0F3D2E] md:text-4xl">Welcome, {name.split(/\s+/)[1] ?? name}</h1>
          <p className="mt-1 text-stone-600">We will email a 6-digit code to check the address.</p>
          <form onSubmit={(e) => e.preventDefault()} className="mt-6 grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold">Parent or guardian{'\u2019'}s name
              <span className="relative block"><Icon name="user" className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />
                <input required className={box} value={parent} onChange={(e) => setParent(e.target.value)} /></span>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">Parent or guardian{'\u2019'}s email
              <span className="relative block"><Icon name="mail" className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />
                <input required type="email" autoComplete="email" className={box} value={contact} onChange={(e) => setContact(e.target.value)} /></span>
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-100 p-3 text-red-800">{error}</p>}
            <ActionButton type="submit" successLabel="Code sent" loadingLabel="Sending code\u2026" onClick={requestCode} onError={(e) => setError(e.message)} className="w-full py-4 text-base">
              Send code {'\u2192'}
            </ActionButton>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
