export function WeatherChip({ weather }) {
  return (
    <div className="rounded-full border border-card/60 bg-glass px-4 py-2 text-xs font-semibold text-foreground shadow-soft backdrop-blur-md">
      🌡 {weather.temperature}°C · 💧 {weather.humidity}% ·{' '}
      {weather.elevation != null ? `⛰ ${weather.elevation} m` : '⛰ —'}
    </div>
  );
}
