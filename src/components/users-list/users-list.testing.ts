import type { Account, OrgRole } from '../../core/models/user.model';

/** Una cuenta para las pruebas de «Usuarios»; `organizations` cuántas membresías lleva. */
export function account(overrides: Partial<Account> & { organizations?: number } = {}): Account {
  const { organizations = 0, ...rest } = overrides;
  const roles: OrgRole[] = ['ADMIN', 'EDITOR', 'MEMBER'];
  return {
    id: 'u1',
    email: 'ana@ibero.mx',
    fullName: 'Ana Torres',
    isSysadmin: false,
    mustChangePassword: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    isActive: true,
    memberships: Array.from({ length: organizations }, (_, index) => ({
      role: roles[index % roles.length],
      organization: { id: `org-${index + 1}`, name: `Organización ${index + 1}` },
    })),
    ...rest,
  };
}
