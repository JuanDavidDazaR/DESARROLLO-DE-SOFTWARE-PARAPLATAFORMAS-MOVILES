import { useState } from 'react';
import { LogOut } from 'lucide-react';
import MapView from '../components/kampus/MapView';
import { FloatingActionButtons } from '../components/kampus/FloatingActionButtons';
import { ReportDetailSheet } from '../components/kampus/ReportDetailSheet';
import { WeatherChip } from '../components/kampus/WeatherChip';

export function MapScreen({
  user,
  reports = [],
  position,
  weather,
  locating = false,
  onLogout,
  onLocate,
  onNewReport,
}) {
  const [selected, setSelected] = useState(null);

  return (
    <div className="relative h-full">
      <MapView reports={reports} onSelect={setSelected} position={position} />

      <header className="absolute inset-x-4 top-5 z-10 flex items-center justify-between gap-3 rounded-3xl bg-glass px-5 py-3 shadow-soft backdrop-blur-md">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Bienvenido</p>
          <p className="truncate font-bold">Hola, {user}</p>
        </div>
        <button
          id="btn-logout"
          type="button"
          aria-label="Cerrar sesión"
          onClick={onLogout}
          className="shrink-0 rounded-full bg-card p-2.5 text-muted-foreground shadow-sm"
        >
          <LogOut className="size-5" />
        </button>
      </header>

      {weather && (
        <div className="absolute left-1/2 top-24 z-10 -translate-x-1/2">
          <WeatherChip weather={weather} />
        </div>
      )}

      <FloatingActionButtons
        onLocate={onLocate}
        onNewReport={onNewReport}
        locating={locating}
      />

      <ReportDetailSheet report={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
