import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useAnchoredPosition } from '../floating/useAnchoredPosition';
import './tooltip.css';

interface Props {
  /** El texto del tooltip. */
  content: ReactNode;
  /** Lo que lo muestra: al pasar el mouse o al recibir el foco con el teclado. */
  children: ReactElement<{ 'aria-describedby'?: string }>;
  /**
   * Si el tooltip describe al elemento (`aria-describedby`). Sin esto solo es visual, para algo
   * que ya lee su información por otro lado (los segmentos de `MappingBar`).
   */
  describe?: boolean;
  /** No lo muestra (por ejemplo, mientras el botón tiene abierto su propio panel). */
  disabled?: boolean;
  className?: string;
}

/**
 * Tooltip accesible: aparece con el mouse y con el foco del teclado, se cierra con Escape y no se
 * muestra en pantallas táctiles, donde no hay forma de pasar el mouse (por eso nada importante
 * debe vivir solo aquí). Se pinta en `document.body`, así no lo recorta ningún contenedor.
 */
export function Tooltip({
  content,
  children,
  describe = true,
  disabled = false,
  className,
}: Props) {
  const id = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = (hovered || focused) && !dismissed && !disabled;
  const style = useAnchoredPosition(anchorRef, bubbleRef, visible, 'top', 'center');

  useEffect(() => {
    if (!visible) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDismissed(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible]);

  useEffect(() => {
    if (!hovered && !focused) setDismissed(false);
  }, [hovered, focused]);

  const bubble =
    visible || describe
      ? createPortal(
          <span
            ref={bubbleRef}
            id={id}
            role="tooltip"
            className="tooltip"
            hidden={!visible}
            style={style}
          >
            {content}
          </span>,
          document.body,
        )
      : null;

  return (
    <span
      ref={anchorRef}
      className={['tooltip-anchor', className].filter(Boolean).join(' ')}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      // Solo con el foco del teclado: no al devolverlo al botón después de un clic.
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
    >
      {describe ? cloneElement(children, { 'aria-describedby': id }) : children}
      {bubble}
    </span>
  );
}
