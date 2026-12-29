import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

export async function loadTeaching(teacherId) {
  const term = unwrap(await supabase.from('academic_terms').select('*').eq('is_active', true).maybeSingle());
  if (!term) return { term: null, classes: [] };
  const rows = unwrap(await supabase
    .from('teacher_subject_assignments')
    .select('class_id, subject_id, class_subjects(classes(name), subjects(name))')
    .eq('teacher_id', teacherId)
    .eq('term_id', term.id));
  const classes = {};
  rows.forEach((r) => {
    const c = (classes[r.class_id] ??= { id: r.class_id, name: r.class_subjects.classes.name, subjects: [] });
    c.subjects.push({ id: r.subject_id, name: r.class_subjects.subjects.name });
  });
  const list = Object.values(classes).sort((a, b) => a.name.localeCompare(b.name));
  list.forEach((c) => c.subjects.sort((a, b) => a.name.localeCompare(b.name)));
  return { term, classes: list };
}

export async function loadSheet(classId, termId, subjectIds) {
  const [students, scores] = await Promise.all([
    supabase.rpc('class_roster', { c: classId, t: termId }),
    supabase.from('student_scores')
      .select('student_id, subject_id, ca_score, exam_score')
      .eq('class_id', classId).eq('term_id', termId).in('subject_id', subjectIds),
  ]);
  return { students: unwrap(students), scores: unwrap(scores) };
}

export async function saveScore(row) {
  unwrap(await supabase.from('student_scores')
    .upsert(row, { onConflict: 'student_id,subject_id,term_id' }));
}
