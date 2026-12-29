import { supabase } from '../lib/supabase';

const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};
const count = async (q) => {
  const { count: n, error } = await q;
  if (error) throw error;
  return n ?? 0;
};
const activeTerm = async () =>
  unwrap(await supabase.from('academic_terms').select('*').eq('is_active', true).maybeSingle());

export async function loadStudentHome(userId) {
  const term = await activeTerm();
  const s = unwrap(await supabase.from('students').select('admission_number, classes(name)').eq('user_id', userId).maybeSingle());
  let report = null;
  if (term?.results_published) report = unwrap(await supabase.rpc('my_report', { t: term.id }));
  return { term, className: s?.classes?.name ?? '', report };
}

export async function loadMyProfile(userId) {
  const u = unwrap(await supabase.from('users').select('full_name').eq('id', userId).maybeSingle());
  const s = unwrap(await supabase.from('students')
    .select('admission_number, parent_name, parent_contact, onboarding_completed, classes(name)').eq('user_id', userId).maybeSingle());
  return { name: u?.full_name, ...s, className: s?.classes?.name };
}

export async function loadTeacherSummary(teacherId) {
  const term = await activeTerm();
  if (!term) return { term: null };
  const [asg, room] = await Promise.all([
    supabase.from('teacher_subject_assignments')
      .select('class_id, subject_id, class_subjects(classes(name), subjects(name))').eq('teacher_id', teacherId).eq('term_id', term.id),
    supabase.from('class_teachers').select('class_id, classes(name)').eq('term_id', term.id).eq('teacher_id', teacherId).maybeSingle(),
  ]);
  const roster = {};
  const pupils = async (c) => (roster[c] ??= unwrap(await supabase.rpc('class_roster', { c, t: term.id })).length);
  const rows = await Promise.all(unwrap(asg).map(async (a) => ({
    label: `${a.class_subjects.classes.name} \u00B7 ${a.class_subjects.subjects.name}`,
    pupils: await pupils(a.class_id),
    entered: await count(supabase.from('student_scores').select('id', { count: 'exact', head: true })
      .eq('class_id', a.class_id).eq('subject_id', a.subject_id).eq('term_id', term.id)
      .not('ca_score', 'is', null).not('exam_score', 'is', null)),
  })));
  const homeroom = unwrap(room);
  return { term, rows, homeroom: homeroom?.classes?.name ?? null, homeroomPupils: homeroom ? await pupils(homeroom.class_id) : 0 };
}

export async function loadAdminSummary() {
  const term = await activeTerm();
  const [pupils, teachers, classes] = await Promise.all([
    count(supabase.from('students').select('user_id', { count: 'exact', head: true }).eq('is_active', true)),
    count(supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'teacher')),
    supabase.from('classes').select('id, name').order('name'),
  ]);
  if (!term) return { term: null, pupils, teachers, classes: [] };
  const rows = await Promise.all(unwrap(classes).map(async (c) => {
    const [p, subs, done] = await Promise.all([
      count(supabase.from('student_term_reports').select('id', { count: 'exact', head: true }).eq('class_id', c.id).eq('term_id', term.id)),
      count(supabase.from('class_subjects').select('subject_id', { count: 'exact', head: true }).eq('class_id', c.id)),
      count(supabase.from('student_scores').select('id', { count: 'exact', head: true }).eq('class_id', c.id).eq('term_id', term.id)
        .not('ca_score', 'is', null).not('exam_score', 'is', null)),
    ]);
    return { name: c.name, pupils: p, expected: p * subs, done };
  }));
  const expected = rows.reduce((n, r) => n + r.expected, 0), done = rows.reduce((n, r) => n + r.done, 0);
  return { term, pupils, teachers, classes: rows.filter((r) => r.pupils), overall: expected ? Math.round((100 * done) / expected) : 0 };
}
