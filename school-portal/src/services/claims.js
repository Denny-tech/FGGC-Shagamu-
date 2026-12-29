import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function loadClaimState() {
  const term = unwrap(await supabase.from('academic_terms').select('*').eq('is_active', true).maybeSingle());
  if (!term) return { term: null };
  const [offered, assignments, homerooms, people] = await Promise.all([
    supabase.from('class_subjects').select('class_id, subject_id, classes(name), subjects(name)'),
    supabase.from('teacher_subject_assignments').select('teacher_id, class_id, subject_id').eq('term_id', term.id),
    supabase.from('class_teachers').select('teacher_id, class_id').eq('term_id', term.id),
    supabase.from('users').select('id, full_name').eq('role', 'teacher'),
  ]);
  return {
    term,
    offered: unwrap(offered),
    assignments: unwrap(assignments),
    homerooms: unwrap(homerooms),
    names: Object.fromEntries(unwrap(people).map((p) => [p.id, p.full_name])),
  };
}

export const claimSubject = async (term_id, class_id, subject_id, teacher_id) =>
  unwrap(await supabase.from('teacher_subject_assignments').insert({ term_id, class_id, subject_id, teacher_id }));

export const releaseSubject = async (term_id, class_id, subject_id, teacher_id) =>
  unwrap(await supabase.from('teacher_subject_assignments').delete()
    .eq('term_id', term_id).eq('class_id', class_id).eq('subject_id', subject_id).eq('teacher_id', teacher_id));

export const claimHomeroom = async (term_id, class_id, teacher_id) =>
  unwrap(await supabase.from('class_teachers').insert({ term_id, class_id, teacher_id }));

export const releaseHomeroom = async (term_id, class_id, teacher_id) =>
  unwrap(await supabase.from('class_teachers').delete()
    .eq('term_id', term_id).eq('class_id', class_id).eq('teacher_id', teacher_id));
