import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAnchoredPosition } from '../floating/useAnchoredPosition';
import { Tooltip } from '../tooltip/Tooltip';
import './overflow-menu.css';

export interface OverflowMenuItem {
  id: string;
  label: string;
  /** Texto de ayuda debajo de la opción, visible también en pantallas táctiles. */
  help?: string;
  /** Ruta interna: la opción es un enlace. */
  to?: string;
  onSelect?: () => void;
  /** Acción destructiva (borrar): va en el color de error. */
  danger?: boolean;
  disabled?: boolean;
  /** Texto completo al pasar el mouse, para una etiqueta que se corta (nombres de archivo). */
  title?: string;
}

interface Props {
  /** Nombre accesible del botón, por ejemplo «Más acciones de Censo 2020». */
  label: string;
  items: OverflowMenuItem[];
  /** `bare-secondary`: sin marco, para un menú dentro de una tabla. */
  variant?: 'secondary' | 'bare-secondary';
  /** `small`: el botón chico de la librería (`button-small`). */
  size?: 'default' | 'small';
  /**
   * Botón con texto en vez de «⋯» (por ejemplo «3 ediciones»): se ve tal cual, con una flecha,
   * y sin el tooltip «Más acciones». Su nombre accesible es ese texto.
   */
  trigger?: ReactNode;
  /** Encabezado atenuado arriba de las opciones (no se puede elegir). */
  heading?: string;
  /** Lista larga: ancho fijo, etiquetas cortadas y desplazamiento dentro del menú. */
  scroll?: boolean;
  className?: string;
}

function menuItems(menu: HTMLElement | null): HTMLElement[] {
  return Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
}

/**
 * Botón «⋯» que abre un menú de acciones (patrón «menu button» de WAI-ARIA): se abre con clic,
 * Enter, Espacio o las flechas; las flechas, Inicio y Fin recorren las opciones; Escape lo cierra
 * y devuelve el foco al botón, igual que Tab o un clic afuera.
 */
export function OverflowMenu({
  label,
  items,
  variant = 'secondary',
  size = 'default',
  trigger,
  heading,
  scroll = false,
  className,
}: Props) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  /** Opción que recibe el foco al abrir: la primera o, con flecha arriba, la última. */
  const [focusOnOpen, setFocusOnOpen] = useState<'first' | 'last'>('first');
  const style = useAnchoredPosition(triggerRef, menuRef, open, 'bottom', 'end');

  useEffect(() => {
    if (!open) return undefined;
    const list = menuItems(menuRef.current);
    (focusOnOpen === 'last' ? list[list.length - 1] : list[0])?.focus();

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, focusOnOpen]);

  if (items.length === 0) return null;

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  const openWith = (target: 'first' | 'last') => {
    setFocusOnOpen(target);
    setOpen(true);
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openWith('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openWith('last');
    }
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const list = menuItems(menuRef.current);
    const index = list.indexOf(document.activeElement as HTMLElement);
    const focusAt = (next: number) => list[(next + list.length) % list.length]?.focus();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusAt(index + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusAt(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusAt(0);
        break;
      case 'End':
        event.preventDefault();
        focusAt(list.length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'Tab':
        // El foco vuelve al botón y Tab sigue desde ahí, como si el menú no estuviera.
        close(true);
        break;
      default:
        break;
    }
  };

  const select = (item: OverflowMenuItem) => {
    close(true);
    item.onSelect?.();
  };

  return (
    <>
      {trigger ? (
        <button
          ref={triggerRef}
          type="button"
          className={[
            'button',
            `button-${variant}`,
            size === 'small' ? 'button-small' : '',
            'overflow-menu__trigger overflow-menu__trigger--text',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => (open ? close(false) : openWith('first'))}
          onKeyDown={onTriggerKeyDown}
        >
          {trigger}
          <span className="pictogram-angle-down" aria-hidden="true" />
        </button>
      ) : (
        <Tooltip content="Más acciones" describe={false}>
          <button
            ref={triggerRef}
            type="button"
            className={[
              'button',
              `button-${variant}`,
              size === 'small' ? 'button-small' : '',
              'button-pictogram overflow-menu__trigger',
              className,
            ]
              .filter(Boolean)
              .join(' ')}
            aria-label={label}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            onClick={() => (open ? close(false) : openWith('first'))}
            onKeyDown={onTriggerKeyDown}
          >
            <svg
              className="overflow-menu__dots"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </button>
        </Tooltip>
      )}

      {open
        ? createPortal(
            <ul
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label={label}
              className={scroll ? 'overflow-menu overflow-menu--scroll' : 'overflow-menu'}
              style={style}
              onKeyDown={onMenuKeyDown}
            >
              {heading ? (
                <li role="presentation" className="overflow-menu__heading">
                  {heading}
                </li>
              ) : null}
              {items.map((item) => {
                const helpId = item.help ? `${menuId}-${item.id}-help` : undefined;
                const classes = [
                  'overflow-menu__item',
                  item.danger ? 'overflow-menu__item--danger' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                const body = (
                  <>
                    <span className="overflow-menu__label">{item.label}</span>
                    {item.help ? (
                      <span id={helpId} className="overflow-menu__help">
                        {item.help}
                      </span>
                    ) : null}
                  </>
                );
                return (
                  <li key={item.id} role="none">
                    {item.to && !item.disabled ? (
                      <Link
                        to={item.to}
                        role="menuitem"
                        tabIndex={-1}
                        className={classes}
                        aria-describedby={helpId}
                        title={item.title}
                        onClick={() => close(false)}
                      >
                        {body}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        className={classes}
                        aria-describedby={helpId}
                        aria-disabled={item.disabled || undefined}
                        title={item.title}
                        onClick={() => (item.disabled ? undefined : select(item))}
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>,
            document.body,
          )
        : null}
    </>
  );
}
