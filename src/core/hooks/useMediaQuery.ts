import { useCallback, useSyncExternalStore } from 'react';

/** Ancho por debajo del corte de la plataforma (sectei-styles.css: `max-width: 767px`). */
export const COMPACT_QUERY = '(max-width: 767px)';

/**
 * Ancho por debajo del corte de 1024 px de la plataforma (`min-width: 1024px`). Con el menú
 * lateral abierto, una tarjeta a 768–1023 px mide ~500 px: no cabe una tabla de cinco columnas.
 */
export const NARROW_QUERY = '(max-width: 1023px)';

/** Si la media query se cumple ahora; se actualiza cuando cambia (al girar o redimensionar). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
