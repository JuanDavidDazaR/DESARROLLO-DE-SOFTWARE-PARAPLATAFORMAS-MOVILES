import { useCallback, useEffect, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { CapacitorAccelerometer } from '@capgo/capacitor-accelerometer';

// El plugin nativo entrega la aceleración en G's; se convierte a m/s² para que
// las lecturas coincidan con el ejemplo del parcial (gravedad ≈ 9.81).
const G = 9.80665;

const esValida = (a) =>
  a && [a.x, a.y, a.z].every((v) => typeof v === 'number' && Number.isFinite(v));

const desdePlugin = (m) => ({
  x: (m.x ?? 0) * G,
  y: (m.y ?? 0) * G,
  z: (m.z ?? 0) * G,
});

const desdeWeb = (acc) => ({
  x: Number(acc.x),
  y: Number(acc.y),
  z: Number(acc.z),
});

/**
 * Inicia el plugin nativo (SensorManager en Android / Core Motion en iOS).
 * Devuelve una función para detenerlo.
 */
const iniciarNativo = async (onSample) => {
  const { isAvailable } = await CapacitorAccelerometer.isAvailable();
  if (!isAvailable) throw new Error('SIN_PLUGIN_NATIVO');

  let permiso = null;
  try {
    permiso = await CapacitorAccelerometer.requestPermissions();
  } catch {
    // Algunos WebView no implementan permisos; se intenta igualmente
  }
  if (permiso?.accelerometer === 'denied') throw new Error('SIN_PERMISO');

  let handle = null;
  try {
    handle = await CapacitorAccelerometer.addListener('measurement', (m) => {
      onSample(desdePlugin(m));
    });
    await CapacitorAccelerometer.startMeasurementUpdates();
  } catch (err) {
    if (handle) {
      try {
        await handle.remove();
      } catch {
        // sin listener que quitar
      }
    }
    throw err;
  }

  return async () => {
    try {
      await handle.remove();
    } catch {
      // ya estaba cerrado
    }
    try {
      await CapacitorAccelerometer.stopMeasurementUpdates();
    } catch {
      // nada que detener
    }
  };
};

/**
 * Camino web/WebView: exactamente el mismo `devicemotion` que usaba
 * @capacitor/motion, que es el que funcionaba en tu celular. No se exige
 * DeviceMotionEvent ni permisos para no bloquear el WebView de Android.
 */
const iniciarWeb = async (onSample) => {
  const DeviceMotion = typeof window !== 'undefined' ? window.DeviceMotionEvent : null;

  if (DeviceMotion && typeof DeviceMotion.requestPermission === 'function') {
    try {
      const estado = await DeviceMotion.requestPermission();
      if (estado !== 'granted') throw new Error('SIN_PERMISO');
    } catch (err) {
      // Si el permiso falla por algo distinto a una denegación, seguimos:
      // hay WebViews que no implementan requestPermission.
      if (err?.message === 'SIN_PERMISO') throw err;
    }
  }

  const handler = (event) => {
    const acc = event.accelerationIncludingGravity ?? event.acceleration;
    if (!acc) return;

    const muestra = desdeWeb(acc);
    if (!esValida(muestra)) return;
    onSample(muestra);
  };

  window.addEventListener('devicemotion', handler);
  return () => window.removeEventListener('devicemotion', handler);
};

/**
 * Captura el acelerómetro durante `duration` ms, muestra los valores en vivo,
 * guarda la última muestra válida y detiene la escucha al terminar.
 */
export const useAccelerometer = ({ duration = 3000 } = {}) => {
  const [acceleration, setAcceleration] = useState({ x: 0, y: 0, z: 0 });
  const [capturing, setCapturing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sample, setSample] = useState(null);
  const [error, setError] = useState(null);

  const stopRef = useRef(null);
  const timerRef = useRef(null);
  const countdownRef = useRef(null);
  const lastValidRef = useRef(null);
  const capturingRef = useRef(false);

  const stop = useCallback(async () => {
    clearTimeout(timerRef.current);
    clearInterval(countdownRef.current);

    const stopListeners = stopRef.current;
    stopRef.current = null;
    if (stopListeners) {
      try {
        await stopListeners();
      } catch {
        // La escucha ya pudo haberse cerrado
      }
    }

    // Por si el plugin nativo quedó activo sin stop guardado
    try {
      await CapacitorAccelerometer.stopMeasurementUpdates();
    } catch {
      // En web puede no haber nada que detener
    }

    capturingRef.current = false;
    setCapturing(false);
  }, []);

  const capture = useCallback(async () => {
    if (capturingRef.current) return null;
    capturingRef.current = true;
    lastValidRef.current = null;

    setError(null);
    setSample(null);
    setSecondsLeft(Math.ceil(duration / 1000));
    setCapturing(true);

    const onSample = (muestra) => {
      if (!esValida(muestra)) return;
      lastValidRef.current = muestra;
      setAcceleration(muestra);
    };

    let failed = false;
    try {
      if (Capacitor.isNativePlatform()) {
        try {
          stopRef.current = await iniciarNativo(onSample);

          // Si el APK no trae el plugin nativo y no llega ninguna lectura,
          // se cambia al camino web que funcionaba antes.
          await new Promise((resolve) => setTimeout(resolve, 700));
          if (!lastValidRef.current) {
            const detenerNativo = stopRef.current;
            stopRef.current = null;
            if (detenerNativo) {
              try {
                await detenerNativo();
              } catch {
                // ignorar
              }
            }
            stopRef.current = await iniciarWeb(onSample);
          }
        } catch (err) {
          if (err?.message === 'SIN_PERMISO') throw err;
          stopRef.current = await iniciarWeb(onSample);
        }
      } else {
        // En un navegador, el sensor solo está disponible en contexto seguro
        // (HTTPS o localhost). Abrir el dev server por IP en HTTP lo bloquea.
        if (typeof window !== 'undefined' && window.isSecureContext === false) {
          throw new Error('SIN_CONTEXTO');
        }
        stopRef.current = await iniciarWeb(onSample);
      }

      const startedAt = Date.now();
      countdownRef.current = setInterval(() => {
        setSecondsLeft(Math.max(0, Math.ceil((duration - (Date.now() - startedAt)) / 1000)));
      }, 200);

      await new Promise((resolve) => {
        timerRef.current = setTimeout(resolve, duration);
      });
    } catch (err) {
      failed = true;
      if (err?.message === 'SIN_PERMISO') {
        setError('Activa el permiso de movimiento para este dispositivo e inténtalo de nuevo.');
      } else if (err?.message === 'SIN_CONTEXTO') {
        setError(
          'El navegador bloquea el acelerómetro en HTTP. Abre la app instalada (APK) o usa HTTPS.'
        );
      } else {
        setError('No se pudo acceder al acelerómetro. Inténtalo de nuevo.');
      }
    } finally {
      await stop(); // detiene la escucha al terminar
    }

    const ultima = lastValidRef.current;
    if (ultima) {
      setSample(ultima);
      return ultima;
    }
    if (!failed) {
      setError('No recibimos lecturas del acelerómetro. Mueve el teléfono e inténtalo de nuevo.');
    }
    return null;
  }, [duration, stop]);

  const reset = useCallback(() => {
    setSample(null);
    setError(null);
  }, []);

  // Limpieza al desmontar el componente
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return { acceleration, capturing, secondsLeft, sample, error, capture, reset };
};
