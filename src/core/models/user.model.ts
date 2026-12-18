export interface User {
  id: string;
  email: string;
  fullName: string;
  isSysadmin: boolean;
  /** Entró con una contraseña temporal: antes de seguir tiene que elegir la suya (M17). */
  mustChangePassword?: boolean;
  createdAt: string;
}

export type OrgRole = 'ADMIN' | 'EDITOR' | 'MEMBER';

/** Una cuenta como la ve el administrador del sistema en «Usuarios». */
export interface Account extends User {
  isActive: boolean;
  memberships: { role: OrgRole; organization: { id: string; name: string } }[];
}

export type AccountStatus = 'active' | 'inactive';

/** Orden de la lista de cuentas (`GET /users?sort=`). */
export type AccountSort = 'name-asc' | 'name-desc' | 'recent' | 'organizations-desc';

export const ORG_ROLE_LABEL: Record<OrgRole, string> = {
  ADMIN: 'Administrador',
  EDITOR: 'Editor',
  MEMBER: 'Miembro',
};

/** Una persona dentro de una organización, con su rol ahí. */
export interface OrganizationMember {
  id: string;
  userId: string;
  role: OrgRole;
  user: Pick<User, 'id' | 'email' | 'fullName'>;
}

export interface OrganizationMembership {
  id: string;
  role: OrgRole;
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}
