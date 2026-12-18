import { http } from '../api/http';
import type { Account, AccountSort, AccountStatus, OrgRole, User } from '../models/user.model';

export interface ListAccountsParams {
  q?: string;
  status?: AccountStatus;
  /** Con alguno de estos roles (en alguna de `organizationId`, si se da). */
  role?: OrgRole[];
  /** Miembro de alguna de estas organizaciones. */
  organizationId?: string[];
  /** `true`: solo quien sigue con una contraseña temporal. */
  mustChangePassword?: boolean;
  sort?: AccountSort;
  limit?: number;
  offset?: number;
}

export interface NewAccountPayload {
  fullName: string;
  email: string;
  /** Temporal: al menos 10 caracteres, con una letra y un número. */
  password: string;
}

/** Cuentas de la plataforma. Solo el administrador del sistema puede usar estas rutas. */
export const usersService = {
  list: (params: ListAccountsParams, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.status) qs.set('status', params.status);
    for (const role of params.role ?? []) qs.append('role', role);
    for (const id of params.organizationId ?? []) qs.append('organizationId', id);
    if (params.mustChangePassword !== undefined) {
      qs.set('mustChangePassword', String(params.mustChangePassword));
    }
    if (params.sort) qs.set('sort', params.sort);
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    if (params.offset !== undefined) qs.set('offset', String(params.offset));
    const query = qs.toString();
    return http.get<{ total: number; items: Account[] }>(
      `/users${query ? `?${query}` : ''}`,
      signal,
    );
  },

  /**
   * Crea una cuenta con una contraseña temporal: al entrar, la persona tendrá que elegir la suya.
   * Solo el administrador del sistema; un correo que ya tiene cuenta da `409 email_already_registered`.
   */
  create: (payload: NewAccountPayload) =>
    http.post<Pick<User, 'id' | 'email' | 'fullName' | 'isSysadmin'>>('/auth/register', payload),

  /** Cierra sus sesiones y ya no puede entrar. */
  deactivate: (userId: string) => http.post<Account>(`/users/${userId}/deactivate`, {}),

  /** Vuelve a entrar con su contraseña de siempre. */
  reactivate: (userId: string) => http.post<Account>(`/users/${userId}/reactivate`, {}),

  /** Pone una contraseña temporal y cierra sus sesiones. */
  resetPassword: (userId: string, password: string) =>
    http.post<Account>(`/users/${userId}/password`, { password }),
};
