import { useCallback, useState } from 'react';
import { Geolocation } from '@capacitor/geolocation';

const clasificarError = (err) => {
  const msg = String(err?.message ?? err ?? '');
  if (err?.code === 1 || /denied|permission|permiso/i.test(msg)) {
    return {
      tipo: 'permiso',
      mensaje:
        'Necesitamos acceso a tu ubicación. Activa el permiso de ubicación y vuelve a intentarlo.',
    };
  }
  return {
    tipo: 'gps',
    mensaje: 'No pudimos obtener tu ubicación. Revisa que el GPS esté activo e inténtalo de nuevo.',
  };
};

// Basado en el hook de la Clase 08/10
export const useGeolocation = () => {
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getCurrentLocation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pos = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 15000,
      });
      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
      };
      setPosition(coords);
      return coords;
    } catch (err) {
      setError(clasificarError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { position, loading, error, getCurrentLocation };
};
