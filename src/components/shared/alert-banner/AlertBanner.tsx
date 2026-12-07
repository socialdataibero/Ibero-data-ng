import type { ReactNode } from 'react';
import './alert-banner.css';

interface Props {
  /** El aviso, en una línea (puede llevar un ⓘ con su explicación). */
  children: ReactNode;
  /** Botones a la derecha; en pantallas angostas van abajo, repartidos a lo ancho. */
  actions?: ReactNode;
  className?: string;
}

/** Aviso de una línea con los colores de alerta del tema (claro y oscuro). */
export function AlertBanner({ children, actions, className }: Props) {
  return (
    <div className={['alert-banner', className].filter(Boolean).join(' ')} role="status">
      <p className="alert-banner__text">
        <span className="pictogram-alert alert-banner__icon" aria-hidden="true" />
        <span>{children}</span>
      </p>
      {actions ? <div className="alert-banner__actions">{actions}</div> : null}
    </div>
  );
}
