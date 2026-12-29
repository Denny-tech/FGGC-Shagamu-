import { useState } from 'react';
import { changePassword } from '../services/auth';
import { isCommon } from '../lib/passphrase';
import { ActionButton, PasswordField } from './ui/controls';

export default function ChangePassword() {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');

  async function save() {
    setError('');
    if (pw.length < 8) throw new Error('Use at least 8 characters. A few words joined together works well.');
    if (isCommon(pw)) throw new Error('That password is too common. Try a longer one, or tap “Use a strong password”.');
    await changePassword(pw);
    setPw('');
  }

  return (
    <main className="mx-auto max-w-sm p-4 text-slate-900">
      <h1 className="mb-1 text-xl font-bold">Change your password</h1>
      <p className="mb-4 text-slate-600">Pick something only you know. If you were given a starting password, please change it now.</p>
      <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
        <PasswordField label="New password" value={pw} onChange={setPw} suggest />
        {error && <p role="alert" className="rounded-[12px] bg-red-100 p-3 text-sm text-red-800">{error}</p>}
        <ActionButton type="submit" successLabel="Password updated" loadingLabel="Saving…" disabled={!pw}
          onClick={save} onError={(e) => setError(e.message)}>Update password</ActionButton>
      </form>
    </main>
  );
}
