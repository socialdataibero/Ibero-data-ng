import type { OrganizationMember, OrgRole } from '../../core/models/user.model';

/** Un miembro para las pruebas: `key` da el id, el nombre y el correo. */
export function member(key: string, role: OrgRole): OrganizationMember {
  return {
    id: `m-${key}`,
    userId: `u-${key}`,
    role,
    user: {
      id: `u-${key}`,
      fullName: `Persona ${key.toUpperCase()}`,
      email: `${key}@permisos.test`,
    },
  };
}

/** Como en el mockup: un administrador, dos editores y un miembro. */
export const FOUR_MEMBERS: OrganizationMember[] = [
  member('admin', 'ADMIN'),
  member('editor1', 'EDITOR'),
  member('editor2', 'EDITOR'),
  member('miembro', 'MEMBER'),
];
