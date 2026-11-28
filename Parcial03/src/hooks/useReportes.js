import { useCallback, useEffect, useState } from 'react';
import { crearReporte, listarReportes } from '../services/reportes';

export const useReportes = () => {
  const [reportes, setReportes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setReportes(await listarReportes());
    } catch (err) {
      setError('No se pudieron cargar los reportes.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Al abrir la app se cargan de nuevo desde Supabase
  useEffect(() => {
    cargar();
  }, [cargar]);

  // Guarda en Supabase y agrega el marcador al mapa
  const agregar = useCallback(async (payload) => {
    const nuevo = await crearReporte(payload);
    setReportes((prev) => [nuevo, ...prev]);
    return nuevo;
  }, []);

  return { reportes, loading, error, cargar, agregar };
};
