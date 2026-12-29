import { supabase } from '../lib/supabase';

// Pupils without an email type their admission number; it maps to the login the Admin screen created
const loginEmail = (id) => {
  const v = id.trim();
  return v.includes('@') ? v.toLowerCase() : `${v.toLowerCase().replace(/[^a-z0-9]/g, '')}@pupils.example.com`;
};

export async function signIn(identifier, password) {
  const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(identifier), password });
  if (error) throw new Error('Wrong email, admission number or password');
}

export const signOut = () => supabase.auth.signOut();

export async function loadProfile(userId) {
  const { data, error } = await supabase.from('users').select('full_name, role').eq('id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  if (data.role === 'student') {
    const res = await supabase.from('students').select('onboarding_completed').eq('user_id', userId).maybeSingle();
    if (res.error) throw res.error;
    data.onboarded = !!res.data?.onboarding_completed;
  }
  return data;
}

export async function completeOnboarding(parentName, parentContact) {
  const { error } = await supabase.rpc('complete_onboarding', { p_name: parentName, p_contact: parentContact });
  if (error) throw error;
}

export async function changePassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}
