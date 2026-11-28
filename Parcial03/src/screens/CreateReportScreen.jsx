import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Droplets,
  Loader2,
  MapPinOff,
  Mountain,
  Thermometer,
} from 'lucide-react';
import { toast } from 'sonner';
import { StepperHeader } from '../components/kampus/StepperHeader';
import MapView from '../components/kampus/MapView';
import { ErrorBanner } from '../components/kampus/ErrorBanner';
import { AccelerometerMeter } from '../components/kampus/AccelerometerMeter';
import { CategorySelector } from '../components/kampus/CategorySelector';
import { ReportSummary } from '../components/kampus/ReportSummary';
import { useAccelerometer } from '../hooks/useAccelerometer';

const CERO = { x: 0, y: 0, z: 0 };

export function CreateReportScreen({
  position,
  weather,
  locating,
  climaLoading,
  error,
  onLocate,
  onCancel,
  onSaveReport,
}) {
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState(null);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const { acceleration, capturing, secondsLeft, sample, error: accelError, capture } =
    useAccelerometer({ duration: 3000 });

  const onCaptureMotion = async () => {
    const muestra = await capture();
    if (!muestra) toast.error('No recibimos lecturas del acelerómetro. Inténtalo de nuevo.');
  };

  const canNext = step === 1 ? !!position && !!weather : step === 2 ? !!sample : false;
  const canSave = !!position && !!weather && !!sample && !!category && description.trim().length > 0;

  const save = async () => {
    if (!canSave || !position || !weather || !sample || !category) return;
    setSaving(true);
    try {
      await onSaveReport({
        lat: position.latitude,
        lng: position.longitude,
        weather,
        accel: sample,
        category,
        description: description.trim(),
      });
    } catch {
      toast.error('No se pudo guardar el reporte. Revisa tu conexión e inténtalo de nuevo.');
      setSaving(false);
    }
  };

  const shown = capturing ? acceleration : sample ?? acceleration ?? CERO;
  const coords = position
    ? {
        lat: position.latitude.toFixed(4),
        lng: position.longitude.toFixed(4),
      }
    : { lat: '—', lng: '—' };

  return (
    <div className="flex min-h-full flex-col">
      <StepperHeader
        step={step}
        onBack={() => (step === 1 ? onCancel() : setStep(step - 1))}
      />

      <main
        key={step}
        className="flex-1 space-y-4 px-5 pb-6 animate-in fade-in slide-in-from-right-4 duration-300"
      >
        {step === 1 && (
          <>
            <div className="relative h-44 overflow-hidden rounded-3xl shadow-soft">
              {position ? (
                <MapView reports={[]} position={position} compact />
              ) : (
                <div className="map-canvas absolute inset-0 animate-pulse" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-card p-4 shadow-soft">
              <div>
                <p className="text-xs text-muted-foreground">Latitud</p>
                <p className="font-mono font-bold">{coords.lat}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Longitud</p>
                <p className="font-mono font-bold">{coords.lng}</p>
              </div>
            </div>

            {error ? (
              <div className="rounded-3xl bg-card p-6 text-center shadow-soft">
                <MapPinOff className="mx-auto size-10 text-destructive" />
                <p className="mt-3 font-semibold">{error}</p>
                <button
                  type="button"
                  onClick={onLocate}
                  disabled={locating}
                  className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-60"
                >
                  {locating ? 'Ubicando…' : 'Reintentar'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    icon: Thermometer,
                    label: 'Temperatura',
                    v: weather && `${weather.temperature}°C`,
                  },
                  { icon: Droplets, label: 'Humedad', v: weather && `${weather.humidity}%` },
                  {
                    icon: Mountain,
                    label: 'Elevación',
                    v: weather && weather.elevation != null && `${weather.elevation} m`,
                  },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl bg-card p-3 text-center shadow-soft">
                    <s.icon className="mx-auto size-5 text-primary" />
                    {s.v ? (
                      <p className="mt-1 font-bold">{s.v}</p>
                    ) : (
                      <div className="mx-auto mt-2 h-4 w-12 animate-pulse rounded bg-muted" />
                    )}
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>
            )}

            {(locating || climaLoading) && !error && (
              <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Obteniendo ubicación y clima…
              </p>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <button
              id="btn-capture-motion"
              type="button"
              onClick={onCaptureMotion}
              disabled={capturing}
              className="flex w-full flex-col items-center gap-3 rounded-3xl bg-card p-8 shadow-soft transition active:scale-[.98]"
            >
              {capturing ? (
                <div className="relative flex size-24 items-center justify-center">
                  <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="44" className="fill-none stroke-muted" strokeWidth="8" />
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      className="fill-none stroke-primary transition-all duration-300"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={276}
                      strokeDashoffset={276 * (1 - secondsLeft / 3)}
                    />
                  </svg>
                  <span className="text-3xl font-extrabold text-primary">
                    {Math.max(0, secondsLeft)}
                  </span>
                </div>
              ) : (
                <span className="flex size-24 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft">
                  <Activity className="size-10" />
                </span>
              )}
              <span className="font-bold">
                {capturing ? 'Capturando…' : sample ? 'Capturar de nuevo' : 'Capturar movimiento'}
              </span>
            </button>

            <div className="space-y-3 rounded-3xl bg-card p-5 shadow-soft">
              <AccelerometerMeter axis="X" value={shown.x} />
              <AccelerometerMeter axis="Y" value={shown.y} />
              <AccelerometerMeter axis="Z" value={shown.z} />
            </div>

            {accelError && <ErrorBanner message={accelError} />}

            {sample && !capturing && (
              <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-4 animate-in fade-in">
                <CheckCircle2 className="size-6 shrink-0 text-success" />
                <div className="min-w-0">
                  <p className="text-sm font-bold">Última lectura guardada</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    X: {sample.x.toFixed(2)} · Y: {sample.y.toFixed(2)} · Z: {sample.z.toFixed(2)}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-sm font-semibold">Categoría</p>
            <CategorySelector value={category} onChange={setCategory} />
            <div>
              <label htmlFor="description" className="text-sm font-semibold">
                Descripción breve
              </label>
              <textarea
                id="description"
                maxLength={200}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej. Sendero bloqueado por una rama caída"
                className="mt-1.5 w-full resize-none rounded-2xl border border-input bg-card p-4 text-sm shadow-soft outline-hidden focus:border-primary focus:ring-3 focus:ring-primary/20"
              />
              <p className="text-right text-xs text-muted-foreground">{description.length}/200</p>
            </div>
            <ReportSummary
              lat={position?.latitude ?? 0}
              lng={position?.longitude ?? 0}
              weather={weather}
              accel={sample}
            />
          </>
        )}
      </main>

      <footer className="sticky bottom-0 flex gap-3 border-t border-border bg-glass p-4 backdrop-blur-md">
        <button
          type="button"
          onClick={() => (step === 1 ? onCancel() : setStep(step - 1))}
          className="flex-1 rounded-2xl bg-muted py-3.5 font-bold"
        >
          Atrás
        </button>
        {step < 3 ? (
          <button
            type="button"
            disabled={!canNext}
            onClick={() => setStep(step + 1)}
            className="flex-[2] rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground disabled:opacity-40"
          >
            Siguiente
          </button>
        ) : (
          <button
            id="btn-save-report"
            type="button"
            disabled={!canSave || saving}
            onClick={save}
            className="flex flex-[2] items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-bold text-accent-foreground shadow-accent disabled:opacity-40 disabled:shadow-none"
          >
            {saving && <Loader2 className="size-5 animate-spin" />} Guardar reporte
          </button>
        )}
      </footer>
    </div>
  );
}
