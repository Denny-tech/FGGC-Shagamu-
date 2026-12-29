import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function createPerson(payload) {
  const { data, error } = await supabase.functions.invoke('create-person', { body: payload });
  if (error) {
    // The function's own message is inside the response body
    const body = await error.context?.json?.().catch(() => null);
    throw new Error(body?.error ?? error.message);
  }
  return data;
}

export const loadTeachers = async () =>
  unwrap(await supabase.from('users').select('id, full_name, email, initials').eq('role', 'teacher').order('full_name'));

export const loadPupils = async () =>
  unwrap(await supabase.from('students')
    .select('user_id, admission_number, class_id, users(full_name, email), classes(name)')
    .order('admission_number'));

export const loadClasses = async () =>
  unwrap(await supabase.from('classes').select('id, name').order('name'));

// Moving a pupil up a class. Do this before activating the next term
export const moveStudent = async (userId, classId) =>
  unwrap(await supabase.from('students').update({ class_id: classId }).eq('user_id', userId));
