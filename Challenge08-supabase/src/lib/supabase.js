import { createClient } from '@supabase/supabase-js';

// Una sola instancia para toda la app (Clase 09)
// Se acepta VITE_SUPABASE_KEY (como en el material) o VITE_SUPABASE_PUBLISHABLE_KEY
// (nombre que usa Supabase para las publishable keys).
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey);
