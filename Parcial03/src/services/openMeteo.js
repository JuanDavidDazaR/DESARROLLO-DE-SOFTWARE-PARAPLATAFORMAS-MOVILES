import { http } from './http';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const ELEVATION_URL = 'https://api.open-meteo.com/v1/elevation';

const timeout = () => AbortSignal.timeout?.(10000);

// Temperatura (°C) y humedad relativa (%) actuales para unas coordenadas
export async function getClima(latitude, longitude) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: 'temperature_2m,relative_humidity_2m',
  });

  const data = await http(`${FORECAST_URL}?${params}`, { signal: timeout() });

  const temperatura_c = data?.current?.temperature_2m;
  const humedad_pct = data?.current?.relative_humidity_2m;

  if (typeof temperatura_c !== 'number' || typeof humedad_pct !== 'number') {
    throw new Error('Respuesta de clima incompleta');
  }

  return { temperatura_c, humedad_pct };
}

// Elevación del terreno en metros
export async function getElevacion(latitude, longitude) {
  const params = new URLSearchParams({ latitude, longitude });
  const data = await http(`${ELEVATION_URL}?${params}`, { signal: timeout() });
  return data?.elevation?.[0] ?? null;
}
