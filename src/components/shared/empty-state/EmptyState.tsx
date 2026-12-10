import type { ReactNode } from 'react';
import './empty-state.css';

interface Props {
  /** Clase del ícono de la plataforma, por ejemplo `pictogram-layers`. */
  icon: string;
  title: string;
  /** Qué hacer para que deje de estar vacío. */
  children?: ReactNode;
  /** Botones, si la acción no está ya a la vista. */
  actions?: ReactNode;
}

/** Una lista que todavía no tiene nada (no es el resultado vacío de una búsqueda). */
export function EmptyState({ icon, title, children, actions }: Props) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">
        <span className={icon} />
      </div>
      <p className="empty-state__title">{title}</p>
      {children ? <p className="empty-state__text">{children}</p> : null}
      {actions}
    </div>
  );
}
