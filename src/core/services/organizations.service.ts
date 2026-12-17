import { http } from '../api/http';
import type { Organization } from '../models/dataset.model';
import type { OrganizationMember, OrganizationMembership, OrgRole } from '../models/user.model';

export type OrganizationSort =
  'recent' | 'name-asc' | 'name-desc' | 'datasets-desc' | 'members-desc';

export interface ListOrganizationsParams {
  q?: string;
  terms?: string[];
  sort?: OrganizationSort;
  limit?: number;
  offset?: number;
}

export interface ListOrganizationsResult {
  total: number;
  items: Organization[];
}

function buildQuery(params: ListOrganizationsParams): string {
  const qs = new URLSearchParams();
  if (params.q) qs.set('q', params.q);
  for (const term of params.terms ?? []) qs.append('term', term);
  if (params.sort) qs.set('sort', params.sort);
  if (params.limit !== undefined) qs.set('limit', String(params.limit));
  if (params.offset !== undefined) qs.set('offset', String(params.offset));
  const query = qs.toString();
  return query ? `?${query}` : '';
}

/** Una persona por su correo; `fullName` y `password` solo si el correo todavía no tiene cuenta. */
export interface AddMemberByEmailPayload {
  email: string;
  role: OrgRole;
  fullName?: string;
  password?: string;
}

/** Una organización recién creada y lo que pasó con su primer administrador. */
export type CreatedOrganization = Organization & {
  firstAdmin: { userId: string; accountCreated: boolean };
};

export const organizationsService = {
  /** The signed-in user's memberships, with their role in each organization. */
  myMemberships: (signal?: AbortSignal) =>
    http.get<OrganizationMembership[]>('/users/me/organizations', signal),

  /** Paginated, filtered listing — drives the real Organizations list UI. */
  listPaged: (params: ListOrganizationsParams = {}, signal?: AbortSignal) =>
    http.get<ListOrganizationsResult>(`/organizations${buildQuery(params)}`, signal),

  recent: () => http.get<Organization[]>('/organizations/recent'),

  /** Bare list of every organization, for the dashboard summary widget. */
  list: async (): Promise<Organization[]> => {
    const { items } = await organizationsService.listPaged({ limit: 200 });
    return items;
  },

  get: (organizationId: string) => http.get<Organization>(`/organizations/${organizationId}`),

  /** La organización nace con su primer administrador: `firstAdmin` se busca o se crea por su correo. */
  create: (payload: {
    name: string;
    slug: string;
    description?: string;
    firstAdmin: Omit<AddMemberByEmailPayload, 'role'>;
  }) => http.post<CreatedOrganization>('/organizations', payload),

  /** Agrega a la persona; si el correo no tiene cuenta, la crea con la contraseña temporal. */
  addMemberByEmail: (organizationId: string, payload: AddMemberByEmailPayload) =>
    http.post<OrganizationMember & { accountCreated: boolean }>(
      `/organizations/${organizationId}/members/by-email`,
      payload,
    ),

  setMemberRole: (organizationId: string, userId: string, role: OrgRole) =>
    http.post<OrganizationMember>(`/organizations/${organizationId}/members`, { userId, role }),

  removeMember: (organizationId: string, userId: string) =>
    http.delete<OrganizationMember>(`/organizations/${organizationId}/members/${userId}`),

  remove: (organizationId: string) => http.delete<void>(`/organizations/${organizationId}`),
};
