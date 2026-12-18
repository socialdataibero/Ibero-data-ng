import type { HTMLAttributes } from 'react';
import { ORG_ROLE_LABEL, type OrgRole } from '../../../core/models/user.model';
import { IconBadge, lookFor, type BadgeLook } from '../status-badge/IconBadge';

/** Rol de una persona: el del sistema o el que tiene en una organización. */
export type BadgeRole = 'super-admin' | 'admin' | 'editor' | 'member';

/** Texto, ícono y color de cada rol: cambiar uno aquí lo cambia en todas las vistas. */
export const ROLE_BADGES: Record<BadgeRole, BadgeLook> = {
  'super-admin': { label: 'Administrador del sistema', icon: 'crown', tone: 'violet' },
  admin: { label: ORG_ROLE_LABEL.ADMIN, icon: 'shield', tone: 'info' },
  editor: { label: ORG_ROLE_LABEL.EDITOR, icon: 'pencil', tone: 'aqua' },
  member: { label: ORG_ROLE_LABEL.MEMBER, icon: 'user', tone: 'secondary' },
};

/** El rol de una organización (`ADMIN`…) como lo recibe `RoleBadge`. */
export const ORG_ROLE_BADGE: Record<OrgRole, BadgeRole> = {
  ADMIN: 'admin',
  EDITOR: 'editor',
  MEMBER: 'member',
};

interface Props extends HTMLAttributes<HTMLSpanElement> {
  /** Un valor que no está en el mapa se muestra como texto, sin ícono, en vez de romper la vista. */
  role: BadgeRole | (string & {});
}

/** Ícono y texto, sin fondo (estilo en `status-badge.css`). */
export function RoleBadge({ role, className = '', ...rest }: Props) {
  return (
    <IconBadge
      look={lookFor(ROLE_BADGES, role)}
      fallback={String(role)}
      className={['role-badge', className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}
