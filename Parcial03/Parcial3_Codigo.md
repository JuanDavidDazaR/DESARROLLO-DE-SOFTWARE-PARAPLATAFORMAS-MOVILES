# Parcial 3 – App móvil "Reportes del Campus" (Ionic React + Supabase)

Todo el código está organizado por ruta de archivo: `### src/ruta/archivo.jsx` seguido de su código.
Está basado en lo visto en clase: **Clase 09** (Supabase: cliente y Auth), **Clase 08** (hooks `useGeolocation` y `useAccelerometer`), **Clase 10** (Leaflet / `MapComponent`), **Clase 11** (cliente `http` con `fetch` y `HttpError`), **Clase 04** (rutas con `IonReactRouter`) y **Diseño UI** (tema propio con `variables.css`).

---

## 0. Estructura de carpetas

```
.env
src/
├── main.jsx
├── App.jsx
├── lib/
│   └── supabase.js
├── context/
│   └── AuthContext.jsx
├── constants/
│   └── categorias.js
├── services/
│   ├── http.js
│   ├── openMeteo.js
│   └── reportes.js
├── hooks/
│   ├── useGeolocation.js
│   ├── useAccelerometer.js
│   ├── useClima.js
│   └── useReportes.js
├── components/
│   ├── MapView.jsx
│   ├── Banner.jsx
│   ├── AccelerometerCapture.jsx
│   └── CreateReportModal.jsx
├── pages/
│   ├── Login.jsx
│   └── Home.jsx
└── theme/
    ├── variables.css
    └── app.css
```

---

## 1. Instalación de dependencias

```bash
npm install @supabase/supabase-js
npm install leaflet react-leaflet
npm install @capacitor/geolocation @capacitor/motion
npx cap sync
```

> **Versión de react-leaflet:** `react-leaflet@5` requiere React 19. Si tu proyecto usa React 18, instala `npm install leaflet react-leaflet@4`.

---

## 2. Configuración de Supabase

### 2.1 Variables de entorno

#### `.env` (en la raíz del proyecto)

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_KEY=sb_publishable_xxxxxxxx
```

> Usa solo la **publishable key** (o anon). Nunca pongas la `secret` / `service_role` en el frontend.

### 2.2 SQL (Supabase → SQL Editor)

```sql
-- Tabla de reportes
create table reportes (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  user_id uuid references auth.users default auth.uid(),

  categoria text not null check (categoria in ('Obstáculo', 'Infraestructura', 'Otro')),
  descripcion text not null,

  latitud double precision not null,
  longitud double precision not null,

  accel_x double precision not null,
  accel_y double precision not null,
  accel_z double precision not null,

  temperatura_c double precision not null,
  humedad_pct double precision not null,

  -- Extra (opcional): permite mostrar la elevación en el detalle del marcador
  elevacion_m double precision
);

-- Seguridad (RLS)
alter table reportes enable row level security;

-- Todos los usuarios autenticados ven todos los reportes del campus
create policy "ver todos los reportes" on reportes
  for select to authenticated using (true);

-- Cada usuario solo crea reportes a su nombre
create policy "crear mis reportes" on reportes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
```

### 2.3 Auth

- Authentication → Sign In / Providers → **Email** habilitado.
- Para desarrollo puedes **desactivar "Confirm email"** (así el registro entra directo). Si lo dejas activo, el usuario debe confirmar el correo antes de ingresar.
- URL Configuration → Site URL = `http://localhost:5173`.

---

## 3. Permisos nativos (Capacitor)

#### `android/app/src/main/AndroidManifest.xml` (dentro de `<manifest>`)

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-feature android:name="android.hardware.location.gps" />
```

#### `ios/App/App/Info.plist` (solo si pruebas en iOS)

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Necesitamos tu ubicación para registrar el punto del reporte.</string>
<key>NSMotionUsageDescription</key>
<string>Necesitamos el acelerómetro para registrar el movimiento del reporte.</string>
```

Para probar: `npm run build && npx cap sync android && npx cap run android`.
El acelerómetro **no entrega datos en un computador**; pruébalo en el celular.

---

## 4. Código

### src/main.jsx

```jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const container = document.getElementById('root');
const root = createRoot(container);

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

---

### src/lib/supabase.js

```js
import { createClient } from '@supabase/supabase-js';

