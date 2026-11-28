import { IonApp, IonRouterOutlet, IonSpinner, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Navigate, Route } from 'react-router-dom';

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

/* Tema de la plantilla */
import './theme/variables.css';

import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Tareas from './pages/Tareas';

setupIonicReact();

const AppRoutes = () => {
  const { session, loading } = useAuth();

  // Mientras se lee la sesión guardada
  if (loading) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <IonSpinner />
      </div>
    );
  }

  return (
    <IonReactRouter>
      <IonRouterOutlet>
        {/* Ionic React 9 (React Router 6) usa `element` y `Navigate` */}
        <Route path="/login" element={session ? <Navigate to="/tareas" replace /> : <Login />} />
        <Route path="/tareas" element={session ? <Tareas /> : <Navigate to="/login" replace />} />
        <Route path="/" element={<Navigate to={session ? '/tareas' : '/login'} replace />} />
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
