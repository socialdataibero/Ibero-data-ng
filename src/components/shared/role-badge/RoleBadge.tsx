import { ORG_ROLE_LABEL, type OrgRole } from '../../../core/models/user.model';
import '../status-badge/status-badge.css';
import './role-badge.css';

/**
 * El rol de una persona en una organización, como pastilla. Tiene la forma de `StatusBadge` y un
 * color por rol con tokens de la plataforma: Administrador morado, Editor azul, Miembro gris.
 */
export function RoleBadge({ role, className = '' }: { role: OrgRole; className?: string }) {
  const classes = ['status-badge', 'role-badge', `role-badge--${role.toLowerCase()}`, className]
    .filter(Boolean)
    .join(' ');
  return <span className={classes}>{ORG_ROLE_LABEL[role]}</span>;
}
