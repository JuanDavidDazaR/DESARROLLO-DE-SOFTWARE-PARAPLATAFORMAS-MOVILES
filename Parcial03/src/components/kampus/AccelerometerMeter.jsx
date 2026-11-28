export function AccelerometerMeter({ axis, value, max = 12 }) {
  const pct = Math.min(100, (Math.abs(value) / max) * 100);
  return (
    <div className="flex items-center gap-3">
      <span className="w-5 text-sm font-bold text-primary">{axis}</span>
      <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-14 text-right font-mono text-sm font-semibold tabular-nums">
        {value.toFixed(2)}
      </span>
    </div>
  );
}
