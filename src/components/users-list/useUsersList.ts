import { useEffect, useState } from 'react';
import type { Crumb } from '../shared/page-header/PageHeader';
import { useAuth } from '../../core/auth/useAuth';
import { errorMessage, fieldErrors } from '../../core/api/http';
import type { Account, AccountStatus } from '../../core/models/user.model';
import { usersService } from '../../core/services/users.service';
import { initialPasswordProblem } from '../../core/utils/validation';

export const CRUMBS: Crumb[] = [{ label: 'Inicio', href: '/dashboard' }, { label: 'Usuarios' }];

export type StatusFilter = 'all' | AccountStatus;

export const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'active', label: 'Activas' },
  { value: 'inactive', label: 'Desactivadas' },
];

export type AccountAction = 'deactivate' | 'reactivate' | 'password';

const PAGE_SIZE = 20;

const DONE: Record<AccountAction, (name: string) => string> = {
  deactivate: (name) =>
    `Se desactivó la cuenta de ${name}. Sus sesiones se cerraron y no podrá entrar hasta que la reactives.`,
  reactivate: (name) => `Se reactivó la cuenta de ${name}. Entra con su contraseña de siempre.`,
  password: (name) =>
    `Se restableció la contraseña de ${name}. Entrégale la contraseña temporal; podrá cambiarla en su perfil.`,
};

/**
 * Cuentas de la plataforma para el administrador del sistema: buscarlas y desactivarlas,
 * reactivarlas o restablecer su contraseña. El servidor decide si se puede (por ejemplo, no deja
 * sin administración a una organización); aquí se muestran sus respuestas.
 */
export function useUsersList() {
  const { currentUser } = useAuth();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<{ action: AccountAction; account: Account } | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  useEffect(() => {
    setPage(1);
  }, [query, status]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    usersService
      .list(
        {
          q: query.trim() || undefined,
          status: status === 'all' ? undefined : status,
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
        },
        controller.signal,
      )
      .then(({ total: count, items }) => {
        setAccounts(items);
        setTotal(count);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(err, 'No se pudieron cargar las cuentas.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, status, page, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const request = (action: AccountAction, account: Account) => {
    setPending({ action, account });
    setPassword('');
    setShowPassword(false);
    setPasswordError('');
    setDialogError(null);
  };

  const cancel = () => {
    if (saving) return;
    setPending(null);
  };

  const confirm = async () => {
    if (!pending) return;
    const { action, account } = pending;
    setDialogError(null);
    setPasswordError('');
    if (action === 'password') {
      const problem = initialPasswordProblem(password);
      if (problem) {
        setPasswordError(problem);
        document.getElementById('account-password')?.focus();
        return;
      }
    }
    setSaving(true);
    try {
      if (action === 'deactivate') await usersService.deactivate(account.id);
      else if (action === 'reactivate') await usersService.reactivate(account.id);
      else await usersService.resetPassword(account.id, password);
      setPending(null);
      setNotice(DONE[action](account.fullName));
      setReloadKey((key) => key + 1);
    } catch (err) {
      const matched = action === 'password' ? fieldErrors(err, ['password']) : {};
      if (matched.password) setPasswordError(matched.password);
      else setDialogError(errorMessage(err, 'No se pudo guardar el cambio.'));
    } finally {
      setSaving(false);
    }
  };

  return {
    accounts,
    total,
    loading,
    loadError,
    query,
    onSearch: setQuery,
    status,
    onStatusChange: setStatus,
    page,
    totalPages,
    goTo: (target: number) => setPage(Math.min(Math.max(1, target), totalPages)),
    isMe: (account: Account) => account.id === currentUser?.id,
    notice,
    pending,
    request,
    cancel,
    confirm,
    saving,
    dialogError,
    passwordField: {
      value: password,
      onChange: (value: string) => {
        setPassword(value);
        setPasswordError('');
      },
      visible: showPassword,
      onToggle: () => setShowPassword((shown) => !shown),
      error: passwordError,
    },
  };
}
