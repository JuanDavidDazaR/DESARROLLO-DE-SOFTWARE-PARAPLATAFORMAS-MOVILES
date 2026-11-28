import { useState } from 'react';
import { MapPin, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { AuthCard } from '../components/kampus/AuthCard';

const traducirError = (err) => {
  const msg = String(err?.message ?? '');
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/email not confirmed/i.test(msg)) return 'Confirma tu correo antes de ingresar.';
  if (/already registered/i.test(msg)) return 'Este correo ya está registrado.';
  if (/at least 6/i.test(msg)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/valid email|invalid email/i.test(msg)) return 'Ingresa un correo válido.';
  if (/rate limit/i.test(msg))
    return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.';
  if (/network|failed to fetch/i.test(msg)) return 'Sin conexión. Revisa tu internet.';
  return 'Ocurrió un error. Inténtalo de nuevo.';
};

export function LoginScreen() {
  const { login, register } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (email, password) => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(traducirError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (email, password, confirm) => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    try {
      const nombre = email.trim().split('@')[0] ?? 'estudiante';
      const data = await register(email.trim(), password, nombre);
      if (!data.session) {
        toast.success('Te enviamos un correo para confirmar tu cuenta. Luego inicia sesión.');
      }
    } catch (err) {
      setError(traducirError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-hero flex min-h-full flex-col px-5 pb-8 pt-14">
      <div className="mb-8 text-center text-primary-foreground">
        <div className="relative mx-auto mb-4 flex size-20 items-center justify-center rounded-3xl bg-primary-foreground/15 backdrop-blur-md">
          <MapPin className="size-10" />
          <span className="absolute -right-2 -top-2 flex size-8 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-accent">
            <TriangleAlert className="size-4" />
          </span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight">KampusAlert</h1>
        <p className="mt-1 text-sm opacity-85">Cuida tu campus, reporta en segundos</p>
      </div>
      <AuthCard
        onLogin={handleLogin}
        onRegister={handleRegister}
        loading={loading}
        error={error}
      />
    </div>
  );
}
