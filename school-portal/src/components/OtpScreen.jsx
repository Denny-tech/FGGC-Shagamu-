import { useEffect, useRef, useState } from 'react';

const CSS = `
.otp{position:relative;overflow:hidden;width:100%;max-width:420px;margin:0 auto;padding:44px 24px 32px;border-radius:20px;background:#F4F2EE;box-shadow:0 1px 2px rgba(0,0,0,.06),0 12px 40px rgba(0,0,0,.08);text-align:center;color:#1c1917}
.otp>*{position:relative;z-index:1}
.otp-ring{position:absolute!important;z-index:0!important;border-radius:50%;opacity:.75;filter:blur(1.5px);pointer-events:none;
  background:conic-gradient(from 20deg,#ff9fc8,#ffd89a,#b6f2c2,#9fd4ff,#c9b5ff,#ff9fc8);
  -webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 30px),#000 calc(100% - 29px));mask:radial-gradient(farthest-side,transparent calc(100% - 30px),#000 calc(100% - 29px));
  animation:otpDrift 14s ease-in-out infinite alternate}
.otp-ring.a{width:260px;height:260px;top:-120px;right:-90px}
.otp-ring.b{width:300px;height:300px;bottom:-150px;left:-110px;animation-delay:-6s}
@keyframes otpDrift{to{transform:translate(-14px,10px) rotate(40deg)}}
.otp-row{display:flex;justify-content:center;gap:8px;position:relative}
.otp-gap{width:14px}
.otp-tile{width:42px;height:54px;border-radius:10px;background:#fff;display:grid;place-items:center;font:600 24px ui-monospace,SFMono-Regular,Menlo,monospace;
  box-shadow:0 1px 2px rgba(0,0,0,.08),0 0 0 1px rgba(0,0,0,.05);transition:box-shadow .15s,background .2s,opacity .2s,transform .15s}
.otp-tile.on{box-shadow:0 0 0 2px #1c1917,0 4px 10px rgba(0,0,0,.1);transform:translateY(-1px)}
.otp-tile.busy{opacity:.55;animation:otpPulse .9s ease-in-out infinite}
.otp-tile.bad{background:#FDECEC;color:#B42318;box-shadow:0 0 0 1.5px #E7A5A0}
.otp-row.shake{animation:otpShake .4s}
.otp-digit{animation:otpPop .16s ease-out}
.otp-caret{width:2px;height:26px;background:#1c1917;animation:otpBlink 1s steps(2) infinite}
.otp-input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:text;font-size:16px}
.otp-check{width:56px;height:56px}
.otp-check path{stroke-dasharray:44;stroke-dashoffset:44;animation:otpDraw .5s .1s ease-out forwards}
@keyframes otpPop{from{transform:scale(.55);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes otpBlink{50%{opacity:0}}
@keyframes otpPulse{50%{opacity:.8}}
@keyframes otpShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes otpDraw{to{stroke-dashoffset:0}}
.otp-link{background:none;border:0;padding:0;font:inherit;text-decoration:underline;cursor:pointer;color:inherit}
.otp-link:disabled{color:#78716c;text-decoration:none;cursor:default}
@media (prefers-reduced-motion:reduce){.otp *,.otp{animation:none!important;transition:none!important}.otp-check path{stroke-dashoffset:0}}
`;

export default function OtpScreen({ sentTo, testCode, onSubmit, onResend, onVerified, onBack }) {
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState('idle'); // idle | checking | wrong | error | verified
  const [message, setMessage] = useState('');
  const [wait, setWait] = useState(30);
  const [test, setTest] = useState(testCode);
  const input = useRef(null);

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function submit(code) {
    setStatus('checking');
    try {
      const r = await onSubmit(code);
      if (r.ok) {
        setStatus('verified');
        setTimeout(onVerified, 1100);
      } else {
        setStatus('wrong');
        setMessage(r.attemptsLeft > 0 ? `Wrong code. ${r.attemptsLeft} ${r.attemptsLeft === 1 ? 'try' : 'tries'} left` : 'Wrong code');
        setTimeout(() => { setDigits(''); setStatus('idle'); input.current?.focus(); }, 1000);
      }
    } catch (e) {
      setStatus('error');
      setMessage(e.message);
      setDigits('');
    }
  }

  function change(e) {
    if (status === 'checking' || status === 'verified' || status === 'wrong') return;
    const v = e.target.value.replace(/\D/g, '').slice(0, 6);
    setDigits(v);
    if (status === 'error') { setStatus('idle'); setMessage(''); }
    if (v.length === 6) submit(v);
  }

  async function resend() {
    try {
      const r = await onResend();
      setTest(r.test_code);
      setWait(30); setDigits(''); setStatus('idle'); setMessage('A new code is on its way');
      input.current?.focus();
    } catch (e) { setStatus('error'); setMessage(e.message); }
  }

  const done = status === 'verified', bad = status === 'wrong', busy = status === 'checking';
  const active = status === 'idle' || status === 'error' ? Math.min(digits.length, 5) : -1;
  const tile = (i) => (
    <div key={i} className={`otp-tile ${i === active ? 'on' : ''} ${busy ? 'busy' : ''} ${bad ? 'bad' : ''}`}>
      {digits[i] ? <span key={digits[i] + i} className="otp-digit">{digits[i]}</span> : i === active ? <span className="otp-caret" /> : null}
    </div>
  );

  return (
    <section className="otp" aria-label="Enter the verification code">
      <style>{CSS}</style>
      <i className="otp-ring a" /><i className="otp-ring b" />
      <h1 className="text-xl font-semibold" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>Enter the code</h1>
      <p className="mt-1 mb-7 text-sm text-stone-600">Sent to {sentTo}</p>

      {done ? (
        <div className="grid justify-items-center gap-2" style={{ minHeight: 54 }}>
          <svg className="otp-check" viewBox="0 0 48 48" fill="none" stroke="#1c1917" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 25l11 11L40 12" /></svg>
        </div>
      ) : (
        <div className={`otp-row ${bad ? 'shake' : ''}`} onClick={() => input.current?.focus()}>
          {[0, 1, 2].map(tile)}<span className="otp-gap" />{[3, 4, 5].map(tile)}
          <input ref={input} className="otp-input" value={digits} onChange={change} inputMode="numeric" autoComplete="one-time-code"
            maxLength={6} aria-label="6-digit verification code" disabled={busy} />
        </div>
      )}

      <p role="status" aria-live="polite" className="mt-5 min-h-5 text-sm" style={{ color: bad || status === 'error' ? '#B42318' : '#57534e' }}>
        {done ? 'Verified' : busy ? 'Checking\u2026' : message}
      </p>

      {!done && (
        <p className="mt-4 text-sm text-stone-600">
          Didn’t get a code?{' '}
          <button className="otp-link" disabled={wait > 0 || busy} onClick={resend}>{wait > 0 ? `Resend in ${wait}s` : 'Resend'}</button>
          {' \u00B7 '}<button className="otp-link" onClick={onBack}>Change contact</button>
        </p>
      )}
      {test && !done && <p className="mt-4 rounded-lg border border-dashed border-stone-400 p-2 text-xs text-stone-600">Test mode: the code is {test}</p>}
    </section>
  );
}
