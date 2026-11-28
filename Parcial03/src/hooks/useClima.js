import { useCallback, useRef, useState } from 'react';
import { getClima, getElevacion } from '../services/openMeteo';

export const useClima = () => {
  const [clima, setClima] = useState(null);
  const [elevacion, setElevacion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const ultimasCoords = useRef(null);
  const requestId = useRef(0);

  const consultar = useCallback(async (latitude, longitude) => {
    ultimasCoords.current = { latitude, longitude };
    const id = ++requestId.current;

    setLoading(true);
    setError(null);
    setClima(null);
    setElevacion(null);

    // Las dos consultas corren en paralelo (Promise.allSettled, Clase 11)
    const [resClima, resElev] = await Promise.allSettled([
      getClima(latitude, longitude),
      getElevacion(latitude, longitude),
    ]);

    // Si el usuario volvió a tocar "Ubicarme", se ignora la respuesta vieja
    if (id !== requestId.current) return;

    if (resClima.status === 'fulfilled') {
      setClima(resClima.value);
    } else {
      setError('No se pudo consultar el clima de este punto.');
    }

    if (resElev.status === 'fulfilled') {
      setElevacion(resElev.value);
    }

    setLoading(false);
  }, []);

  const reintentar = useCallback(() => {
    const c = ultimasCoords.current;
    if (c) consultar(c.latitude, c.longitude);
  }, [consultar]);

  return { clima, elevacion, loading, error, consultar, reintentar };
};
