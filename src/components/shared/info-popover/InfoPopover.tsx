import type { ReactNode } from 'react';
import type { FloatingAlign } from '../floating/useAnchoredPosition';
import { PopoverButton, type PopoverSize } from '../popover/Popover';
import './info-popover.css';

interface BaseProps {
  /** Encabezado visible dentro del panel. */
  title?: string;
  /** Texto corto al pasar el mouse; en pantallas táctiles no aparece. */
  tooltip?: string;
  /** Ancho del panel. Por defecto, `wide` con texto y `note` si solo es el ícono. */
  size?: PopoverSize;
  align?: FloatingAlign;
  /** La explicación: texto, listas, enlaces o botones. */
  children: ReactNode;
}

/** Con `label`, el botón es «ⓘ texto»; sin él es solo el ícono y `ariaLabel` es obligatorio. */
type InfoPopoverProps = BaseProps &
  ({ label: string; ariaLabel?: string } | { label?: undefined; ariaLabel: string });

/**
 * «ⓘ Cómo funciona»: la ayuda de una página, una sección o una columna, en un panel que se abre
 * con un clic o un toque. La posición, el teclado y el diálogo en pantallas angostas son los de
 * `PopoverButton`, que sirve para otros íconos (⚠).
 */
export function InfoPopover({
  label,
  ariaLabel,
  title,
  tooltip,
  size = label ? 'wide' : 'note',
  align,
  children,
}: InfoPopoverProps) {
  return (
    <PopoverButton
      label={ariaLabel ?? label ?? ''}
      title={title}
      tooltip={tooltip}
      size={size}
      align={align}
      className={label ? 'info-popover--labeled' : undefined}
      content={children}
    >
      <span className="pictogram-info" aria-hidden="true" />
      {label}
    </PopoverButton>
  );
}
