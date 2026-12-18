import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError, errorMessage, fieldErrors } from '../../core/api/http';
import { usersService } from '../../core/services/users.service';
import { initialPasswordProblem } from '../../core/utils/validation';

/** Lo que «Usuarios» recibe al volver de crear una cuenta, para avisar que se creó. */
export interface UserCreatedState {
  userCreated: { fullName: string; email: string };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Alta de una cuenta por el administrador del sistema (`POST /auth/register`). La cuenta nace con
 * una contraseña temporal que el administrador entrega; al entrar, la persona elige la suya.
 */
export function useUserCreate() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errorName, setErrorName] = useState('');
  const [errorEmail, setErrorEmail] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** Devuelve el id del primer campo con error, o null si todo está bien. */
  const validate = (): string | null => {
    const invalid: string[] = [];
    if (fullName.trim().length < 2) {
      setErrorName('El nombre debe tener al menos 2 caracteres.');
      invalid.push('user-name');
    }
    if (!EMAIL.test(email.trim())) {
      setErrorEmail('Escribe un correo válido, por ejemplo persona@ibero.mx.');
      invalid.push('user-email');
    }
    const problem = initialPasswordProblem(password);
    if (problem) {
      setErrorPassword(problem);
      invalid.push('user-password');
    }
    return invalid[0] ?? null;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorName('');
    setErrorEmail('');
    setErrorPassword('');
    setError(null);

    const firstInvalid = validate();
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setSaving(true);
    try {
      const created = await usersService.create({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      const state: UserCreatedState = {
        userCreated: { fullName: created.fullName, email: created.email },
      };
      void navigate('/users', { state });
    } catch (err) {
      if (err instanceof ApiError && err.body?.code === 'email_already_registered') {
        setErrorEmail('Ese correo ya tiene una cuenta. Búscala en «Usuarios».');
        document.getElementById('user-email')?.focus();
        return;
      }
      const matched = fieldErrors(err, ['fullName', 'email', 'password']);
      if (matched.fullName) setErrorName(matched.fullName);
      if (matched.email) setErrorEmail(matched.email);
      if (matched.password) setErrorPassword(matched.password);
      if (Object.keys(matched).length === 0) {
        setError(errorMessage(err, 'No se pudo crear la cuenta.'));
      }
    } finally {
      setSaving(false);
    }
  };

  return {
    saving,
    error,
    submit,
    fields: {
      fullName,
      setFullName: (value: string) => {
        setFullName(value);
        setErrorName('');
      },
      email,
      setEmail: (value: string) => {
        setEmail(value);
        setErrorEmail('');
      },
    },
    passwordField: {
      value: password,
      onChange: (value: string) => {
        setPassword(value);
        setErrorPassword('');
      },
      visible: showPassword,
      onToggle: () => setShowPassword((shown) => !shown),
      error: errorPassword,
    },
    fieldErrors: { fullName: errorName, email: errorEmail },
  };
}
