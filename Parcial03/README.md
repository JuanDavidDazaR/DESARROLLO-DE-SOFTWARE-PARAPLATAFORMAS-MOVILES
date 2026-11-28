# KampusAlert — Reportes del Campus

Aplicación móvil para reportar incidentes dentro del campus (senderos bloqueados, zonas inundadas, luminarias dañadas, etc.) guardando ubicación, clima y datos del acelerómetro en Supabase.

Proyecto del curso **Desarrollo de Software para Plataformas Móviles** — Parcial 3.

![Pantalla del mapa de KampusAlert](../evidencias/WhatsApp%20Image%202026-11-28%20at%204.15.22%20PM.jpeg)

---

## Contenido del repositorio

| Carpeta | Descripción |
|---|---|
| `Parcial03/` | Aplicación **KampusAlert** (Ionic React + Vite + Supabase + Capacitor) |
| `kampusalert-campus-safety/` | Proyecto de Lovable usado como referencia para el diseño de la interfaz |
| `evidencias/` | Capturas de pantalla de la app en funcionamiento |
| `challenge06/`, `challenge08/`, `challenge09/` | Retos y ejercicios del curso |
| `ejercicio01/`, `ejercicio02/`, `Parcial02/` | Ejercicios y parciales anteriores |
| `contactos/`, `sensores/`, `task/` | Talleres de clase |

---

## Características

- **Autenticación con Supabase**: registro e inicio de sesión con correo y contraseña, sesión persistente y cierre de sesión.
- **Mapa con Leaflet + OpenStreetMap**: un marcador por cada reporte guardado, centrado en la ubicación del usuario y marcador pulsante de "mi ubicación".
- **Clima y elevación**: temperatura, humedad y altitud del punto consultadas a Open-Meteo.
- **Creación de reportes en 3 pasos**:
  1. Ubicación + clima.
  2. Captura de 3 segundos del acelerómetro con valores en vivo.
  3. Categoría (Obstáculo, Infraestructura, Otro) y descripción.
- **Validación**: solo permite guardar cuando están completos ubicación, clima, acelerómetro, categoría y descripción.
- **Detalle del reporte**: hoja inferior con categoría, descripción, fecha, clima, elevación y coordenadas.
- **Confirmación**: modal de éxito y nuevo marcador en el mapa tras guardar.
- **Interfaz propia**: diseño KampusAlert (verde/ámbar, tarjetas, tipografía Plus Jakarta Sans), distinto al look por defecto de Ionic.

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| UI | React 19 + Ionic React 9 + Tailwind CSS 4 + lucide-react |
| Build | Vite 8 + TypeScript (solo configuración) |
| Rutas / estado | Estado de pantallas con React (`App.jsx`) |
| Backend | Supabase (Auth + PostgreSQL + RLS) |
| Mapas | Leaflet + react-leaflet + OpenStreetMap |
| Clima | Open-Meteo (`forecast` y `elevation`) |
| Móvil | Capacitor 8 (Android) |
| Sensores | `@capacitor/geolocation` y `@capgo/capacitor-accelerometer` |
| Notificaciones | sonner (toasts) |
| Pruebas | Vitest + Testing Library + Playwright |

---

## Estructura del proyecto `Parcial03/`

```text
Parcial03/
├── android/                    # Proyecto nativo Android (Capacitor)
├── e2e/                        # Pruebas end-to-end (Playwright)
├── public/                     # Favicon y manifest
├── src/
│   ├── components/kampus/      # Componentes visuales de KampusAlert
│   │   ├── AccelerometerMeter.jsx
│   │   ├── AuthCard.jsx
│   │   ├── CategorySelector.jsx
│   │   ├── ErrorBanner.jsx
│   │   ├── FloatingActionButtons.jsx
│   │   ├── MapView.jsx
│   │   ├── ReportDetailSheet.jsx
│   │   ├── ReportSummary.jsx
│   │   ├── StepperHeader.jsx
│   │   ├── SuccessModal.jsx
│   │   ├── WeatherChip.jsx
│   │   └── types.js
│   ├── context/AuthContext.jsx # Sesión de Supabase
│   ├── hooks/
│   │   ├── useAccelerometer.js
│   │   ├── useClima.js
│   │   ├── useGeolocation.js
│   │   └── useReportes.js
│   ├── lib/supabase.js         # Cliente Supabase
│   ├── screens/
│   │   ├── LoginScreen.jsx
│   │   ├── MapScreen.jsx
│   │   └── CreateReportScreen.jsx
│   ├── services/
│   │   ├── http.js
│   │   ├── openMeteo.js
│   │   └── reportes.js
│   ├── App.jsx                 # Shell y flujo login → mapa → crear reporte
│   ├── main.jsx
│   └── styles.css              # Tailwind v4 + tokens de diseño
├── .env                        # Variables de entorno (no se versiona)
├── capacitor.config.ts
├── index.html
├── package.json
└── vite.config.ts
```

---

## Requisitos

- **Node.js** 20.19+ o 22.12+ (recomendado: Node 22 LTS)
- **npm** 10+
- Un proyecto de **Supabase**
- Para Android: **Android Studio**, **JDK 21** y **Android SDK 36**

---

## Configuración

### 1. Instalar dependencias

```bash
cd Parcial03
npm install
```

### 2. Variables de entorno

Crea `Parcial03/.env`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_KEY=sb_publishable_xxxxxxxx
```

> Usa únicamente la **publishable key** (o anon). Nunca pongas la `service_role` ni la `secret` en el frontend.

### 3. Base de datos en Supabase

Ejecuta esto en **Supabase → SQL Editor**:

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

  -- Opcional: se muestra en el detalle del marcador
  elevacion_m double precision
);

-- Seguridad a nivel de fila
alter table reportes enable row level security;

-- Todos los usuarios autenticados ven todos los reportes
create policy "ver todos los reportes" on reportes
  for select to authenticated using (true);

-- Cada usuario solo crea reportes a su nombre
create policy "crear mis reportes" on reportes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
```

