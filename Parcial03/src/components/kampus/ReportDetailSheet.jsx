import { Calendar, Droplets, MapPin, Mountain, Thermometer, X } from 'lucide-react';
import { CATEGORY_META } from './types';

export function ReportDetailSheet({ report, onClose }) {
  if (!report) return null;
  const meta = CATEGORY_META[report.category];
  const stats = [
    { icon: Thermometer, label: 'Temp.', value: `${report.weather.temperature}°C` },
    { icon: Droplets, label: 'Humedad', value: `${report.weather.humidity}%` },
    {
      icon: Mountain,
      label: 'Elevación',
      value: report.weather.elevation != null ? `${report.weather.elevation} m` : '—',
    },
  ];
  return (
    <div
      className="absolute inset-0 z-30 flex items-end bg-foreground/20 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full rounded-t-[28px] bg-card p-6 pb-8 shadow-soft animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted" />
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${meta.badge}`}>
            {meta.label}
          </span>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            className="rounded-full bg-muted p-2"
          >
            <X className="size-4" />
          </button>
        </div>
        <p className="text-base font-semibold text-foreground">{report.description}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="size-3.5" /> {report.date}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-muted/70 p-3 text-center">
              <s.icon className="mx-auto size-4 text-primary" />
              <p className="mt-1 text-sm font-bold">{s.value}</p>
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 rounded-2xl bg-secondary px-4 py-3 text-xs font-medium text-secondary-foreground">
          <MapPin className="size-4" /> {report.lat.toFixed(4)}, {report.lng.toFixed(4)}
        </p>
      </div>
    </div>
  );
}
