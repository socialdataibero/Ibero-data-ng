import { OverflowMenu, type OverflowMenuItem } from '../shared/overflow-menu/OverflowMenu';
import { StatusBadge } from '../shared/status-badge/StatusBadge';
import type { Account } from '../../core/models/user.model';
import { countLabel } from '../../core/utils/count-label';
import { initialsFrom } from '../../core/utils/initials';
import type { AccountAction } from './useUsersList';
import './user-card.css';

export interface UserCardProps {
  account: Account;
  /** La cuenta de quien mira: lleva «tú» y no tiene menú (no puede desactivarse ni restablecerse). */
  isMe: boolean;
  onAction: (action: AccountAction, account: Account) => void;
  onShowOrganizations: (account: Account) => void;
}

/**
 * Una cuenta en la cuadrícula de «Usuarios». Su altura es fija: el nombre y el correo se cortan
 * en una línea y las organizaciones se ven en un diálogo, así que ninguna card crece.
 */
export function UserCard({ account, isMe, onAction, onShowOrganizations }: UserCardProps) {
  const organizations = account.memberships.length;

  return (
    <article className="card user-card" aria-label={account.fullName}>
      <div className="user-card__band" aria-hidden="true" />

      {isMe ? null : (
        <div className="user-card__menu">
          <OverflowMenu
            label={`Acciones de ${account.fullName}`}
            size="small"
            items={menuItems(account, onAction)}
          />
        </div>
      )}

      <div className="card-body user-card__body">
        <span className="user-card__avatar" aria-hidden="true">
          {initialsFrom(account.fullName)}
        </span>

        <h3 className="user-card__name">
          <span className="user-card__name-text" title={account.fullName}>
            {account.fullName}
          </span>
          {isMe ? <span className="user-card__me">tú</span> : null}
        </h3>
        <p className="user-card__email" title={account.email}>
          {account.email}
        </p>

        <div className="user-card__badges">
          {account.isActive ? (
            <StatusBadge variant="success">Activa</StatusBadge>
          ) : (
            <StatusBadge variant="neutral">Desactivada</StatusBadge>
          )}
          {account.mustChangePassword ? (
            <StatusBadge variant="warning">Contraseña temporal</StatusBadge>
          ) : null}
          {account.isSysadmin ? (
            <StatusBadge variant="neutral">Administrador del sistema</StatusBadge>
          ) : null}
        </div>

        <div className="user-card__footer">
          {organizations === 0 ? (
            <span className="user-card__no-orgs">Sin organización</span>
          ) : (
            <button
              type="button"
              className="user-card__orgs-link"
              aria-haspopup="dialog"
              onClick={() => onShowOrganizations(account)}
            >
              {countLabel(organizations, 'organización', 'organizaciones')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function menuItems(account: Account, onAction: UserCardProps['onAction']): OverflowMenuItem[] {
  return [
    {
      id: 'password',
      label: 'Restablecer contraseña',
      onSelect: () => onAction('password', account),
    },
    // `danger` hace que OverflowMenu la separe con una línea y la pinte en rojo.
    account.isActive
      ? {
          id: 'deactivate',
          label: 'Desactivar cuenta',
          danger: true,
          onSelect: () => onAction('deactivate', account),
        }
      : {
          id: 'reactivate',
          label: 'Reactivar cuenta',
          onSelect: () => onAction('reactivate', account),
        },
  ];
}
