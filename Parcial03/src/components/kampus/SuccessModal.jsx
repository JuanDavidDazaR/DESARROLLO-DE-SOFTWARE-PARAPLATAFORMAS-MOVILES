import { Check } from 'lucide-react';

export function SuccessModal({ onViewMap }) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-foreground/30 p-6 backdrop-blur-sm animate-in fade-in">
      <div className="w-full rounded-3xl bg-card p-8 text-center shadow-soft animate-in zoom-in-95">
        <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-success/15 animate-ka-pop">
          <div className="flex size-14 items-center justify-center rounded-full bg-success text-primary-foreground">
            <Check className="size-8" strokeWidth={3} />
          </div>
        </div>
        <h2 className="mt-5 text-2xl font-extrabold">¡Reporte guardado!</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Gracias por cuidar tu campus. Tu reporte ya es visible en el mapa.
        </p>
        <button
          id="btn-view-map"
          type="button"
          onClick={onViewMap}
          className="mt-6 w-full rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground"
        >
          Ver en el mapa
        </button>
      </div>
    </div>
  );
}
