import { AlertCircle, RotateCw } from 'lucide-react';

export function ErrorBanner({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive animate-in fade-in"
    >
      <AlertCircle className="size-5 shrink-0" />
      <p className="min-w-0 flex-1 font-medium">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="flex shrink-0 items-center gap-1 rounded-full bg-destructive px-3 py-1.5 text-xs font-bold text-destructive-foreground"
        >
          <RotateCw className="size-3.5" /> Reintentar
        </button>
      )}
    </div>
  );
}
