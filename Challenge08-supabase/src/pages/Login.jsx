import { useState } from 'react';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useAuth } from '../context/AuthContext';

const traducirError = (err) => {
  const msg = String(err?.message ?? '');
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(msg)) return 'Confirma tu correo antes de ingresar.';
  if (/already registered/i.test(msg)) return 'Este correo ya está registrado.';
  if (/at least 6/i.test(msg)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/valid email|invalid email/i.test(msg)) return 'Ingresa un correo válido.';
  if (/rate limit/i.test(msg)) return 'Demasiados intentos. Espera un momento.';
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
        // AuthContext actualiza la sesión y App redirige a /tareas
      } else {
        const data = await register(email.trim(), password, nombre.trim());
        if (!data.session) {
          setInfo('Revisa tu correo para confirmar la cuenta. Luego inicia sesión.');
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
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Challenge 08</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent className="ion-padding">
        <IonSegment value={modo} onIonChange={(e) => cambiarModo(e.detail.value)}>
          <IonSegmentButton value="login">
            <IonLabel>Ingresar</IonLabel>
          </IonSegmentButton>
          <IonSegmentButton value="registro">
            <IonLabel>Registrarme</IonLabel>
          </IonSegmentButton>
        </IonSegment>

        <form onSubmit={handleSubmit} noValidate>
          <IonList className="ion-margin-top">
            {modo === 'registro' && (
              <IonItem>
                <IonInput
                  label="Nombre"
                  labelPlacement="floating"
                  value={nombre}
                  onIonInput={(e) => setNombre(e.detail.value ?? '')}
                />
              </IonItem>
            )}

            <IonItem>
              <IonInput
                label="Correo"
                labelPlacement="floating"
                type="email"
                inputmode="email"
                autocomplete="email"
                value={email}
                onIonInput={(e) => setEmail(e.detail.value ?? '')}
              />
            </IonItem>

            <IonItem>
              <IonInput
                label="Contraseña"
                labelPlacement="floating"
                type="password"
                autocomplete={modo === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onIonInput={(e) => setPassword(e.detail.value ?? '')}
              />
            </IonItem>
          </IonList>

          {error && (
            <IonText color="danger">
              <p className="ion-padding-horizontal">{error}</p>
            </IonText>
          )}
          {info && (
            <IonText color="success">
              <p className="ion-padding-horizontal">{info}</p>
            </IonText>
          )}

          <IonButton type="submit" expand="block" className="ion-margin-top" disabled={loading}>
            {loading ? <IonSpinner name="dots" /> : modo === 'login' ? 'Ingresar' : 'Crear cuenta'}
          </IonButton>
        </form>
      </IonContent>
    </IonPage>
  );
};

export default Login;
