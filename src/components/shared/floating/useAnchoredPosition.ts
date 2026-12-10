import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react';

export type FloatingSide = 'top' | 'bottom';
export type FloatingAlign = 'center' | 'start' | 'end';

/** Distancia entre el ancla y lo flotante, y margen mínimo con los bordes de la ventana (spacing-1). */
const GAP = 8;
const EDGE = 8;

/**
 * Antes de medir: invisible pero enfocable (con `visibility: hidden` el menú no podría dar el foco
 * a su primera opción en cuanto se abre).
 */
const HIDDEN: CSSProperties = { position: 'fixed', top: 0, left: 0, opacity: 0, pointerEvents: 'none' };

/** Hasta dónde se puede subir: la barra superior fija (`AdminMainNav`) va encima de lo flotante. */
function topEdge(): number {
  const nav = document.querySelector('.admin-main-nav');
  return Math.max(0, nav?.getBoundingClientRect().bottom ?? 0) + EDGE;
}

/** Si algo de ese alto cabe en la ventana, arriba o abajo del ancla. */
export function fitsBeside(anchor: HTMLElement, height: number): boolean {
  const { top, bottom } = anchor.getBoundingClientRect();
  return top - GAP - height >= topEdge() || bottom + GAP + height <= window.innerHeight - EDGE;
}

/**
 * Coloca un elemento flotante (tooltip, menú) junto a su ancla con `position: fixed`, así no lo
 * recorta un contenedor con `overflow`. Va del lado pedido si cabe y si no, del otro; si no cabe en
 * ninguno, se sube lo necesario para que se vea completo. Nunca se sale de la ventana por los
 * lados. Se recoloca al desplazar la página o cambiar su tamaño.
 */
export function useAnchoredPosition(
  anchorRef: RefObject<HTMLElement | null>,
  floatingRef: RefObject<HTMLElement | null>,
  open: boolean,
  side: FloatingSide,
  align: FloatingAlign,
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>(HIDDEN);

  useLayoutEffect(() => {
    if (!open) {
      setStyle(HIDDEN);
      return undefined;
    }

    const place = () => {
      const anchor = anchorRef.current;
      const floating = floatingRef.current;
      if (!anchor || !floating) return;
      const a = anchor.getBoundingClientRect();
      const width = floating.offsetWidth;
      const height = floating.offsetHeight;
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight;

      const above = a.top - GAP - height;
      const below = a.bottom + GAP;
      const highest = topEdge();
      const fitsAbove = above >= highest;
      const fitsBelow = below + height <= viewportHeight - EDGE;
      const beside = side === 'top' ? (fitsAbove || !fitsBelow ? above : below) : fitsBelow || !fitsAbove ? below : above;
      const top =
        fitsAbove || fitsBelow
          ? beside
          : Math.max(highest, Math.min(beside, viewportHeight - EDGE - height));

      const wanted =
        align === 'center' ? a.left + a.width / 2 - width / 2 : align === 'end' ? a.right - width : a.left;
      const left = Math.min(Math.max(wanted, EDGE), Math.max(EDGE, viewportWidth - EDGE - width));

      setStyle({ position: 'fixed', top: Math.round(top), left: Math.round(left) });
    };

    place();
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, side, align, anchorRef, floatingRef]);

  return style;
}
