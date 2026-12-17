export interface User {
  id: string;
  email: string;
  fullName: string;
  isSysadmin: boolean;
  createdAt: string;
}

export type OrgRole = 'ADMIN' | 'EDITOR' | 'MEMBER';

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
