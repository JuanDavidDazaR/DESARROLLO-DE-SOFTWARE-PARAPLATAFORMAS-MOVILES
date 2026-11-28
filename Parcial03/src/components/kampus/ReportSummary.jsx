import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export function ReportSummary({ lat, lng, weather, accel }) {
  const [open, setOpen] = useState(false);
  const rows = [
    ['Ubicación', `${lat.toFixed(4)}, ${lng.toFixed(4)}`],
    ['Clima', weather ? `${weather.temperature}°C · ${weather.humidity}%` : '—'],
    ['Elevación', weather?.elevation != null ? `${weather.elevation} m` : '—'],
    [
      'Acelerómetro',
      accel ? `X ${accel.x.toFixed(2)} · Y ${accel.y.toFixed(2)} · Z ${accel.z.toFixed(2)}` : '—',
    ],
  ];
  return (
    <div className="rounded-2xl bg-card shadow-soft">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between px-4 py-3.5 text-sm font-bold"
      >
        Resumen del reporte{' '}
        <ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <dl className="space-y-2 border-t border-border px-4 py-3 text-sm animate-in fade-in slide-in-from-top-1">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
