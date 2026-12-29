import { supabase } from '../lib/supabase';

export async function loadMyReport() {
  const { data: term, error } = await supabase.from('academic_terms')
    .select('id, results_published').eq('is_active', true).maybeSingle();
  if (error) throw error;
  if (!term?.results_published) return null;
  const res = await supabase.rpc('my_report', { t: term.id });
  if (res.error) throw res.error;
  return res.data;
}
