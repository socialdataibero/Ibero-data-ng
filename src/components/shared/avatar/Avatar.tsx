import { initialsFrom } from '../../../core/utils/initials';
import './avatar.css';

export interface AvatarProps {
  /** Nombre de la persona: el avatar muestra sus iniciales. */
  name: string;
  /** `large`: 4rem, en las cards de «Usuarios»; `medium`: 2.5rem, en listas. */
  size?: 'medium' | 'large';
  className?: string;
}

/**
 * Círculo con las iniciales de una persona, en los colores neutros de la plataforma (como el de la
 * barra superior). Es decorativo: el nombre siempre está escrito al lado.
 */
export function Avatar({ name, size = 'medium', className = '' }: AvatarProps) {
  const classes = ['initials-avatar', `initials-avatar--${size}`, className]
    .filter(Boolean)
    .join(' ');
  return (
    <span className={classes} aria-hidden="true">
      {initialsFrom(name)}
    </span>
  );
}
