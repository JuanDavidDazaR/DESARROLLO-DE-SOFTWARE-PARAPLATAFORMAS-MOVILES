import { ArrowLeft } from 'lucide-react';

const LABELS = ['Ubicación', 'Movimiento', 'Descripción'];

export function StepperHeader({ step, onBack }) {
  return (
    <header className="sticky top-0 z-10 bg-background/90 px-5 pb-4 pt-6 backdrop-blur-md">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          aria-label="Volver"
          onClick={onBack}
          className="rounded-full bg-card p-2.5 shadow-soft"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-muted-foreground">Paso {step} de 3</p>
          <h1 className="truncate text-lg font-bold">{LABELS[step - 1]}</h1>
        </div>
      </div>
      <div className="flex gap-2">
        {LABELS.map((l, i) => (
          <div key={l} className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full bg-primary transition-all duration-500 ${i < step ? 'w-full' : 'w-0'}`}
            />
          </div>
        ))}
      </div>
    </header>
  );
}