// Una sola instancia para toda la app (Clase 09)
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_KEY
);
```

---

### src/context/AuthContext.jsx

```jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Sesión guardada localmente (se conserva al cerrar y abrir la app)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // Escucha login / logout / refresco de token
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const register = async (email, password, nombre) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre } }, // metadatos del usuario
    });
    if (error) throw error;
    return data; // data.session es null si el correo debe confirmarse
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const value = {
    session,
    user: session?.user ?? null,
    loading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
```

---

### src/constants/categorias.js

```js
import {
  warningOutline,
  constructOutline,
  ellipsisHorizontalCircleOutline,
} from 'ionicons/icons';

export const CATEGORIAS = [
  {
    id: 'Obstáculo',
    color: '#E8833A',
    icon: warningOutline,
    hint: 'Sendero bloqueado, zona inundada',
  },
  {
    id: 'Infraestructura',
    color: '#2F6FB5',
    icon: constructOutline,
    hint: 'Luminaria dañada, banca rota',
  },
  {
    id: 'Otro',
    color: '#7A5CA8',
    icon: ellipsisHorizontalCircleOutline,
    hint: 'Cualquier otro hallazgo',
  },
];

export const getCategoria = (id) =>
  CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[CATEGORIAS.length - 1];
```

---

### src/services/http.js

```js
// Cliente HTTP reutilizable con fetch (Clase 11)
export class HttpError extends Error {
  constructor(status, data) {
    super(data?.reason ?? data?.message ?? `HTTP ${status}`);
    this.name = 'HttpError';
    this.status = status;
    this.data = data;
  }
}

export async function http(url, { method = 'GET', body, headers, ...rest } = {}) {
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body && !(body instanceof FormData) && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
    ...rest,
  });

  // fetch NO lanza error con 404 / 500: siempre se revisa res.ok
  if (!res.ok) throw new HttpError(res.status, await res.json().catch(() => null));
  return res.status === 204 ? null : res.json();
}
```

---

### src/services/openMeteo.js

```js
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
```

---

### src/services/reportes.js

```js
import { supabase } from '../lib/supabase';

