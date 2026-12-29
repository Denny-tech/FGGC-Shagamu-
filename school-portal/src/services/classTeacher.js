import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function loadPanel(teacherId) {
  const term = unwrap(await supabase.from('academic_terms').select('*').eq('is_active', true).maybeSingle());
  if (!term) return { term: null };
  const room = unwrap(await supabase.from('class_teachers')
    .select('class_id').eq('term_id', term.id).eq('teacher_id', teacherId).maybeSingle());
  if (!room) return { term, room: null };
  const [classRow, reports, roster] = await Promise.all([
    supabase.from('classes').select('name').eq('id', room.class_id).single(),
    supabase.from('student_term_reports')
      .select('id, student_id, times_school_opened, times_present, affective_psychomotor_ratings, total_behavioral_score, class_teacher_comment')
      .eq('class_id', room.class_id).eq('term_id', term.id),
    supabase.rpc('class_roster', { c: room.class_id, t: term.id }),
  ]);
  const names = Object.fromEntries(unwrap(roster).map((r) => [r.student_id, r]));
  const pupils = unwrap(reports)
    .map((r) => ({ ...r, full_name: names[r.student_id]?.full_name ?? '', admission_number: names[r.student_id]?.admission_number }))
    .sort((a, b) => a.full_name.localeCompare(b.full_name));
  return { term, room: { ...room, name: unwrap(classRow).name }, pupils };
}

export const savePupil = async (reportId, patch) =>
  unwrap(await supabase.from('student_term_reports').update(patch).eq('id', reportId)
    .select('id, times_present, affective_psychomotor_ratings, total_behavioral_score, class_teacher_comment').single());

export const setSchoolOpened = async (termId, classId, times) =>
  unwrap(await supabase.from('student_term_reports').update({ times_school_opened: times })
    .eq('term_id', termId).eq('class_id', classId));
