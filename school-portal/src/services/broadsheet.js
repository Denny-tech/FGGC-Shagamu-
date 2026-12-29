import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function loadBroadsheet(classId, termId) {
  const [subjects, reports, scores, roster] = await Promise.all([
    supabase.from('class_subjects').select('subject_id, subjects(name)').eq('class_id', classId),
    supabase.from('student_term_reports')
      .select('id, student_id, overall_percentage, class_position, head_teacher_comment, promoted_to')
      .eq('class_id', classId).eq('term_id', termId),
    supabase.from('student_scores').select('student_id, subject_id, ca_score, exam_score, total_score')
      .eq('class_id', classId).eq('term_id', termId),
    supabase.rpc('class_roster', { c: classId, t: termId }),
  ]);
  const names = Object.fromEntries(unwrap(roster).map((r) => [r.student_id, r]));
  return {
    subjects: unwrap(subjects).map((s) => ({ id: s.subject_id, name: s.subjects.name })).sort((a, b) => a.name.localeCompare(b.name)),
    scores: unwrap(scores),
    pupils: unwrap(reports)
      .map((r) => ({ ...r, full_name: names[r.student_id]?.full_name ?? '', admission_number: names[r.student_id]?.admission_number }))
      .sort((a, b) => a.full_name.localeCompare(b.full_name)),
  };
}

export const saveHeadFields = async (reportId, patch) =>
  unwrap(await supabase.from('student_term_reports').update(patch).eq('id', reportId)
    .select('id, head_teacher_comment, promoted_to').single());
