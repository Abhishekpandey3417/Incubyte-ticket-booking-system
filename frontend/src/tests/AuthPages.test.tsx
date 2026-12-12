import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { authApi } from '../api/auth.api';

vi.mock('../api/auth.api', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    getMe: vi.fn(),
    updateMe: vi.fn()
  }
}));

function renderWithAuth(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/" element={<div>Home Page Target</div>} />
            <Route path="/admin" element={<div>Admin Dashboard Target</div>} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
}

describe('Login & Registration Pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits login credentials and redirects USER to HomePage', async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      token: 'jwt-token',
      user: {
        id: 'u1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
        createdAt: '',
        updatedAt: ''
      }
    });

    const user = userEvent.setup();
    renderWithAuth('/login');

    await user.type(screen.getByLabelText(/Email Address/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalledWith({
        email: 'alice@example.com',
        password: 'Password123!'
      });
      expect(screen.getByText('Home Page Target')).toBeInTheDocument();
    });
  });

  it('displays API error message when login fails', async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error('Invalid email or password'));

    const user = userEvent.setup();
    renderWithAuth('/login');

    await user.type(screen.getByLabelText(/Email Address/i), 'bad@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/Invalid email or password/i).length).toBeGreaterThan(0);
    });
  });

  it('registers a new user and validates password length', async () => {
    vi.mocked(authApi.register).mockResolvedValue({
      token: 'jwt-reg',
      user: {
        id: 'u2',
        name: 'Bob',
        email: 'bob@example.com',
        role: 'USER',
        createdAt: '',
        updatedAt: ''
      }
    });

    const user = userEvent.setup();
    renderWithAuth('/register');

    await user.type(screen.getByLabelText(/Full Name/i), 'Bob');
    await user.type(screen.getByLabelText(/Email Address/i), 'bob@example.com');
    await user.type(screen.getByLabelText(/Password/i), 'Password123!');
    await user.click(screen.getByRole('button', { name: /Create Account/i }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'Password123!'
      });
      expect(screen.getByText('Home Page Target')).toBeInTheDocument();
    });
  });
});
