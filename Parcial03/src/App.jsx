import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Toaster, toast } from 'sonner';

import 'leaflet/dist/leaflet.css';
import './styles.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import { useGeolocation } from './hooks/useGeolocation';
import { useClima } from './hooks/useClima';
import { useReportes } from './hooks/useReportes';
import { LoginScreen } from './screens/LoginScreen';
import { MapScreen } from './screens/MapScreen';
import { CreateReportScreen } from './screens/CreateReportScreen';
import { SuccessModal } from './components/kampus/SuccessModal';
import { DB_TO_UI, UI_TO_DB, formatFecha } from './components/kampus/types';

function AuthedApp({ session }) {
  const { logout } = useAuth();
  const [screen, setScreen] = useState('map');
  const [success, setSuccess] = useState(false);

  const { reportes, error: reportesError, agregar } = useReportes();
  const {
    position,
    loading: locating,
    error: geoError,
    getCurrentLocation,
  } = useGeolocation();
  const {
    clima,
    elevacion,
    loading: climaLoading,
    error: climaError,
    consultar,
  } = useClima();

  // Ubicación + clima (se reutiliza al ubicar y al abrir el formulario)
  const locate = useCallback(async () => {
    const coords = await getCurrentLocation();
    if (coords) await consultar(coords.latitude, coords.longitude);
    return coords;
  }, [getCurrentLocation, consultar]);

  const locatedOnce = useRef(false);
  useEffect(() => {
    if (locatedOnce.current) return;
    locatedOnce.current = true;
    locate();
  }, [locate]);

  useEffect(() => {
    if (geoError) toast.error(geoError.mensaje);
  }, [geoError]);

  useEffect(() => {
    if (reportesError) toast.error(reportesError);
  }, [reportesError]);

  useEffect(() => {
    if (climaError) toast.error(climaError);
  }, [climaError]);

  const handleLocate = async () => {
    const coords = await locate();
    if (coords) toast.success('Ubicación actualizada');
  };

  const weather = clima
    ? {
        temperature: Math.round(clima.temperatura_c),
        humidity: Math.round(clima.humedad_pct),
        elevation: elevacion != null ? Math.round(elevacion) : null,
      }
    : null;

  const reports = reportes.map((r) => ({
    id: String(r.id),
    category: DB_TO_UI[r.categoria] ?? 'otro',
    description: r.descripcion,
    date: formatFecha(r.created_at),
    lat: Number(r.latitud),
    lng: Number(r.longitud),
    weather: {
      temperature: Math.round(Number(r.temperatura_c)),
      humidity: Math.round(Number(r.humedad_pct)),
      elevation: r.elevacion_m != null ? Math.round(Number(r.elevacion_m)) : null,
    },
  }));

  const nombre =
    session.user?.user_metadata?.nombre ||
    session.user?.email?.split('@')[0] ||
    'estudiante';

  const handleSaveReport = async (d) => {
    await agregar({
      user_id: session.user.id,
      categoria: UI_TO_DB[d.category],
      descripcion: d.description,
      latitud: d.lat,
      longitud: d.lng,
      accel_x: d.accel.x,
      accel_y: d.accel.y,
      accel_z: d.accel.z,
      temperatura_c: d.weather.temperature,
      humedad_pct: d.weather.humidity,
      elevacion_m: d.weather.elevation,
    });
    setSuccess(true);
  };

  return (
    <>
      {screen === 'map' && (
        <MapScreen
          user={nombre}
          reports={reports}
          position={position}
          weather={weather}
          locating={locating}
          onLogout={logout}
          onLocate={handleLocate}
          onNewReport={() => setScreen('create')}
        />
      )}

      {screen === 'create' && (
        <CreateReportScreen
          position={position}
          weather={weather}
          locating={locating}
          climaLoading={climaLoading}
          error={geoError?.mensaje ?? climaError}
          onLocate={handleLocate}
          onCancel={() => setScreen('map')}
          onSaveReport={handleSaveReport}
        />
      )}

      {success && (
        <SuccessModal
          onViewMap={() => {
            setSuccess(false);
            setScreen('map');
          }}
        />
      )}
    </>
  );
}

function AppShell() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted sm:flex sm:items-center sm:justify-center sm:py-6">
      <div className="relative mx-auto h-[100dvh] w-full max-w-[430px] overflow-y-auto bg-background sm:h-[844px] sm:rounded-[40px] sm:shadow-soft">
        {session ? <AuthedApp session={session} /> : <LoginScreen />}
      </div>
      <Toaster position="top-center" richColors />
    </div>
  );
}

const App = () => (
  <AuthProvider>
    <AppShell />
  </AuthProvider>
);

export default App;
