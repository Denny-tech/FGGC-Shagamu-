import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export const loadTerms = async () =>
  unwrap(await supabase.from('academic_terms').select('*').order('session_year', { ascending: false }).order('term_name'));

export const createTerm = async (t) =>
  unwrap(await supabase.from('academic_terms').insert(t).select().single());

export const updateTerm = async (id, patch) =>
  unwrap(await supabase.from('academic_terms').update(patch).eq('id', id).select().single());

// Only one term may be active, so switch the old one off first
export async function activateTerm(id) {
  unwrap(await supabase.from('academic_terms').update({ is_active: false }).eq('is_active', true));
  return updateTerm(id, { is_active: true });
}

export async function loadClassSetup() {
  const [classes, subjects, links] = await Promise.all([
    supabase.from('classes').select('id, name').order('name'),
    supabase.from('subjects').select('id, name').order('name'),
    supabase.from('class_subjects').select('class_id, subject_id'),
  ]);
  return { classes: unwrap(classes), subjects: unwrap(subjects), links: unwrap(links) };
}

export const addClassSubject = async (class_id, subject_id) =>
  unwrap(await supabase.from('class_subjects').insert({ class_id, subject_id }));

export const removeClassSubject = async (class_id, subject_id) =>
  unwrap(await supabase.from('class_subjects').delete().eq('class_id', class_id).eq('subject_id', subject_id));
