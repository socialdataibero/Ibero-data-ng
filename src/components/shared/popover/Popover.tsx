import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { COMPACT_QUERY, useMediaQuery } from '../../../core/hooks/useMediaQuery';
import {
  fitsBeside,
  useAnchoredPosition,
  type FloatingAlign,
} from '../floating/useAnchoredPosition';
import { Tooltip } from '../tooltip/Tooltip';
import './popover.css';

interface PopoverProps {
  open: boolean;
  /** `returnFocus`: si el foco vuelve al ancla (Escape, Tab) o se queda donde el usuario hizo clic. */
  onClose: (returnFocus: boolean) => void;
  anchorRef: RefObject<HTMLElement | null>;
  /** Nombre accesible del diálogo. */
  label: string;
  align?: FloatingAlign;
  id?: string;
  className?: string;
  /** Para quien necesita medir el panel o darle el foco. */
  panelRef?: RefObject<HTMLDivElement | null>;
  onKeyDown?: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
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
  panelRef: givenPanelRef,
  onKeyDown,
  children,
}: PopoverProps) {
  const ownPanelRef = useRef<HTMLDivElement>(null);
  const panelRef = givenPanelRef ?? ownPanelRef;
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
  }, [open, onClose, anchorRef, panelRef]);

  if (!open) return null;
  return createPortal(
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className={['popover', className].filter(Boolean).join(' ')}
      style={style}
      onKeyDown={onKeyDown}
    >
      {children}
    </div>,
    document.body,
  );
}

/** Lo que recibe el foco con un clic (o lo pasa a su campo, como `label`). */
const CONTROL = 'a[href], button, input, select, textarea, summary, label, [tabindex]';

/**
 * Tras un clic afuera, el foco vuelve al botón en cuanto el clic termina, salvo que haya sido en
 * otro control, que se queda con él. Si el toque acaba en un desplazamiento no hay clic, y el
 * siguiente toque lo descarta.
 */
function returnFocusAfterClick(button: HTMLButtonElement | null) {
  const abort = new AbortController();
  const { signal } = abort;
  const onClick = (event: MouseEvent) => {
    abort.abort();
    if (event.target instanceof Element && event.target.closest(CONTROL)) return;
    if (document.activeElement === document.body) button?.focus({ preventScroll: true });
  };
  document.addEventListener('click', onClick, { signal });
  document.addEventListener('pointerdown', () => abort.abort(), { signal });
}

interface PopoverSheetProps {
  id: string;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** El contenido de `PopoverButton` en el diálogo de la plataforma (`modal`). */
function PopoverSheet({ id, title, onClose, children }: PopoverSheetProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    document.body.classList.add('overflow-hidden');
    return () => document.body.classList.remove('overflow-hidden');
  }, []);

  // Mientras el diálogo está abierto, lo de afuera no puede recibir el foco: se cierra antes.
  const close = () => {
    dialogRef.current?.close();
    onClose();
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      id={id}
      className="modal popover-sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
    >
      <div className="modal-container">
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">
            {title}
          </h2>
          <button
            type="button"
            className="button-pictogram button-bare-secondary modal-close popover-sheet__close"
            aria-label="Cerrar"
            onClick={close}
          >
            <span className="pictogram-close" aria-hidden="true" />
          </button>
        </div>
        <div className="modal-body popover-sheet__body">{children}</div>
      </div>
    </dialog>,
    document.body,
  );
}

/** `note`: 16rem, una nota corta; `wide`: 20rem, varios párrafos; `large`: 26rem, con listas. */
export type PopoverSize = 'note' | 'wide' | 'large';

const SIZE_CLASS: Record<PopoverSize, string> = {
  note: 'popover--note',
  wide: 'popover--note popover--wide',
  large: 'popover--note popover--large',
};

interface PopoverButtonProps {
  /** Nombre accesible del botón y del panel, por ejemplo «Qué significa Edición». */
  label: string;
  /** Lo que se ve en el botón (un ícono). */
  children: ReactNode;
  /** Lo que dice el panel; puede llevar enlaces y botones. */
  content: ReactNode;
  /** Encabezado visible dentro del panel. */
  title?: string;
  /** Texto corto al pasar el mouse; en pantallas táctiles no aparece, pero el panel sí. */
  tooltip?: string;
  size?: PopoverSize;
  align?: FloatingAlign;
  className?: string;
}

/**
 * Un ícono (ⓘ, ⚠) que abre un panel con su explicación al hacer clic o tocarlo, para no
 * depender de un tooltip en pantallas táctiles. Al abrir, el foco entra al panel, para que Tab
 * llegue a sus enlaces; al cerrar vuelve al botón, salvo que el clic haya sido en otro control.
 * En una pantalla angosta donde no cabe junto al botón, se abre como el diálogo de la plataforma.
 */
export function PopoverButton({
  label,
  children,
  content,
  title,
  tooltip,
  size = 'note',
  align = 'start',
  className,
}: PopoverButtonProps) {
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const compact = useMediaQuery(COMPACT_QUERY);
  const [open, setOpen] = useState(false);
  const [asSheet, setAsSheet] = useState(false);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    setAsSheet(false);
    if (returnFocus) buttonRef.current?.focus();
    else returnFocusAfterClick(buttonRef.current);
  }, []);

  // Antes de pintar: si no cabe arriba ni abajo del botón, va en el diálogo.
  useLayoutEffect(() => {
    if (!open || !compact || asSheet) return;
    const anchor = buttonRef.current;
    const panel = panelRef.current;
    if (anchor && panel && !fitsBeside(anchor, panel.offsetHeight)) setAsSheet(true);
  }, [open, compact, asSheet]);

  useEffect(() => {
    if (open && !asSheet) panelRef.current?.focus({ preventScroll: true });
  }, [open, asSheet]);

  // El panel se pinta al final del documento, así que el orden de Tab se lleva aquí: recorre sus
  // enlaces y, al salir, cierra el panel y sigue desde el botón.
  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const links = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)'),
    );
    const index = links.indexOf(document.activeElement as HTMLElement);
    const next = links[event.shiftKey ? index - 1 : index + 1];
    if (next) {
      event.preventDefault();
      next.focus();
      return;
    }
    if (event.shiftKey) event.preventDefault();
    close(true);
  };

  const button = (
    <button
      ref={buttonRef}
      type="button"
      className={['popover-button', className].filter(Boolean).join(' ')}
      aria-label={label}
      aria-expanded={open}
      aria-controls={open ? id : undefined}
      onClick={() => (open ? close(true) : setOpen(true))}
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
      {asSheet ? (
        <PopoverSheet id={id} title={title ?? label} onClose={() => close(true)}>
          {content}
        </PopoverSheet>
      ) : (
        <Popover
          id={id}
          open={open}
          onClose={close}
          anchorRef={buttonRef}
          panelRef={panelRef}
          label={label}
          align={align}
          className={SIZE_CLASS[size]}
          onKeyDown={onPanelKeyDown}
        >
          {title ? <p className="popover__title">{title}</p> : null}
          {content}
        </Popover>
      )}
    </>
  );
}
