# Challenge 08 — Supabase en Ionic React

Aplicación móvil de **gestión de tareas** construida con **Ionic React + Vite**, que usa
**Supabase** como backend (Auth, base de datos Postgres con RLS, Storage y Realtime) y la
**cámara del dispositivo** para la foto de perfil.

---

## Funcionalidades

| Función                     | Detalle                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Registro e inicio de sesión | Email + contraseña con Supabase Auth (`AuthContext`)                                                             |
| CRUD de tareas              | Crear, listar, editar título, marcar completada y borrar                                                         |
| Lista en vivo               | Suscripción Realtime a la tabla `tareas` (`postgres_changes`)                                                    |
| Foto de perfil              | Cámara o galería con `@capacitor/camera` y `@ionic/pwa-elements`                                                 |
| Almacenamiento del avatar   | Bucket público `avatars`, carpeta por usuario, URL en `user_metadata`                                            |
| Rutas protegidas            | `/login` y `/tareas`, redirección según la sesión                                                                |
| UI Ionic                    | `IonList`, `IonItemSliding`, `IonCheckbox`, `IonSegment`, `IonAvatar`, `IonRefresher`, `IonToast`, `useIonAlert` |

## Stack

- **Ionic React 9** + **React 19**
- **Vite 8** (dev server y build)
- **React Router 6** (`react-router-dom` 6.x)
- **@supabase/supabase-js** 2.x
- **Capacitor 8** (Android; cámara nativa)
- **Vitest** + **Testing Library** y **Playwright** (pruebas)

## Estructura

```text
Challenge08-supabase/
├── .env                        # credenciales locales (NO se versiona)
├── android/                    # proyecto nativo Android (Capacitor)
├── public/
├── src/
│   ├── main.jsx                # entrypoint + pwa-elements
│   ├── App.jsx                 # rutas protegidas y CSS de Ionic
│   ├── components/
│   │   ├── AvatarPicker.jsx    # avatar + botón de cámara
│   │   └── TareaItem.jsx       # fila deslizable de tarea
│   ├── context/
│   │   └── AuthContext.jsx     # sesión, login, registro, logout
│   ├── hooks/
│   │   ├── useTareas.js        # CRUD + Realtime
│   │   ├── useCamera.js        # Camera.getPhoto
│   │   └── useAvatar.js        # subida al bucket avatars
│   ├── lib/
│   │   └── supabase.js         # cliente único de Supabase
│   ├── pages/
│   │   ├── Login.jsx           # login / registro
│   │   └── Tareas.jsx          # lista en vivo y acciones
│   └── theme/variables.css
├── capacitor.config.ts
├── index.html
├── package.json
└── vite.config.ts
```

## Puesta en marcha

### Requisitos

- Node.js 20 o superior y npm
- Una cuenta y un proyecto en [Supabase](https://supabase.com)
- (Opcional) Ionic CLI: `npm install -g @ionic/cli`

### 1. Instalar dependencias

```bash
cd Challenge08-supabase
npm install
```

### 2. Variables de entorno

Crea `.env` en `Challenge08-supabase/` (está ignorado por git):

```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
```

> Usa solo la **publishable / anon key**. Nunca pongas la `secret` o `service_role` en el frontend.
> El cliente acepta tanto `VITE_SUPABASE_PUBLISHABLE_KEY` como `VITE_SUPABASE_KEY`.

### 3. Ejecutar en el navegador

```bash
npm run dev        # Vite en http://localhost:5173
# o
ionic serve        # http://localhost:8100
```

En Supabase, **Authentication → URL Configuration → Site URL** debe incluir la URL que uses
(`http://localhost:5173` o `http://localhost:8100`) y agregar la otra como _Redirect URL_.

## Uso de la app

1. Abre la app: sin sesión te redirige a **/login**.
2. **Registrarme**: crea la cuenta (nombre, correo, contraseña).
3. **Ingresar**: inicia sesión y pasa a **/tareas**.
4. En **Mis tareas**: escribe una tarea y pulsa **+**. Desliza una fila a la izquierda para
   **editar** o **borrar**; toca el checkbox para completarla.
5. Toca el botón de la **cámara** en la cabecera de perfil para tomar/elegir foto; se sube al
   bucket y queda guardada en la sesión.
6. Arrastra hacia abajo para refrescar. Con la app abierta en dos dispositivos con el mismo
   usuario, los cambios aparecen en ambos sin recargar (Realtime).

```bash
cd Challenge08-supabase
npm run build
npx cap sync android
npx cap run android     # con un dispositivo/emulador conectado
# o
npx cap open android    # abre Android Studio
```
