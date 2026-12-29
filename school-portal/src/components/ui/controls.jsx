import { useEffect, useRef, useState } from 'react';
import { generatePassphrase, isCommon } from '../../lib/passphrase';

const CSS = `
@keyframes uiShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@keyframes uiDraw{to{stroke-dashoffset:0}}
.ui-shake{animation:uiShake .4s}
.ui-check path{stroke-dasharray:30;stroke-dashoffset:30;animation:uiDraw .35s ease-out forwards}
.ui-knob{transition:transform .38s cubic-bezier(.34,1.56,.64,1),width .15s}
.ui-sw:active .ui-knob{width:30px}
@media (prefers-reduced-motion:reduce){.ui-shake,.ui-check path,.ui-knob{animation:none!important;transition:none!important}.ui-check path{stroke-dashoffset:0}}`;
if (typeof document !== 'undefined' && !document.getElementById('ui-controls-css')) {
  const s = document.createElement('style');
  s.id = 'ui-controls-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

const Check = () => (
  <svg className="ui-check h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l5 5L19 7" /></svg>
);
const GLOW = 'hover:scale-[1.02] hover:shadow-[0_0_18px_rgba(242,193,78,.55)] active:scale-[1.04]';

// Spinner while it works, a tick when it succeeds, a shake when it fails.
// onClick should throw when something went wrong.
export function ActionButton({ children, onClick, successLabel = 'Done', loadingLabel, disabled, disabledReason, onError, type = 'button', className = '' }) {
  const [state, setState] = useState('idle');
  const off = disabled || !!disabledReason;
  async function click(e) {
    if (state !== 'idle' || off) return;
    setState('loading');
    try { await onClick?.(e); setState('success'); setTimeout(() => setState('idle'), 1400); }
    catch (err) { setState('error'); onError?.(err); setTimeout(() => setState('idle'), 450); }
  }
  return (
    <div className="grid gap-1">
      <button type={type} onClick={click} aria-disabled={off} aria-describedby={disabledReason ? 'why-off' : undefined}
        className={`flex items-center justify-center gap-2 rounded-[14px] px-4 py-3 font-semibold transition duration-150 ${off ? 'cursor-not-allowed bg-stone-300 text-stone-600' : `bg-emerald-900 text-white ${GLOW}`} ${state === 'error' ? 'ui-shake' : ''} ${className}`}>
        {state === 'loading' && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
        {state === 'success' && <Check />}
        <span>{state === 'loading' ? loadingLabel ?? children : state === 'success' ? successLabel : children}</span>
      </button>
      {disabledReason && <small id="why-off" className="text-center text-stone-600">{disabledReason}</small>}
    </div>
  );
}

// For important actions: press and hold until the bar fills
export function HoldButton({ children, onConfirm, holdMs = 1200, className = '' }) {
  const [p, setP] = useState(0);
  const raf = useRef(0), t0 = useRef(0), fired = useRef(false);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const tick = (t) => {
    if (!t0.current) t0.current = t;
    const v = Math.min(1, (t - t0.current) / holdMs);
    setP(v);
    if (v >= 1) { fired.current = true; Promise.resolve(onConfirm()).finally(() => { fired.current = false; setP(0); }); return; }
    raf.current = requestAnimationFrame(tick);
  };
  const start = () => { if (fired.current) return; t0.current = 0; cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf.current); t0.current = 0; if (!fired.current) setP(0); };
  return (
    <button type="button" aria-label={`${children}. Press and hold to confirm.`}
      onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
      className={`relative select-none overflow-hidden rounded-[14px] border-2 border-emerald-900 px-4 py-2 font-semibold text-emerald-900 transition hover:shadow-[0_0_18px_rgba(242,193,78,.55)] ${className}`}>
      <span className="absolute inset-y-0 left-0 bg-emerald-900/25" style={{ width: `${p * 100}%` }} aria-hidden="true" />
      <span className="relative block">{children}<small className="block font-normal text-stone-600">Press and hold</small></span>
    </button>
  );
}

// A switch with a little bounce
export function Switch({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={`ui-sw relative h-8 w-14 shrink-0 rounded-full transition-colors hover:shadow-[0_0_14px_rgba(242,193,78,.5)] ${checked ? 'bg-emerald-800' : 'bg-stone-300'}`}>
      <span className="ui-knob absolute left-1 top-1 h-6 w-6 rounded-full bg-white shadow" style={{ transform: `translateX(${checked ? 24 : 0}px)` }} />
    </button>
  );
}

// No "confirm password" box and no rules list: guidance appears while typing,
// and problems are only raised once the person leaves the field.
export function PasswordField({ label = 'Password', value, onChange, autoComplete = 'new-password', suggest = false, minLength = 8, guidance = true }) {
  const [show, setShow] = useState(false);
  const [left, setLeft] = useState(false);
  const short = Math.max(0, minLength - value.length);
  let note = '', tone = 'text-stone-600';
  if (value && guidance) {
    if (short > 0) note = `${short} more character${short > 1 ? 's' : ''}`;
    else if (left && isCommon(value)) { note = 'This password is too common. Try a longer one.'; tone = 'text-red-700'; }
    else { note = value.length >= 12 ? 'Strong' : 'Good'; tone = 'text-emerald-800'; }
  }
  return (
    <div className="text-sm">
      <label>{label}
        <span className="relative mt-1 block">
          <input type={show ? 'text' : 'password'} value={value} autoComplete={autoComplete} required
            onChange={(e) => onChange(e.target.value)} onBlur={() => setLeft(true)}
            className="w-full rounded-[12px] border border-stone-400 bg-white p-3 pr-12 focus:outline focus:outline-2 focus:outline-emerald-700" />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-2 text-stone-600 hover:text-stone-900">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" />{!show && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </span>
      </label>
      <p className={`mt-1 min-h-5 ${tone}`} aria-live="polite">{note}</p>
      {suggest && !value && (
        <button type="button" className="underline" onClick={() => { onChange(generatePassphrase()); setShow(true); }}>Use a strong password</button>
      )}
    </div>
  );
}
