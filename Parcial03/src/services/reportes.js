import { supabase } from '../lib/supabase';

export async function listarReportes() {
  const { data, error } = await supabase
    .from('reportes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function crearReporte(payload) {
  const { data, error } = await supabase
    .from('reportes')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data;
}
