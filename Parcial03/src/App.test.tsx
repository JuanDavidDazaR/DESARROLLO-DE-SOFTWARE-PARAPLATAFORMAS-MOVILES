import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

// Se evita crear el cliente real de Supabase (necesita variables de entorno).
vi.mock('./lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));

vi.mock('sonner', () => ({
  Toaster: () => null,
  toast: { success: vi.fn(), error: vi.fn() },
}));

import App from './App';

test('sin sesión muestra la pantalla de login', async () => {
  render(<App />);

  expect(await screen.findByText('KampusAlert')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
});
