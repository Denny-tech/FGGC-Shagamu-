import { supabase } from '../lib/supabase';

async function call(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    // The function's own message is inside the response body
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? error.message);
  }
  return data;
}

// Returns { sentTo } (and test_code only while the school is in test mode)
export const sendCode = (contact) => call('send-parent-code', { contact });

// Returns { ok: true } or { ok: false, attemptsLeft }
export const verifyCode = (code) => call('verify-parent-code', { code });
