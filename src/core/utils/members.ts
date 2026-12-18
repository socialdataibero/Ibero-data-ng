import type { OrganizationMember, OrgRole } from '../models/user.model';

/** Chip de filtro en «Miembros»: todos o un rol. */
export type RoleFilter = 'all' | OrgRole;

/** En el orden en que se muestran los chips. */
export const ROLE_FILTERS: RoleFilter[] = ['all', 'ADMIN', 'EDITOR', 'MEMBER'];

/** Cuántas personas hay en total y con cada rol, para el contador de cada chip. */
export function roleCounts(
  members: Pick<OrganizationMember, 'role'>[],
): Record<RoleFilter, number> {
  const counts: Record<RoleFilter, number> = {
    all: members.length,
    ADMIN: 0,
    EDITOR: 0,
    MEMBER: 0,
  };
  for (const { role } of members) counts[role] += 1;
  return counts;
}

/** Las personas que muestra el chip elegido, en el mismo orden en que llegaron. */
export function membersWithRole<T extends Pick<OrganizationMember, 'role'>>(
  members: T[],
  filter: RoleFilter,
): T[] {
  return filter === 'all' ? members : members.filter((member) => member.role === filter);
}
