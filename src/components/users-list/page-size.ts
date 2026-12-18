/** Cuántas cards por página: múltiplos de 3, para que la cuadrícula llene sus filas. */
export const PAGE_SIZES = [18, 36, 72] as const;
export type PageSize = (typeof PAGE_SIZES)[number];
export const DEFAULT_PAGE_SIZE: PageSize = 18;

/** El tamaño que trae la URL (`?limit=`), o el de siempre si falta o no es uno de los ofrecidos. */
export function pageSizeFrom(value: string | null): PageSize {
  const size = Number(value);
  return PAGE_SIZES.find((option) => option === size) ?? DEFAULT_PAGE_SIZE;
}
