import { Construction, HelpCircle, TriangleAlert } from 'lucide-react';

const OPTIONS = [
  {
    id: 'obstaculo',
    label: 'Obstáculo',
    icon: TriangleAlert,
    active: 'border-accent bg-accent/15 text-foreground',
  },
  {
    id: 'infraestructura',
    label: 'Infraestructura',
    icon: Construction,
    active: 'border-info bg-info/10 text-info',
  },
  {
    id: 'otro',
    label: 'Otro',
    icon: HelpCircle,
    active: 'border-muted-foreground bg-muted text-foreground',
  },
];

export function CategorySelector({ value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Categoría">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`flex flex-col items-center gap-2 rounded-2xl border-2 px-2 py-4 text-xs font-bold transition ${
            value === o.id
              ? o.active
              : 'border-transparent bg-card text-muted-foreground shadow-soft'
          }`}
        >
          <o.icon className="size-6" /> {o.label}
        </button>
      ))}
    </div>
  );
}
