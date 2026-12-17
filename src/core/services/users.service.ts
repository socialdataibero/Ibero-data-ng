import { http } from '../api/http';
import type { Account, AccountStatus } from '../models/user.model';

export interface ListAccountsParams {
  q?: string;
  status?: AccountStatus;
  limit?: number;
  offset?: number;
}

/** Cuentas de la plataforma. Solo el administrador del sistema puede usar estas rutas. */
export const usersService = {
  list: (params: ListAccountsParams, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.status) qs.set('status', params.status);
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    if (params.offset !== undefined) qs.set('offset', String(params.offset));
    const query = qs.toString();
    return http.get<{ total: number; items: Account[] }>(
      `/users${query ? `?${query}` : ''}`,
      signal,
    );
  },

  /** Cierra sus sesiones y ya no puede entrar. */
  deactivate: (userId: string) => http.post<Account>(`/users/${userId}/deactivate`, {}),

  /** Vuelve a entrar con su contraseña de siempre. */
  reactivate: (userId: string) => http.post<Account>(`/users/${userId}/reactivate`, {}),

  /** Pone una contraseña temporal y cierra sus sesiones. */
  resetPassword: (userId: string, password: string) =>
    http.post<Account>(`/users/${userId}/password`, { password }),
};
