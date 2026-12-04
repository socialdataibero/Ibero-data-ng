import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../core/auth/useAuth';
import { ApiError } from '../../core/api/http';

interface RouteState {
  from?: { pathname: string };
}

export function useLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [errorEmail, setErrorEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  /** Checks the fields and returns the id of the first invalid one, or null when both are valid. */
  const validate = (): string | null => {
    const invalid: string[] = [];

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorEmail('El correo es obligatorio.');
      invalid.push('login-email');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorEmail('Ingresa un correo válido.');
      invalid.push('login-email');
    }

    if (!password) {
      setErrorPassword('La contraseña es obligatoria.');
      invalid.push('login-password');
    } else if (password.length < 6) {
      setErrorPassword('Mínimo 6 caracteres.');
      invalid.push('login-password');
    }

    return invalid[0] ?? null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (loading) return;
    setErrorEmail('');
    setErrorPassword('');
    setErrorGeneral(null);

    const firstInvalid = validate();
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      const dest = (location.state as RouteState | null)?.from?.pathname ?? '/dashboard';
      navigate(dest, { replace: true });
    } catch (error) {
      handleLoginError(error);
      // "Entrar" is disabled while signing in, which drops focus to the page; retrying starts at the password.
      requestAnimationFrame(() => document.getElementById('login-password')?.focus());
    } finally {
      setLoading(false);
    }
  };

  const handleLoginError = (error: unknown) => {
    if (error instanceof ApiError) {
      const code = error.body?.code ?? null;

      switch (code) {
        // The API no longer says which one failed, so nobody can find out which emails exist.
        case 'invalid_credentials':
          setErrorGeneral('Correo o contraseña incorrectos.');
          return;
        case 'rate_limited':
          setErrorGeneral('Demasiados intentos. Espera unos minutos e inténtalo de nuevo.');
          return;
        default:
          setErrorGeneral(
            error.status >= 500
              ? 'El servidor no responde. Intenta más tarde.'
              : code ?? 'Credenciales inválidas.',
          );
          return;
      }
    }

    setErrorGeneral('No se pudo conectar. Revisa tu conexión.');
  };

  return { email, setEmail, password, setPassword, errorEmail, errorPassword, errorGeneral, loading, submit };
}