export async function listarReportes() {
  const { data, error } = await supabase
    .from('reportes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function crearReporte(payload) {
  const { data, error } = await supabase
    .from('reportes')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data;
}
```

---

### src/hooks/useGeolocation.js

```js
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
```

---

### src/hooks/useAccelerometer.js

```js
import { useCallback, useEffect, useRef, useState } from 'react';
import { Motion } from '@capacitor/motion';

const esValida = (a) =>
  a && [a.x, a.y, a.z].every((v) => typeof v === 'number' && Number.isFinite(v));

/**
 * Basado en el hook de la Clase 08 (Motion.addListener("accel")).
 * capture(): escucha el acelerómetro durante `duration` ms, muestra los valores
 * en vivo, guarda la última muestra válida y detiene la escucha al terminar.
 */
export const useAccelerometer = ({ duration = 3000 } = {}) => {
  const [acceleration, setAcceleration] = useState({ x: 0, y: 0, z: 0 });
  const [capturing, setCapturing] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sample, setSample] = useState(null);
  const [error, setError] = useState(null);

  const listenerRef = useRef(null);
  const timerRef = useRef(null);
  const countdownRef = useRef(null);
  const lastValidRef = useRef(null);
  const capturingRef = useRef(false);

  const stop = useCallback(async () => {
    clearTimeout(timerRef.current);
    clearInterval(countdownRef.current);
    if (listenerRef.current) {
      await listenerRef.current.remove();
      listenerRef.current = null;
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

    let failed = false;
    try {
      listenerRef.current = await Motion.addListener('accel', (event) => {
        // Se usa la aceleración con gravedad: cambia al mover el teléfono
        // y no queda en 0 cuando está quieto.
        const acc = event.accelerationIncludingGravity ?? event.acceleration;
        if (!esValida(acc)) return;

        const muestra = { x: acc.x, y: acc.y, z: acc.z };
        lastValidRef.current = muestra;
        setAcceleration(muestra);
      });

      const startedAt = Date.now();
      countdownRef.current = setInterval(() => {
        setSecondsLeft(Math.max(0, Math.ceil((duration - (Date.now() - startedAt)) / 1000)));
      }, 200);

      await new Promise((resolve) => {
        timerRef.current = setTimeout(resolve, duration);
      });
    } catch (err) {
      failed = true;
      setError('No se pudo acceder al acelerómetro. Inténtalo de nuevo.');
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
```

---

### src/hooks/useClima.js

```js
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
```

---

### src/hooks/useReportes.js

```js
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
```

---

### src/components/Banner.jsx

```jsx
const Banner = ({ message, onRetry }) => (
  <div className="banner" role="alert">
    <span>{message}</span>
    {onRetry && <button onClick={onRetry}>Reintentar</button>}
  </div>
);

export default Banner;
```

---

### src/components/MapView.jsx

```jsx
import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { getCategoria } from '../constants/categorias';

const CENTRO_POR_DEFECTO = [3.4516, -76.532]; // Cali

// Marcadores propios (evita el problema de los íconos por defecto de Leaflet con Vite)
const iconosPin = {};
const pinIcon = (color) => {
  if (!iconosPin[color]) {
    iconosPin[color] = L.divIcon({
      className: 'pin-wrapper',
      html: `<span class="pin" style="--pin-color:${color}"></span>`,
      iconSize: [28, 36],
      iconAnchor: [14, 34],
      popupAnchor: [0, -32],
    });
  }
  return iconosPin[color];
};

const meIcon = L.divIcon({
  className: 'pin-wrapper',
  html: '<span class="me-dot"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

// Ajusta el mapa dentro de la página de Ionic y lo centra en la posición del usuario
const MapController = ({ position }) => {
  const map = useMap();

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 250);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    if (position) {
      map.flyTo([position.latitude, position.longitude], 18, { duration: 0.8 });
    }
  }, [map, position]);

  return null;
};

const formatearFecha = (iso) =>
  new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

const MapView = ({ reportes, position }) => {
  return (
    <MapContainer center={CENTRO_POR_DEFECTO} zoom={15} className="map-container" zoomControl={false}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap"
      />
      <MapController position={position} />

      {/* Un marcador por cada reporte guardado en Supabase */}
      {reportes.map((r) => {
        const cat = getCategoria(r.categoria);
        return (
          <Marker key={r.id} position={[r.latitud, r.longitud]} icon={pinIcon(cat.color)}>
            <Popup>
              <div className="popup">
                <span className="popup__cat" style={{ background: cat.color }}>
                  {r.categoria}
                </span>
                <p className="popup__desc">{r.descripcion}</p>
                <p className="popup__row">🗓 {formatearFecha(r.created_at)}</p>
                <p className="popup__row">🌡 {Number(r.temperatura_c).toFixed(1)} °C</p>
                <p className="popup__row">💧 {Number(r.humedad_pct).toFixed(0)} %</p>
                {r.elevacion_m != null && (
                  <p className="popup__row">⛰ {Number(r.elevacion_m).toFixed(0)} m s. n. m.</p>
                )}
              </div>
            </Popup>
          </Marker>
        );
      })}

      {/* Marcador temporal de "Ubicarme" */}
      {position && <Marker position={[position.latitude, position.longitude]} icon={meIcon} />}
    </MapContainer>
  );
};

export default MapView;
```

---

### src/components/AccelerometerCapture.jsx

```jsx
import { IonButton, IonIcon, IonSpinner } from '@ionic/react';
import { pulseOutline } from 'ionicons/icons';
import { useAccelerometer } from '../hooks/useAccelerometer';

const AccelerometerCapture = ({ onCaptured, disabled }) => {
  const { acceleration, capturing, secondsLeft, sample, error, capture } = useAccelerometer({
    duration: 3000,
  });

  const handleCapture = async () => {
    const muestra = await capture();
    if (muestra) onCaptured(muestra);
  };

  // Mientras captura se ven los valores en vivo; luego, la última muestra guardada
  const mostrados = capturing ? acceleration : sample ?? acceleration;

  return (
    <div className="accel">
      <div className="accel__grid">
        {['x', 'y', 'z'].map((eje) => (
          <div key={eje} className={`accel__cell ${capturing ? 'accel__cell--live' : ''}`}>
            <span className="accel__axis">{eje.toUpperCase()}</span>
            <strong>{mostrados[eje].toFixed(2)}</strong>
          </div>
        ))}
      </div>

      {capturing && (
        <p className="hint">
          <IonSpinner name="dots" /> Mueve el teléfono… {secondsLeft}s
        </p>
      )}
      {!capturing && sample && <p className="hint hint--ok">Última muestra guardada ✓</p>}
      {error && <p className="msg msg--error">{error}</p>}

      <IonButton
        expand="block"
        className="btn-soft"
        onClick={handleCapture}
        disabled={disabled || capturing}
      >
        <IonIcon slot="start" icon={pulseOutline} />
        {sample ? 'Capturar de nuevo' : 'Capturar movimiento'}
      </IonButton>
    </div>
  );
};

export default AccelerometerCapture;
```

---

### src/components/CreateReportModal.jsx

```jsx
import { useState } from 'react';
import { IonButton, IonContent, IonIcon, IonModal, IonSpinner, IonTextarea } from '@ionic/react';
import {
  checkmarkCircle,
  closeOutline,
  locateOutline,
  thermometerOutline,
  triangleOutline,
  waterOutline,
} from 'ionicons/icons';
import AccelerometerCapture from './AccelerometerCapture';
import { CATEGORIAS } from '../constants/categorias';

const Step = ({ number, title, done, disabled, children }) => (
  <section className={`step ${done ? 'step--done' : ''} ${disabled ? 'step--disabled' : ''}`}>
    <header className="step__header">
      <span className="step__badge">
        {done ? <IonIcon icon={checkmarkCircle} /> : number}
      </span>
      <h3>{title}</h3>
    </header>
    <div className="step__body">{children}</div>
  </section>
);

const CreateReportModal = ({
  isOpen,
  onClose,
  position,
  locating,
  geoError,
  onUbicar,
  clima,
  elevacion,
  climaLoading,
  climaError,
  onRetryClima,
  onGuardar,
}) => {
  const [accel, setAccel] = useState(null);
  const [categoria, setCategoria] = useState(null);
  const [descripcion, setDescripcion] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  // Paso 1: ubicación + clima | Paso 2: acelerómetro | Paso 3: categoría + descripción
  const paso1 = Boolean(position && clima);
  const paso2 = Boolean(accel);
  const paso3 = Boolean(categoria && descripcion.trim().length >= 3);

  // Se guarda SOLO cuando todos los datos están completos
  const puedeGuardar = paso1 && paso2 && paso3 && !saving;

  const resetBorrador = () => {
    setAccel(null);
    setCategoria(null);
    setDescripcion('');
    setSaveError(null);
    setSaving(false);
  };

  const handleDismiss = () => {
    resetBorrador();
    onClose();
  };

  const handleGuardar = async () => {
    if (!puedeGuardar) return;
    setSaving(true);
    setSaveError(null);
    try {
      await onGuardar({ categoria, descripcion: descripcion.trim(), accel });
      resetBorrador();
    } catch (err) {
      setSaveError('No se pudo guardar el reporte. Revisa tu conexión e inténtalo de nuevo.');
      setSaving(false);
    }
  };

  return (
    <IonModal
      isOpen={isOpen}
      onDidDismiss={handleDismiss}
      initialBreakpoint={0.92}
      breakpoints={[0, 0.92]}
      className="report-modal"
    >
      <IonContent className="report-content">
        <div className="modal-head">
          <div>
            <p className="modal-eyebrow">Nuevo reporte</p>
            <h2>¿Qué encontraste?</h2>
          </div>
          <button className="icon-btn icon-btn--flat" onClick={handleDismiss} aria-label="Cerrar">
            <IonIcon icon={closeOutline} />
          </button>
        </div>

        {/* ---------- Paso 1: ubicación y clima ---------- */}
        <Step number={1} title="Ubicación y clima" done={paso1}>
          {!position ? (
            <>
              <p className="hint">Primero necesitamos saber dónde estás.</p>
              {geoError && <p className="msg msg--error">{geoError.mensaje}</p>}
              <IonButton expand="block" className="btn-soft" onClick={onUbicar} disabled={locating}>
                {locating ? <IonSpinner name="dots" /> : <IonIcon slot="start" icon={locateOutline} />}
                {geoError ? 'Reintentar ubicación' : 'Ubicarme'}
              </IonButton>
            </>
          ) : (
            <>
              <p className="coords">
                {position.latitude.toFixed(5)}, {position.longitude.toFixed(5)}
              </p>

              {climaLoading && (
                <p className="hint">
                  <IonSpinner name="dots" /> Consultando clima…
                </p>
              )}

              {climaError && (
                <>
                  <p className="msg msg--error">{climaError}</p>
                  <IonButton expand="block" className="btn-soft" onClick={onRetryClima}>
                    Reintentar clima
                  </IonButton>
                </>
              )}

              {clima && (
                <div className="metrics">
                  <div className="metric">
                    <IonIcon icon={thermometerOutline} />
                    <strong>{clima.temperatura_c.toFixed(1)} °C</strong>
                    <span>Temperatura</span>
                  </div>
                  <div className="metric">
                    <IonIcon icon={waterOutline} />
                    <strong>{clima.humedad_pct.toFixed(0)} %</strong>
                    <span>Humedad</span>
                  </div>
                  <div className="metric">
                    <IonIcon icon={triangleOutline} />
                    <strong>{elevacion != null ? `${Math.round(elevacion)} m` : '—'}</strong>
                    <span>Elevación</span>
                  </div>
                </div>
              )}

              <button className="link-btn" onClick={onUbicar} disabled={locating}>
                {locating ? 'Actualizando…' : 'Actualizar mi ubicación'}
              </button>
            </>
          )}
        </Step>

        {/* ---------- Paso 2: acelerómetro ---------- */}
        <Step number={2} title="Medir el movimiento" done={paso2} disabled={!paso1}>
          <AccelerometerCapture onCaptured={setAccel} disabled={!paso1} />
        </Step>

        {/* ---------- Paso 3: categoría y descripción ---------- */}
        <Step number={3} title="Describir el hallazgo" done={paso3} disabled={!paso2}>
          <div className="cat-grid">
            {CATEGORIAS.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={!paso2}
                className={`cat-tile ${categoria === c.id ? 'cat-tile--active' : ''}`}
                style={{ '--cat-color': c.color }}
                onClick={() => setCategoria(c.id)}
              >
                <IonIcon icon={c.icon} />
                <strong>{c.id}</strong>
                <small>{c.hint}</small>
              </button>
            ))}
          </div>

          <IonTextarea
            className="field"
            label="Descripción breve"
            labelPlacement="stacked"
            fill="outline"
            placeholder="Ej: Árbol caído sobre el sendero"
            rows={3}
            maxlength={200}
            counter
            disabled={!paso2}
            value={descripcion}
            onIonInput={(e) => setDescripcion(e.detail.value ?? '')}
          />
        </Step>

        {saveError && <p className="msg msg--error">{saveError}</p>}

        <IonButton expand="block" className="btn-main" disabled={!puedeGuardar} onClick={handleGuardar}>
          {saving ? <IonSpinner name="dots" /> : saveError ? 'Reintentar guardado' : 'Guardar reporte'}
        </IonButton>
      </IonContent>
    </IonModal>
  );
};

export default CreateReportModal;
```

---

### src/pages/Login.jsx

```jsx
import { useState } from 'react';
import { IonButton, IonContent, IonIcon, IonInput, IonPage, IonSpinner } from '@ionic/react';
import { locationSharp } from 'ionicons/icons';
import { useAuth } from '../context/AuthContext';

const traducirError = (err) => {
  const msg = String(err?.message ?? '');
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(msg)) return 'Confirma tu correo antes de ingresar.';
  if (/already registered/i.test(msg)) return 'Este correo ya está registrado.';
  if (/at least 6/i.test(msg)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/valid email|invalid email/i.test(msg)) return 'Ingresa un correo válido.';
  if (/rate limit/i.test(msg)) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  if (/network|failed to fetch/i.test(msg)) return 'Sin conexión. Revisa tu internet.';
  return 'Ocurrió un error. Inténtalo de nuevo.';
};

const Login = () => {
  const { login, register } = useAuth();

  const [modo, setModo] = useState('login'); // 'login' | 'registro'
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  const cambiarModo = (nuevo) => {
    setModo(nuevo);
    setError(null);
    setInfo(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password) {
      setError('Completa el correo y la contraseña.');
      return;
    }

    setLoading(true);
    try {
      if (modo === 'login') {
        await login(email.trim(), password);
        // AuthContext actualiza la sesión y App redirige al mapa
      } else {
        const data = await register(email.trim(), password, nombre.trim());
        if (!data.session) {
          setInfo('Te enviamos un correo para confirmar tu cuenta. Luego inicia sesión.');
          setModo('login');
          setPassword('');
        }
      }
    } catch (err) {
      setError(traducirError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <IonPage>
      <IonContent fullscreen className="login-content">
        <div className="login-hero">
          <div className="login-logo">
            <IonIcon icon={locationSharp} />
          </div>
          <h1>Reportes del Campus</h1>
          <p>Avisa de un sendero bloqueado, una zona inundada o una luminaria dañada.</p>
        </div>

        <div className="login-card">
          <div className="login-tabs">
            <button
              type="button"
              className={modo === 'login' ? 'is-active' : ''}
              onClick={() => cambiarModo('login')}
            >
              Ingresar
            </button>
            <button
              type="button"
              className={modo === 'registro' ? 'is-active' : ''}
              onClick={() => cambiarModo('registro')}
            >
              Registrarme
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            {modo === 'registro' && (
              <IonInput
                className="field"
                label="Nombre"
                labelPlacement="stacked"
                fill="outline"
                placeholder="Tu nombre"
                value={nombre}
                onIonInput={(e) => setNombre(e.detail.value ?? '')}
              />
            )}

            <IonInput
              className="field"
              label="Correo"
              labelPlacement="stacked"
              fill="outline"
              type="email"
              inputmode="email"
              autocomplete="email"
              placeholder="tucorreo@uao.edu.co"
              value={email}
              onIonInput={(e) => setEmail(e.detail.value ?? '')}
            />

            <IonInput
              className="field"
              label="Contraseña"
              labelPlacement="stacked"
              fill="outline"
              type="password"
              autocomplete={modo === 'login' ? 'current-password' : 'new-password'}
              placeholder="Mínimo 6 caracteres"
              value={password}
              onIonInput={(e) => setPassword(e.detail.value ?? '')}
            />

            {error && <p className="msg msg--error">{error}</p>}
            {info && <p className="msg msg--info">{info}</p>}

            <IonButton type="submit" expand="block" className="btn-main" disabled={loading}>
              {loading ? <IonSpinner name="dots" /> : modo === 'login' ? 'Ingresar' : 'Crear cuenta'}
            </IonButton>
          </form>
        </div>
      </IonContent>
    </IonPage>
  );
};

export default Login;
```

---

### src/pages/Home.jsx

```jsx
import { useState } from 'react';
import { IonContent, IonIcon, IonPage, IonSpinner, IonToast } from '@ionic/react';
import {
  addOutline,
  locateOutline,
  logOutOutline,
  thermometerOutline,
  triangleOutline,
  waterOutline,
} from 'ionicons/icons';

import MapView from '../components/MapView';
import Banner from '../components/Banner';
import CreateReportModal from '../components/CreateReportModal';
import { useAuth } from '../context/AuthContext';
import { useGeolocation } from '../hooks/useGeolocation';
import { useClima } from '../hooks/useClima';
import { useReportes } from '../hooks/useReportes';

const Home = () => {
  const { user, logout } = useAuth();

  const { position, loading: locating, error: geoError, getCurrentLocation } = useGeolocation();
  const {
    clima,
    elevacion,
    loading: climaLoading,
    error: climaError,
    consultar,
    reintentar: reintentarClima,
  } = useClima();
  const {
    reportes,
    loading: loadingReportes,
    error: reportesError,
    cargar,
    agregar,
  } = useReportes();

  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // "Ubicarme": obtiene la ubicación, centra el mapa y consulta Open-Meteo para ese punto
  const handleUbicarme = async () => {
    const coords = await getCurrentLocation();
    if (coords) consultar(coords.latitude, coords.longitude);
  };

  const handleGuardar = async ({ categoria, descripcion, accel }) => {
    await agregar({
      user_id: user.id,
      categoria,
      descripcion,
      latitud: position.latitude,
      longitud: position.longitude,
      accel_x: accel.x,
      accel_y: accel.y,
      accel_z: accel.z,
      temperatura_c: clima.temperatura_c,
      humedad_pct: clima.humedad_pct,
      elevacion_m: elevacion,
    });

    setModalOpen(false);
    setToast('Reporte guardado correctamente ✓');
  };

  return (
    <IonPage>
      <IonContent fullscreen scrollY={false}>
        <div className="map-wrap">
          <MapView reportes={reportes} position={position} />
        </div>

        {/* Barra superior flotante */}
        <header className="topbar">
          <div>
            <p className="topbar__eyebrow">Campus</p>
            <h1 className="topbar__title">Reportes</h1>
          </div>
          <div className="topbar__right">
            <span className="count-pill">
              {loadingReportes ? <IonSpinner name="dots" /> : `${reportes.length} reportes`}
            </span>
            <button className="icon-btn" onClick={logout} aria-label="Cerrar sesión">
              <IonIcon icon={logOutOutline} />
            </button>
          </div>
        </header>

        {/* Avisos y clima del punto */}
        <div className="overlay-stack">
          {geoError && <Banner message={geoError.mensaje} onRetry={handleUbicarme} />}
          {reportesError && <Banner message={reportesError} onRetry={cargar} />}
          {climaError && <Banner message={climaError} onRetry={reintentarClima} />}

          {position && clima && (
            <div className="weather-chip">
              <span>
                <IonIcon icon={thermometerOutline} /> {clima.temperatura_c.toFixed(1)} °C
              </span>
              <span>
                <IonIcon icon={waterOutline} /> {clima.humedad_pct.toFixed(0)} %
              </span>
              <span>
                <IonIcon icon={triangleOutline} /> {elevacion != null ? `${Math.round(elevacion)} m` : '—'}
              </span>
            </div>
          )}
        </div>

        {/* Botones inferiores */}
        <div className="fab-row">
          <button className="fab-btn" onClick={handleUbicarme} disabled={locating}>
            {locating ? <IonSpinner name="dots" /> : <IonIcon icon={locateOutline} />}
            Ubicarme
          </button>
          <button className="fab-btn fab-btn--primary" onClick={() => setModalOpen(true)}>
            <IonIcon icon={addOutline} />
            Nuevo reporte
          </button>
        </div>

        <CreateReportModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          position={position}
          locating={locating}
          geoError={geoError}
          onUbicar={handleUbicarme}
          clima={clima}
          elevacion={elevacion}
          climaLoading={climaLoading}
          climaError={climaError}
          onRetryClima={reintentarClima}
          onGuardar={handleGuardar}
        />

        <IonToast
          isOpen={Boolean(toast)}
          message={toast ?? ''}
          duration={2500}
          position="top"
          color="success"
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Home;
```

---

### src/App.jsx

```jsx
import { IonApp, IonRouterOutlet, IonSpinner, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Redirect, Route } from 'react-router-dom';

/* CSS base de Ionic */
import '@ionic/react/css/core.css';
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Leaflet + tema propio */
import 'leaflet/dist/leaflet.css';
import './theme/variables.css';
import './theme/app.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Home from './pages/Home';

setupIonicReact();

const AppRoutes = () => {
  const { session, loading } = useAuth();

  // Mientras se lee la sesión guardada
  if (loading) {
    return (
      <div className="splash">
        <IonSpinner name="crescent" />
      </div>
    );
  }

  return (
    <IonReactRouter>
      <IonRouterOutlet>
        <Route exact path="/login">
          {session ? <Redirect to="/home" /> : <Login />}
        </Route>
        <Route exact path="/home">
          {session ? <Home /> : <Redirect to="/login" />}
        </Route>
        <Route exact path="/">
          <Redirect to={session ? '/home' : '/login'} />
        </Route>
      </IonRouterOutlet>
    </IonReactRouter>
  );
};

const App = () => (
  <IonApp>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </IonApp>
);

export default App;
```

---

### src/theme/variables.css

```css
/* Paleta propia (generada con Ionic Color Generator): verde bosque + ámbar */
:root {
  --ion-font-family: 'Plus Jakarta Sans', -apple-system, 'Segoe UI', Roboto, sans-serif;

  --ion-color-primary: #14705a;
  --ion-color-primary-rgb: 20, 112, 90;
  --ion-color-primary-contrast: #ffffff;
  --ion-color-primary-contrast-rgb: 255, 255, 255;
  --ion-color-primary-shade: #126350;
  --ion-color-primary-tint: #2d7f6b;

  --ion-color-secondary: #f2a93b;
  --ion-color-secondary-rgb: 242, 169, 59;
  --ion-color-secondary-contrast: #1d2b27;
  --ion-color-secondary-contrast-rgb: 29, 43, 39;
  --ion-color-secondary-shade: #d59534;
  --ion-color-secondary-tint: #f3b24f;

  --ion-background-color: #f6f3ec;
  --ion-background-color-rgb: 246, 243, 236;
  --ion-text-color: #1d2b27;
  --ion-text-color-rgb: 29, 43, 39;
}
```

---

### src/theme/app.css

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

:root {
  --verde: #14705a;
  --verde-oscuro: #0d4d3e;
  --ambar: #f2a93b;
  --crema: #f6f3ec;
  --tinta: #1d2b27;
  --gris: #6b7a75;
  --borde: #dcd6c8;
  --error: #c0392b;
  --radio: 18px;
  --sombra: 0 8px 24px rgba(13, 77, 62, 0.18);
}

.splash {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--crema);
}

/* ---------- Botones y mensajes reutilizables ---------- */
.btn-main {
  --background: var(--verde);
  --border-radius: 16px;
  --box-shadow: var(--sombra);
  height: 52px;
  font-weight: 700;
  margin-top: 14px;
}

.btn-soft {
  --background: #e4efe9;
  --color: var(--verde-oscuro);
  --border-radius: 14px;
  --box-shadow: none;
  font-weight: 700;
  margin: 10px 0 0;
}

.field {
  --border-radius: 14px;
  --border-color: var(--borde);
  --highlight-color-focused: var(--verde);
  margin-bottom: 14px;
}

.msg {
  margin: 10px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
}
.msg--error {
  background: #fbe9e7;
  color: var(--error);
}
.msg--info {
  background: #e4efe9;
  color: var(--verde-oscuro);
}

.hint {
  margin: 8px 0 0;
  font-size: 13px;
  color: var(--gris);
  display: flex;
  align-items: center;
  gap: 6px;
}
.hint--ok {
  color: var(--verde);
  font-weight: 700;
}

.icon-btn {
  width: 42px;
  height: 42px;
  border: 0;
  border-radius: 14px;
  background: #fff;
  color: var(--verde-oscuro);
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--sombra);
}
.icon-btn--flat {
  box-shadow: none;
  background: #ece7da;
}

.link-btn {
  border: 0;
  background: none;
  color: var(--verde);
  font-weight: 700;
  font-size: 13px;
  margin-top: 10px;
  padding: 0;
  text-decoration: underline;
}

/* ---------- Login ---------- */
.login-content {
  --background: var(--verde);
}

.login-hero {
  padding: calc(var(--ion-safe-area-top, 0px) + 48px) 28px 90px;
  color: #fff;
  background:
    radial-gradient(circle at 85% 10%, rgba(242, 169, 59, 0.35), transparent 45%),
    linear-gradient(160deg, var(--verde) 0%, var(--verde-oscuro) 100%);
}
.login-hero h1 {
  margin: 14px 0 6px;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: -0.5px;
}
.login-hero p {
  margin: 0;
  opacity: 0.85;
  line-height: 1.45;
}
.login-logo {
  width: 58px;
  height: 58px;
  border-radius: 18px;
  background: var(--ambar);
  color: var(--tinta);
  font-size: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-card {
  position: relative;
  margin-top: -56px;
  padding: 22px 20px 28px;
  min-height: 60%;
  background: var(--crema);
  border-radius: 28px 28px 0 0;
}

.login-tabs {
  display: flex;
  background: #ece7da;
  border-radius: 14px;
  padding: 4px;
  margin-bottom: 20px;
}
.login-tabs button {
  flex: 1;
  border: 0;
  background: none;
  padding: 10px;
  border-radius: 11px;
  font-weight: 700;
  color: var(--gris);
}
.login-tabs button.is-active {
  background: #fff;
  color: var(--verde-oscuro);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

/* ---------- Mapa ---------- */
.map-wrap {
  position: absolute;
  inset: 0;
}
.map-container {
  width: 100%;
  height: 100%;
}

.topbar {
  position: absolute;
  z-index: 1000;
  top: calc(var(--ion-safe-area-top, 0px) + 12px);
  left: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px 10px 18px;
  background: rgba(246, 243, 236, 0.95);
  border-radius: var(--radio);
  box-shadow: var(--sombra);
  backdrop-filter: blur(6px);
}
.topbar__eyebrow {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  color: var(--verde);
}
.topbar__title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: var(--tinta);
}
.topbar__right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.count-pill {
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--verde);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
}

.overlay-stack {
  position: absolute;
  z-index: 1000;
  top: calc(var(--ion-safe-area-top, 0px) + 86px);
  left: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  pointer-events: none;
}
.overlay-stack > * {
  pointer-events: auto;
}

.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 14px;
  background: #fff;
  border-left: 5px solid var(--error);
  box-shadow: var(--sombra);
  font-size: 13px;
  font-weight: 600;
  color: var(--tinta);
}
.banner button {
  border: 0;
  border-radius: 10px;
  padding: 7px 12px;
  background: var(--tinta);
  color: #fff;
  font-weight: 700;
  font-size: 12px;
}

.weather-chip {
  align-self: flex-start;
  display: flex;
  gap: 14px;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--tinta);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  box-shadow: var(--sombra);
}
.weather-chip span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.fab-row {
  position: absolute;
  z-index: 1000;
  left: 12px;
  right: 12px;
  bottom: calc(var(--ion-safe-area-bottom, 0px) + 18px);
  display: flex;
  gap: 10px;
}
.fab-btn {
  flex: 1;
  height: 54px;
  border: 0;
  border-radius: 18px;
  background: #fff;
  color: var(--verde-oscuro);
  font-weight: 800;
  font-size: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: var(--sombra);
}
.fab-btn ion-icon {
  font-size: 22px;
}
.fab-btn--primary {
  background: var(--verde);
  color: #fff;
}
.fab-btn:disabled {
  opacity: 0.7;
}

/* Marcadores */
.pin-wrapper {
  background: none;
  border: 0;
}
.pin {
  display: block;
  width: 28px;
  height: 28px;
  margin-top: 3px;
  background: var(--pin-color);
  border: 3px solid #fff;
  border-radius: 50% 50% 50% 0;
  transform: rotate(-45deg);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.35);
}
.me-dot {
  display: block;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #2f80ed;
  border: 4px solid #fff;
  box-shadow: 0 0 0 0 rgba(47, 128, 237, 0.6);
  animation: pulso 1.8s infinite;
}
@keyframes pulso {
  70% {
    box-shadow: 0 0 0 18px rgba(47, 128, 237, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(47, 128, 237, 0);
  }
}

/* Popup del marcador */
.leaflet-popup-content-wrapper {
  border-radius: 16px;
  box-shadow: var(--sombra);
}
.popup {
  font-family: var(--ion-font-family);
  min-width: 170px;
}
.popup__cat {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.4px;
}
.popup__desc {
  margin: 8px 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--tinta);
}
.popup__row {
  margin: 2px 0;
  font-size: 12px;
  color: var(--gris);
}

/* ---------- Modal de reporte ---------- */
ion-modal.report-modal {
  --border-radius: 28px 28px 0 0;
  --background: var(--crema);
}
.report-content {
  --background: var(--crema);
  --padding-start: 18px;
  --padding-end: 18px;
  --padding-top: 8px;
  --padding-bottom: 28px;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 8px 0 16px;
}
.modal-head h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 800;
}
.modal-eyebrow {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  color: var(--verde);
}

.step {
  background: #fff;
  border-radius: var(--radio);
  padding: 14px 16px 16px;
  margin-bottom: 12px;
  border: 2px solid transparent;
}
.step--done {
  border-color: #bfe0d3;
}
.step--disabled {
  opacity: 0.5;
}
.step__header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.step__header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
}
.step__badge {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--tinta);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}
.step--done .step__badge {
  background: none;
  color: var(--verde);
  font-size: 30px;
}

.coords {
  margin: 10px 0 0;
  font-family: ui-monospace, Menlo, monospace;
  font-size: 13px;
  color: var(--gris);
}

.metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 10px;
}
.metric {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 10px 4px;
  border-radius: 14px;
  background: #eef5f1;
  color: var(--verde-oscuro);
}
.metric ion-icon {
  font-size: 20px;
}
.metric strong {
  font-size: 16px;
}
.metric span {
  font-size: 11px;
  color: var(--gris);
}

.accel__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 10px;
}
.accel__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 4px;
  border-radius: 14px;
  background: #f1ede1;
  font-family: ui-monospace, Menlo, monospace;
}
.accel__cell--live {
  background: #fdf0d8;
}
.accel__axis {
  font-size: 11px;
  font-weight: 800;
  color: var(--gris);
}
.accel__cell strong {
  font-size: 17px;
}

.cat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 12px 0 14px;
}
.cat-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 6px;
  border: 2px solid var(--borde);
  border-radius: 14px;
  background: #fff;
  color: var(--tinta);
  text-align: center;
}
.cat-tile ion-icon {
  font-size: 26px;
  color: var(--cat-color);
}
.cat-tile strong {
  font-size: 12px;
}
.cat-tile small {
  font-size: 10px;
  color: var(--gris);
  line-height: 1.2;
}
.cat-tile--active {
  border-color: var(--cat-color);
  background: color-mix(in srgb, var(--cat-color) 12%, white);
}
```

---

## 5. Cómo cumple cada requisito del parcial

| Requisito | Dónde está |
|---|---|
| Login y registro con Supabase | `pages/Login.jsx` + `context/AuthContext.jsx` + `lib/supabase.js` |
| Mapa con Leaflet tras el ingreso | `pages/Home.jsx` + `components/MapView.jsx` + rutas en `App.jsx` |
| Cargar reportes de Supabase y un marcador por cada uno | `hooks/useReportes.js` + `services/reportes.js` |
| Popup con categoría, descripción, fecha y temperatura | `MapView.jsx` (`<Popup>`) |
| **Ubicarme**: ubicación, centrar mapa y marcador temporal | `useGeolocation.js` + `MapController` + `meIcon` |
| Paso 1: capturar ubicación | `CreateReportModal.jsx` (usa las coordenadas de Ubicarme) |
| Paso 2: acelerómetro 3 s, valores en vivo, última muestra, detener escucha | `useAccelerometer.js` + `AccelerometerCapture.jsx` |
| Paso 3: categoría (Obstáculo, Infraestructura, Otro) y descripción | `CreateReportModal.jsx` + `constants/categorias.js` |
| Open-Meteo: temperatura, humedad y elevación (se repite en cada Ubicarme) | `services/openMeteo.js` + `hooks/useClima.js` + `Home.jsx` |
| Guardar solo con datos completos | `puedeGuardar` en `CreateReportModal.jsx` |
| Confirmación y marcador nuevo tras guardar | `IonToast` + `agregar()` en `useReportes.js` |
| Reportes se recargan al reabrir la app | `useEffect` en `useReportes.js` + sesión persistida por Supabase |
| Mensaje y reintento (permiso de ubicación, clima, guardado) | `Banner.jsx`, bloque de error del Paso 1 y botón "Reintentar guardado" |
| UI distinta a la de Ionic por defecto | `theme/variables.css` + `theme/app.css` |

## 6. Notas importantes

- **Tabla:** agregué la columna opcional `elevacion_m` para poder mostrar la elevación en el detalle del marcador. El resto de columnas son exactamente las que pide el parcial. Si prefieres no agregarla, quita `elevacion_m` del `insert` en `Home.jsx` y el bloque de elevación del popup en `MapView.jsx`.
- **Acelerómetro:** el hook de clase usaba `event.acceleration`; aquí se usa `accelerationIncludingGravity` (con respaldo a `acceleration`) para que los valores se vean cambiar siempre al mover el teléfono.
- **Coordenadas por defecto del mapa:** Cali (las del ejemplo del parcial). Cuando tocas Ubicarme el mapa se centra en tu posición real.
- **Si falla el login al registrarte:** revisa en Supabase si "Confirm email" está activo; si lo está, debes confirmar el correo antes de ingresar.
