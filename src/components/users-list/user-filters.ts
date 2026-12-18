import type { FilterSection } from '../shared/filters/Filters';
import type { ListAccountsParams } from '../../core/services/users.service';
import { ORG_ROLE_LABEL, type OrgRole } from '../../core/models/user.model';

/**
 * Filtros de «Usuarios». Cada opción es un id con prefijo (`status:active`, `role:ADMIN`,
 * `org:<id>`…) que `filtersToParams` convierte en la consulta de `GET /users`. Dentro de una
 * subsección las opciones se suman; entre subsecciones, la cuenta tiene que cumplirlas todas.
 */

const ROLES: OrgRole[] = ['ADMIN', 'EDITOR', 'MEMBER'];

export function userFilterSections(organizations: { id: string; name: string }[]): FilterSection[] {
  return [
    {
      id: 'account',
      label: 'Cuenta',
      subsections: [
        {
          id: 'status',
          label: 'Estado',
          options: [
            { id: 'status:active', label: 'Activas' },
            { id: 'status:inactive', label: 'Desactivadas' },
          ],
        },
        {
          id: 'password',
          label: 'Contraseña',
          options: [
            { id: 'password:temporary', label: 'Temporal, sin cambiar' },
            { id: 'password:own', label: 'Elegida por la persona' },
          ],
        },
      ],
    },
    {
      id: 'memberships',
      label: 'Organizaciones',
      subsections: [
        {
          id: 'role',
          label: 'Rol',
          options: ROLES.map((role) => ({ id: `role:${role}`, label: ORG_ROLE_LABEL[role] })),
        },
        ...(organizations.length
          ? [
              {
                id: 'organization',
                label: 'Organización',
                options: organizations.map(({ id, name }) => ({ id: `org:${id}`, label: name })),
              },
            ]
          : []),
      ],
    },
  ];
}

type FilterParams = Pick<
  ListAccountsParams,
  'status' | 'role' | 'organizationId' | 'mustChangePassword'
>;

/** Los filtros elegidos, como parámetros de `usersService.list`. Marcar las dos opciones de un par es no filtrar. */
export function filtersToParams(ids: string[]): FilterParams {
  const values = (prefix: string) =>
    ids.filter((id) => id.startsWith(`${prefix}:`)).map((id) => id.slice(prefix.length + 1));

  const status = values('status');
  const password = values('password');
  const role = values('role').filter((value): value is OrgRole => ROLES.includes(value as OrgRole));
  const organizationId = values('org');

  return {
    ...(status.length === 1 ? { status: status[0] === 'active' ? 'active' : 'inactive' } : {}),
    ...(password.length === 1 ? { mustChangePassword: password[0] === 'temporary' } : {}),
    ...(role.length ? { role } : {}),
    ...(organizationId.length ? { organizationId } : {}),
  };
}
