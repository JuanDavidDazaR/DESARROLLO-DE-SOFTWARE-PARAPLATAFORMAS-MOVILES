export const CATEGORY_META = {
  obstaculo: {
    label: 'Obstáculo',
    dot: 'bg-warning',
    badge: 'bg-warning/15 text-warning-foreground',
  },
  infraestructura: {
    label: 'Infraestructura',
    dot: 'bg-info',
    badge: 'bg-info/15 text-info',
  },
  otro: {
    label: 'Otro',
    dot: 'bg-muted-foreground',
    badge: 'bg-muted text-muted-foreground',
  },
};

// Categorías tal como están guardadas en Supabase
export const DB_TO_UI = {
  'Obstáculo': 'obstaculo',
  Infraestructura: 'infraestructura',
  Otro: 'otro',
};

export const UI_TO_DB = {
  obstaculo: 'Obstáculo',
  infraestructura: 'Infraestructura',
  otro: 'Otro',
};

export function formatFecha(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('es-CO', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '';
  }
}
