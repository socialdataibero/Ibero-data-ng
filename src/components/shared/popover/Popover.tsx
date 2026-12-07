import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useAnchoredPosition, type FloatingAlign } from '../floating/useAnchoredPosition';
import { Tooltip } from '../tooltip/Tooltip';
import './popover.css';

interface PopoverProps {
  open: boolean;
  /** `returnFocus`: si el foco vuelve al ancla (Escape) o se queda donde el usuario hizo clic. */
  onClose: (returnFocus: boolean) => void;
  anchorRef: RefObject<HTMLElement | null>;
  /** Nombre accesible del diálogo. */
  label: string;
  align?: FloatingAlign;
  id?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Panel flotante junto a un ancla (patrón «disclosure» no modal): se pinta en `document.body`
 * con `useAnchoredPosition`, como Tooltip y OverflowMenu, y se cierra con Escape o con un clic
 * afuera. Quien lo abre decide dónde va el foco al abrir.
 */
export function Popover({
  open,
  onClose,
  anchorRef,
  label,
  align = 'start',
  id,
  className,
  children,
}: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const style = useAnchoredPosition(anchorRef, panelRef, open, 'bottom', align);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onClose(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose(true);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, anchorRef]);

  if (!open) return null;
  return createPortal(
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-label={label}
      className={['popover', className].filter(Boolean).join(' ')}
      style={style}
    >
      {children}
    </div>,
    document.body,
  );
}

interface PopoverButtonProps {
  /** Nombre accesible del botón y del panel, por ejemplo «Qué significa Edición». */
  label: string;
  /** Lo que se ve en el botón (un ícono). */
  children: ReactNode;
  /** Lo que dice el panel. */
  content: ReactNode;
  /** Texto corto al pasar el mouse; en pantallas táctiles no aparece, pero el panel sí. */
  tooltip?: string;
  /** Una explicación más larga (varios párrafos): el panel mide 20rem en vez de 16rem. */
  wide?: boolean;
  className?: string;
}

/**
 * Un ícono (ⓘ, ⚠) que abre un panel con su explicación al hacer clic o tocarlo, para no
 * depender de un tooltip en pantallas táctiles.
 */
export function PopoverButton({
  label,
  children,
  content,
  tooltip,
  wide = false,
  className,
}: PopoverButtonProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  const button = (
    <button
      ref={buttonRef}
      type="button"
      className={['popover-button', className].filter(Boolean).join(' ')}
      aria-label={label}
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      onClick={() => setOpen((v) => !v)}
    >
      {children}
    </button>
  );

  return (
    <>
      {tooltip ? (
        <Tooltip content={tooltip} describe={false} disabled={open}>
          {button}
        </Tooltip>
      ) : (
        button
      )}
      <Popover
        id={id}
        open={open}
        onClose={close}
        anchorRef={buttonRef}
        label={label}
        className={wide ? 'popover--note popover--wide' : 'popover--note'}
      >
        {content}
      </Popover>
    </>
  );
}
