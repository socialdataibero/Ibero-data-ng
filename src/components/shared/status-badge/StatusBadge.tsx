import type { HTMLAttributes, ReactNode } from 'react';
import { IconBadge, lookFor, type BadgeLook } from './IconBadge';
import './status-badge.css';

export type StatusBadgeVariant = 'success' | 'warning' | 'neutral';

/** Estado de una cuenta, como lo muestra el badge. */
export type AccountState = 'active' | 'disabled' | 'temp-password';

/** Texto, ícono y color de cada estado: cambiar uno aquí lo cambia en todas las vistas. */
export const ACCOUNT_STATUS_BADGES: Record<AccountState, BadgeLook> = {
  active: { label: 'Activa', icon: 'circle-check', tone: 'success' },
  disabled: { label: 'Desactivada', icon: 'ban', tone: 'muted' },
  'temp-password': { label: 'Contraseña temporal', icon: 'key', tone: 'warning' },
};

/** Los estados de una cuenta, en el orden en que se muestran: activa o desactivada y, si aplica, contraseña temporal. */
export function accountStates(account: {
  isActive: boolean;
  mustChangePassword?: boolean;
}): AccountState[] {
  return [
    account.isActive ? 'active' : 'disabled',
    ...(account.mustChangePassword ? (['temp-password'] as const) : []),
  ];
}

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children?: ReactNode;
  /** Pastilla con fondo y borde (armonizador). No se usa junto con `status`. */
  variant?: StatusBadgeVariant;
  /**
   * Estado de una cuenta: ícono y texto, sin fondo. Un valor que no está en el mapa se muestra como
   * texto, sin ícono, en vez de romper la vista.
   */
  status?: AccountState | (string & {});
}

export function StatusBadge({
  children,
  variant = 'neutral',
  status,
  className = '',
  ...rest
}: StatusBadgeProps) {
  if (status !== undefined) {
    return (
      <IconBadge
        look={lookFor(ACCOUNT_STATUS_BADGES, status)}
        fallback={String(status)}
        className={className}
        {...rest}
      />
    );
  }

  const classes = ['status-badge', `status-badge--${variant}`, className].filter(Boolean).join(' ');

  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  );
}