### 4. Autenticación en Supabase

- **Authentication → Sign In / Providers → Email**: habilitado.
- Para desarrollo puedes desactivar **"Confirm email"**; si lo dejas activo, el usuario debe confirmar el correo antes de ingresar.
- **URL Configuration → Site URL**: `http://localhost:5173` (o el puerto donde corra Vite/Ionic).

### 5. Ejecutar en desarrollo

```bash
npm run dev
```

La app queda en `http://localhost:5173`. Si usas Ionic CLI, puede abrir en `http://localhost:8100`.

---

## Scripts disponibles

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo Vite |
| `npm run build` | Typecheck + build de producción |
| `npm run preview` | Sirve el build de producción |
| `npm run test:unit` | Pruebas unitarias con Vitest |
| `npm run test:e2e` | Pruebas E2E con Playwright |
| `npm test` | Unitarias + E2E |
| `npm run lint` | ESLint + TypeScript + Prettier |
| `npm run lint:fix` | Corrige lint y formato |

Para las pruebas E2E, instala primero los navegadores:

```bash
npx playwright install
```

---

## Android (Capacitor)

### Compilar e instalar

```bash
cd Parcial03
npm run build
npx cap sync android
npx cap run android
```

También puedes abrir `Parcial03/android` en Android Studio y ejecutar la app desde allí.

### Permisos nativos

En `android/app/src/main/AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-feature android:name="android.hardware.location.gps" />
<uses-feature android:name="android.hardware.sensor.accelerometer" android:required="false" />
```

### iOS (si se agrega la plataforma)

En `ios/App/App/Info.plist`:

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>Necesitamos tu ubicación para registrar el punto del reporte.</string>
<key>NSMotionUsageDescription</key>
<string>Necesitamos el acelerómetro para registrar el movimiento del reporte.</string>
```

---

## Sensores y permisos

### Ubicación

- Android: permisos `ACCESS_COARSE_LOCATION` y `ACCESS_FINE_LOCATION`.
- Web: requiere **HTTPS** o `localhost`.
- Si el usuario niega el permiso, la app muestra un mensaje y permite reintentar.

### Acelerómetro

- Captura durante **3 segundos** y guarda la última muestra válida.
- **Android:** plugin nativo `@capgo/capacitor-accelerometer` (usa `SensorManager`).
- **iOS:** Core Motion del mismo plugin.
- **Web/WebView:** respaldo con `window.addEventListener('devicemotion')`.
- Los valores nativos vienen en **G** y se convierten a **m/s²**; en reposo el eje Z ronda **9.81**.
- El acelerómetro **no funciona en el emulador ni en un computador**; se debe probar en un celular físico.
- En navegador móvil por HTTP (por ejemplo `http://192.168.x.x:8100`) Chrome bloquea el sensor; usa el APK o HTTPS.

> Nota: `@capacitor/motion` v8 es solo Web API y no incluye implementación nativa Android. Por eso el proyecto usa `@capgo/capacitor-accelerometer` con respaldo web.

---

## Solución de problemas

### El mapa muestra "API key required"

El proyecto usa **OpenStreetMap** directamente:

```js
https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
```

No requiere API key. Si aparece ese mensaje, revisa que no se esté usando un proveedor como CARTO, que ahora exige clave.

### Error `INSTALL_FAILED_USER_RESTRICTED` en Xiaomi/MIUI

Es una restricción del celular, no del APK:

1. Opciones de desarrollador → activar **"Instalar vía USB"**.
2. Desinstalar la versión anterior de la app.
3. Reintentar. Como alternativa:

```bash
adb shell settings put global verifier_verify_adb_installs 0
adb shell settings put global package_verifier_enable 0
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### El acelerómetro no captura en el APK

- Verifica que el APK se haya recompilado **después** de `npx cap sync android`.
- El APK debe incluir el plugin: revisa `android/app/src/main/assets/capacitor.plugins.json`.
- Instala la versión nueva; un APK viejo no se actualiza solo.
- Prueba en un dispositivo físico, no en emulador.

### El registro no permite iniciar sesión

Revisa en Supabase si **"Confirm email"** está activo. Si lo está, el usuario debe confirmar el correo antes de entrar.

### La app queda en blanco o falla al iniciar

- Verifica que `Parcial03/.env` exista y tenga `VITE_SUPABASE_URL` y `VITE_SUPABASE_KEY`.
- Reinicia el servidor de desarrollo después de cambiar `.env`.

---

## Evidencias

Las capturas de funcionamiento están en la carpeta [`evidencias/`](../evidencias/):

- Inicio de sesión y registro.
- Mapa con reportes y detalle del marcador.
- Captura del acelerómetro en el celular.
- Confirmación de correo de Supabase.

---

## Créditos

- Diseño de la interfaz basado en el proyecto de Lovable [`kampusalert-campus-safety`](https://github.com/JuanDavidDazaR/kampusalert-campus-safety).
- Guía de implementación: `Parcial3_Codigo.md`.
- Servicios: [Supabase](https://supabase.com), [Open-Meteo](https://open-meteo.com), [OpenStreetMap](https://www.openstreetmap.org), [Leaflet](https://leafletjs.com).
- Curso: Desarrollo de Software para Plataformas Móviles.

---

## Autor

**Juan David Daza R.**
GitHub: [@JuanDavidDazaR](https://github.com/JuanDavidDazaR)
