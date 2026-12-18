import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../core/auth/useAuth';
import { ApiError, errorMessage, fieldErrors } from '../../core/api/http';
import { initialPasswordProblem } from '../../core/utils/validation';

interface RouteState {
  from?: { pathname: string; search?: string };
}

const IDS = {
  current: 'choose-password-current',
  next: 'choose-password-new',
  confirm: 'choose-password-confirm',
} as const;

/**
 * Quien entró con una contraseña temporal (la escribió otra persona) elige la suya antes de usar
 * la plataforma. Al terminar sigue a donde iba.
 */
export function useChoosePassword() {
  const { changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof typeof IDS, string>>>({});
  const [general, setGeneral] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const focus = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

  const validate = () => {
    const found: Partial<Record<keyof typeof IDS, string>> = {};
    if (!current) found.current = 'Escribe la contraseña temporal con la que entraste.';
    const problem = next ? initialPasswordProblem(next) : 'Escribe tu nueva contraseña.';
    if (problem) found.next = problem;
    else if (next === current) found.next = 'La nueva contraseña debe ser distinta de la temporal.';
    if (!confirm) found.confirm = 'Confirma tu nueva contraseña.';
    else if (next && confirm !== next) found.confirm = 'Las contraseñas no coinciden.';
    return found;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setGeneral(null);
    const found = validate();
    setErrors(found);
    const first = (Object.keys(IDS) as (keyof typeof IDS)[]).find((key) => found[key]);
    if (first) {
      focus(IDS[first]);
      return;
    }

    setSaving(true);
    try {
      // The page then sends them on to `destination`, once the session says the password is theirs.
      await changePassword(current, next);
    } catch (err) {
      const code = err instanceof ApiError ? err.body?.code : null;
      if (code === 'wrong_current_password') {
        setErrors({ current: 'La contraseña temporal no es correcta.' });
        focus(IDS.current);
      } else if (code === 'same_password') {
        setErrors({ next: 'La nueva contraseña debe ser distinta de la temporal.' });
        focus(IDS.next);
      } else {
        const matched = fieldErrors(err, ['newPassword']);
        if (matched.newPassword) {
          setErrors({ next: matched.newPassword });
          focus(IDS.next);
        } else {
          setGeneral(errorMessage(err, 'No se pudo guardar tu contraseña. Inténtalo de nuevo.'));
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const leave = () => {
    logout();
    void navigate('/login', { replace: true });
  };

  const from = (location.state as RouteState | null)?.from;
  const destination = from ? `${from.pathname}${from.search ?? ''}` : '/dashboard';

  return {
    destination,
    ids: IDS,
    fields: { current, setCurrent, next, setNext, confirm, setConfirm },
    errors,
    general,
    saving,
    submit,
    leave,
  };
}
