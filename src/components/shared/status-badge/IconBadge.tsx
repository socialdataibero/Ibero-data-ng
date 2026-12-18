import type { HTMLAttributes } from 'react';
import { TablerIcon, type TablerIconName } from '../icon/TablerIcon';
import './status-badge.css';

/** Colores de los badges de ícono y texto; cada uno sale de un token (ver `status-badge.css`). */
export type BadgeTone = 'success' | 'warning' | 'muted' | 'secondary' | 'info' | 'violet' | 'aqua';

/** Cómo se ve un valor: su texto, su ícono y su color. Los mapas de estado y rol usan esto. */
export interface BadgeLook {
  label: string;
  icon: TablerIconName;
  tone: BadgeTone;
}

/**
 * El aspecto de `key` en `map`, o `undefined` si no está. Solo claves propias del mapa: un valor
 * como «constructor» no debe encontrar lo que hereda cualquier objeto.
 */
export function lookFor<K extends string>(
  map: Record<K, BadgeLook>,
  key: string,
): BadgeLook | undefined {
  return Object.prototype.hasOwnProperty.call(map, key) ? map[key as K] : undefined;
}

interface Props extends HTMLAttributes<HTMLSpanElement> {
  /** `undefined`: valor desconocido; se muestra `fallback` sin ícono, en el color secundario. */
  look: BadgeLook | undefined;
  fallback: string;
}

/** «Activa» en vez de «activa»: solo la primera letra. */
function sentenceCase(text: string): string {
  return text ? text[0].toLocaleUpperCase('es-MX') + text.slice(1) : text;
}

/**
 * Ícono y texto, sin fondo ni borde. El color nunca es la única pista: el texto siempre está
 * escrito y el ícono es decorativo.
 */
export function IconBadge({ look, fallback, className = '', ...rest }: Props) {
  const classes = ['icon-badge', `icon-badge--${look?.tone ?? 'secondary'}`, className]
    .filter(Boolean)
    .join(' ');
  return (
    <span className={classes} {...rest}>
      {look ? <TablerIcon name={look.icon} size={16} className="icon-badge__icon" /> : null}
      {look ? look.label : sentenceCase(fallback)}
    </span>
  );
}
