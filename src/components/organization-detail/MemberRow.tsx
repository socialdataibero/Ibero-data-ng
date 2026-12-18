import { Avatar } from '../shared/avatar/Avatar';
import { OverflowMenu } from '../shared/overflow-menu/OverflowMenu';
import { ORG_ROLE_BADGE, RoleBadge } from '../shared/role-badge/RoleBadge';
import type { OrganizationMember } from '../../core/models/user.model';

interface Props {
  member: OrganizationMember;
  /** La fila de quien mira: lleva «tú» y no tiene menú. */
  isMe: boolean;
  /** Administradores de la organización y el sysadmin: las demás filas llevan «⋯». */
  canManage: boolean;
  onChangeRole: (member: OrganizationMember) => void;
  onRemove: (member: OrganizationMember) => void;
}

/** Una persona de la organización: avatar, nombre, correo, rol y, para quien administra, «⋯». */
export function MemberRow({ member, isMe, canManage, onChangeRole, onRemove }: Props) {
  const { fullName, email } = member.user;

  return (
    <li className="member-row">
      <Avatar name={fullName} />
      <div className="member-row__who">
        <p className="member-row__name">
          <span className="member-row__name-text" title={fullName}>
            {fullName}
          </span>
          {isMe ? <span className="member-row__me">tú</span> : null}
        </p>
        <p className="member-row__email" title={email}>
          {email}
        </p>
      </div>
      <RoleBadge role={ORG_ROLE_BADGE[member.role]} />
      {canManage ? (
        // El lugar del «⋯» se guarda también en la fila propia, para que las pastillas queden alineadas.
        <div className="member-row__menu">
          {isMe ? null : (
            <OverflowMenu
              label={`Acciones de ${fullName}`}
              size="small"
              items={[
                { id: 'role', label: 'Cambiar rol', onSelect: () => onChangeRole(member) },
                {
                  id: 'remove',
                  label: 'Quitar de la organización',
                  danger: true,
                  onSelect: () => onRemove(member),
                },
              ]}
            />
          )}
        </div>
      ) : null}
    </li>
  );
}
