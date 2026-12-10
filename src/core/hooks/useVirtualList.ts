import { useCallback, useLayoutEffect, useState, type RefObject, type UIEvent } from 'react';

/** Filas que se pintan de más arriba y abajo de lo visible, para que no se vea el hueco al desplazar. */
const OVERSCAN = 6;

/**
 * Lista virtual de filas de alto fijo: solo pinta las que caben en `viewportRef` (que tiene
 * `overflow-y: auto`) más unas cuantas. El alto de fila se mide de la primera fila pintada
 * (`data-virtual-row`), así sigue a la tipografía de la plataforma y al menú de accesibilidad.
 */
export function useVirtualList(
  count: number,
  viewportRef: RefObject<HTMLElement | null>,
  active: boolean,
) {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [rowHeight, setRowHeight] = useState(0);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!active || !viewport) return undefined;
    const measure = () => {
      setViewportHeight(viewport.clientHeight);
      const row = viewport.querySelector<HTMLElement>('[data-virtual-row]');
      if (row && row.offsetHeight > 0) setRowHeight(row.offsetHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [active, viewportRef, count]);

  // Hasta medir, una ventana pequeña: la primera fila pintada da el alto.
  const height = rowHeight || 1;
  const start = rowHeight ? Math.max(0, Math.floor(scrollTop / height) - OVERSCAN) : 0;
  const end = rowHeight
    ? Math.min(count, Math.ceil((scrollTop + viewportHeight) / height) + OVERSCAN)
    : Math.min(count, OVERSCAN * 2);

  const onScroll = useCallback((event: UIEvent<HTMLElement>) => {
    setScrollTop(event.currentTarget.scrollTop);
  }, []);

  /** Desplaza lo mínimo para que la fila `index` quede a la vista. */
  const scrollToIndex = useCallback(
    (index: number) => {
      const viewport = viewportRef.current;
      if (!viewport || !rowHeight) return;
      const top = index * rowHeight;
      const bottom = top + rowHeight;
      if (top < viewport.scrollTop) viewport.scrollTop = top;
      else if (bottom > viewport.scrollTop + viewport.clientHeight) {
        viewport.scrollTop = bottom - viewport.clientHeight;
      }
      setScrollTop(viewport.scrollTop);
    },
    [viewportRef, rowHeight],
  );

  const resetScroll = useCallback(() => {
    if (viewportRef.current) viewportRef.current.scrollTop = 0;
    setScrollTop(0);
  }, [viewportRef]);

  return {
    start,
    end,
    /** Espacio antes y después de las filas pintadas, para que la barra de desplazamiento mida la lista entera. */
    before: start * (rowHeight || 0),
    after: Math.max(0, (count - end) * (rowHeight || 0)),
    onScroll,
    scrollToIndex,
    resetScroll,
  };
}
