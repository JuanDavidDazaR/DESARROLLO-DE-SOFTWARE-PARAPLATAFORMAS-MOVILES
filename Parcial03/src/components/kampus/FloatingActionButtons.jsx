import { LocateFixed, Plus } from 'lucide-react';

export function FloatingActionButtons({ onLocate, onNewReport, locating = false }) {
  return (
    <>
      <button
        id="btn-locate"
        type="button"
        aria-label="Ubicarme"
        onClick={onLocate}
        disabled={locating}
        className="absolute bottom-28 right-5 z-20 flex size-14 items-center justify-center rounded-full bg-glass text-primary shadow-soft backdrop-blur-md transition active:scale-95 disabled:opacity-60"
      >
        {locating ? (
          <span className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        ) : (
          <LocateFixed className="size-6" />
        )}
      </button>
      <button
        id="btn-new-report"
        type="button"
        onClick={onNewReport}
        className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-accent px-7 py-4 font-bold text-accent-foreground shadow-accent transition active:scale-95"
      >
        <Plus className="size-5" strokeWidth={3} /> Nuevo reporte
      </button>
    </>
  );
}
