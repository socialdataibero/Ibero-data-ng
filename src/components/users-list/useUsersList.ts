import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import type { Crumb } from '../shared/page-header/PageHeader';
import { useAuth } from '../../core/auth/useAuth';
import { errorMessage, fieldErrors } from '../../core/api/http';
import type { Account, AccountSort } from '../../core/models/user.model';
import { usersService } from '../../core/services/users.service';
import { organizationsService } from '../../core/services/organizations.service';
import { initialPasswordProblem } from '../../core/utils/validation';
import { filtersToParams, userFilterSections } from './user-filters';
import { pageSizeFrom, type PageSize } from './page-size';
import type { UserCreatedState } from '../user-create/useUserCreate';

export const CRUMBS: Crumb[] = [{ label: 'Inicio', href: '/dashboard' }, { label: 'Usuarios' }];

export const SORT_OPTIONS: { value: AccountSort; label: string }[] = [
  { value: 'name-asc', label: 'Nombre (A–Z)' },
  { value: 'name-desc', label: 'Nombre (Z–A)' },
  { value: 'recent', label: 'Más recientes' },
  { value: 'organizations-desc', label: 'Más organizaciones' },
];

export type AccountAction = 'deactivate' | 'reactivate' | 'password';

const DONE: Record<AccountAction, (name: string) => string> = {
  deactivate: (name) =>
    `Se desactivó la cuenta de ${name}. Sus sesiones se cerraron y no podrá entrar hasta que la reactives.`,
  reactivate: (name) => `Se reactivó la cuenta de ${name}. Entra con su contraseña de siempre.`,
  password: (name) =>
    `Se restableció la contraseña de ${name}. Entrégale la contraseña temporal; podrá cambiarla en su perfil.`,
};

/**
 * Cuentas de la plataforma para el administrador del sistema: buscarlas, filtrarlas (estado,
 * contraseña temporal, rol, organización; el servidor filtra) y desactivarlas,
 * reactivarlas o restablecer su contraseña. El servidor decide si se puede (por ejemplo, no deja
 * sin administración a una organización); aquí se muestran sus respuestas.
 */
export function useUsersList() {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  // Como en la vista armonizada: el tamaño de página va en la URL (`?limit=`) y sobrevive a recargar.
  const [pageSize, setPageSizeState] = useState<PageSize>(() =>
    pageSizeFrom(searchParams.get('limit')),
  );
  // Al volver de «Nuevo usuario»: se avisa una vez y se borra el estado, para que recargar no lo repita.
  const [created] = useState(
    () => (location.state as Partial<UserCreatedState> | null)?.userCreated,
  );

  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<AccountSort>('name-asc');
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [organizations, setOrganizations] = useState<{ id: string; name: string }[]>([]);
  const [orgsOf, setOrgsOf] = useState<Account | null>(null);
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [notice, setNotice] = useState<string | null>(
    created
      ? `Se creó la cuenta de ${created.fullName} (${created.email}). Entrégale la contraseña temporal; al entrar tendrá que elegir la suya.`
      : null,
  );
  const [pending, setPending] = useState<{ action: AccountAction; account: Account } | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const filterParams = useMemo(() => filtersToParams(activeFilters), [activeFilters]);
  const filterSections = useMemo(() => userFilterSections(organizations), [organizations]);

  // Opciones de «Organización» en los filtros. Si fallan, los demás filtros siguen sirviendo.
  useEffect(() => {
    let active = true;
    organizationsService
      .list()
      .then((items) => {
        if (!active) return;
        setOrganizations(
          items
            .map(({ id, name }) => ({ id, name }))
            .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (created) {
      void navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: null },
      );
    }
    // Solo al llegar: después, `location.search` cambia con el tamaño de página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [created]);

  useEffect(() => {
    setPage(1);
  }, [query, filterParams, sortOrder, pageSize]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    usersService
      .list(
        {
          q: query.trim() || undefined,
          ...filterParams,
          sort: sortOrder,
          limit: pageSize,
          offset: (page - 1) * pageSize,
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
  }, [query, filterParams, sortOrder, pageSize, page, reloadKey]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const setPageSize = useCallback(
    (size: PageSize) => {
      setPageSizeState(size);
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set('limit', String(size));
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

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
    sortOrder,
    onSortChange: setSortOrder,
    pageSize,
    setPageSize,
    canCreate: Boolean(currentUser?.isSysadmin),
    filtersOpen,
    setFiltersOpen,
    filterSections,
    activeFilters,
    setActiveFilters,
    orgsOf,
    showOrganizations: setOrgsOf,
    hideOrganizations: () => setOrgsOf(null),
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
