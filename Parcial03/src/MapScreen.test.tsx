import { render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

const session = {
  user: { id: 'u1', email: 'ana@uao.edu.co', user_metadata: { nombre: 'Ana' } },
};

vi.mock('./lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => undefined } } }),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    },
    from: () => ({
      select: () => ({
        order: () => Promise.resolve({ data: [], error: null }),
      }),
    }),
  },
}));

vi.mock('sonner', () => ({
  Toaster: () => null,
  toast: { success: vi.fn(), error: vi.fn() },
}));

import App from './App';

test('con sesión muestra el mapa y los botones principales', async () => {
  render(<App />);

  expect(await screen.findByText('Hola, Ana')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Nuevo reporte' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();
});
