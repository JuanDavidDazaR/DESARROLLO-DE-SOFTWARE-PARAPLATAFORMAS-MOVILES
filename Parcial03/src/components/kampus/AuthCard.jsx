import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { ErrorBanner } from './ErrorBanner';

function Field({ id, label, type, value, onChange, toggle }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-12 w-full rounded-2xl border border-input bg-muted/60 px-4 pr-12 text-sm outline-hidden transition focus:border-primary focus:bg-card focus:ring-3 focus:ring-primary/20"
        />
        {toggle && (
          <button
            type="button"
            onClick={toggle}
            aria-label={type === 'password' ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:text-foreground"
          >
            {type === 'password' ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

export function AuthCard({ onLogin, onRegister, loading = false, error }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const isReg = mode === 'register';

  return (
    <form
      id="auth-form"
      className="rounded-3xl bg-card p-6 shadow-soft"
      onSubmit={(e) => {
        e.preventDefault();
        if (isReg) onRegister(email, password, confirm);
        else onLogin(email, password);
      }}
    >
      <div className="relative mb-6 grid grid-cols-2 rounded-2xl bg-muted p-1">
        <span
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-card shadow-sm transition-transform duration-300 ${isReg ? 'translate-x-full' : ''}`}
        />
        {['login', 'register'].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`relative z-10 h-10 text-sm font-semibold transition-colors ${mode === m ? 'text-primary' : 'text-muted-foreground'}`}
          >
            {m === 'login' ? 'Iniciar sesión' : 'Registrarse'}
          </button>
        ))}
      </div>
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}
        <Field id="email" label="Correo" type="email" value={email} onChange={setEmail} />
        <Field
          id="password"
          label="Contraseña"
          type={show ? 'text' : 'password'}
          value={password}
          onChange={setPassword}
          toggle={() => setShow(!show)}
        />
        {isReg && (
          <div className="animate-in fade-in slide-in-from-top-2">
            <Field
              id="confirm"
              label="Confirmar contraseña"
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={setConfirm}
            />
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          className="mt-2 flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground shadow-soft transition active:scale-[.98] disabled:opacity-70"
        >
          {loading && <Loader2 className="size-5 animate-spin" />}
          {isReg ? 'Crear cuenta' : 'Entrar'}
        </button>
      </div>
    </form>
  );
}
