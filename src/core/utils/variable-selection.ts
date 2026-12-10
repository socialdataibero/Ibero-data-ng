/**
 * Qué variables muestra la vista armonizada por encuesta. El estado es la lista de variables
 * ocultas (todo lo demás se ve) más el filtro «solo con diferencias». En la URL de la página y
 * en la API viaja la lista más corta: las que se ven (`vars` / `variables`) o las ocultas
 * (`hidden`). Con 570 variables, ocultar una es un parámetro y no 569.
 *
 * Los nombres van repetidos (`hidden=a&hidden=b`), nunca separados por comas: un nombre
 * canónico puede tener comas (H-13).
 */

/** La selección como se manda: las que entran o las que se quitan. `null` = todas. */
export type ViewSelection = { variables: string[] } | { hidden: string[] } | null;

/** Parámetros de la URL de la página (`variables` es el de los enlaces de antes). */
const PAGE_VARS = 'vars';
const PAGE_LEGACY_VARS = 'variables';
const PAGE_HIDDEN = 'hidden';
const PAGE_DIFF = 'diff';

/** La selección que trae la URL de la página, antes de conocer las variables de la encuesta. */
export function readPageSelection(params: URLSearchParams): ViewSelection {
  const hidden = params.getAll(PAGE_HIDDEN).filter(Boolean);
  if (hidden.length > 0) return { hidden };
  const variables = [...params.getAll(PAGE_VARS), ...params.getAll(PAGE_LEGACY_VARS)].filter(
    Boolean,
  );
  return variables.length > 0 ? { variables } : null;
}

export function readPageDiffOnly(params: URLSearchParams): boolean {
  return params.get(PAGE_DIFF) === '1';
}

/** Escribe la selección y el filtro de diferencias en la URL de la página. */
export function writePageSelection(
  params: URLSearchParams,
  selection: ViewSelection,
  diffOnly: boolean,
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of [PAGE_VARS, PAGE_LEGACY_VARS, PAGE_HIDDEN, PAGE_DIFF]) next.delete(key);
  if (selection && 'variables' in selection) {
    for (const v of selection.variables) next.append(PAGE_VARS, v);
  } else if (selection) {
    for (const v of selection.hidden) next.append(PAGE_HIDDEN, v);
  }
  if (diffOnly) next.set(PAGE_DIFF, '1');
  return next;
}

/** Agrega la selección a los parámetros de una petición a la API. */
export function appendApiSelection(params: URLSearchParams, selection: ViewSelection): void {
  if (selection && 'variables' in selection) {
    for (const v of selection.variables) params.append('variables', v);
  } else if (selection) {
    for (const v of selection.hidden) params.append('hidden', v);
  }
}

/**
 * Las ocultas según lo que traía la URL, en el orden de `available`. Si la URL deja todo oculto
 * (o nombra variables que ya no existen), se muestran todas: nunca una vista sin columnas.
 */
export function hiddenFromSelection(selection: ViewSelection, available: string[]): string[] {
  if (!selection) return [];
  if ('hidden' in selection) {
    const hide = new Set(selection.hidden);
    const hidden = available.filter((v) => hide.has(v));
    return hidden.length === available.length ? [] : hidden;
  }
  const show = new Set(selection.variables);
  const hidden = available.filter((v) => !show.has(v));
  return hidden.length === available.length ? [] : hidden;
}

/**
 * Las columnas de la tabla. Con `diffNames` (filtro «solo con diferencias»), solo las que
 * tienen diferencias. Nunca vacía: si el filtro deja nada, se ven las que filtra.
 */
export function visibleVariables(
  available: string[],
  hidden: string[],
  diffNames: Set<string> | null,
): string[] {
  const hide = new Set(hidden);
  const visible = available.filter((v) => !hide.has(v) && (!diffNames || diffNames.has(v)));
  if (visible.length > 0) return visible;
  return diffNames ? available.filter((v) => diffNames.has(v)) : available;
}

function encodedLength(names: string[]): number {
  return names.reduce((n, v) => n + encodeURIComponent(v).length + 1, 0);
}

/** La selección más corta que deja ver `visible`: las que entran o las ocultas. */
export function shortestSelection(available: string[], visible: string[]): ViewSelection {
  const show = new Set(visible);
  const hidden = available.filter((v) => !show.has(v));
  if (hidden.length === 0) return null;
  return encodedLength(visible) < encodedLength(hidden) ? { variables: visible } : { hidden };
}

/**
 * Marca o desmarca una variable. No oculta la última columna visible (`visible`, con el filtro
 * de diferencias ya aplicado): devuelve `hidden` sin cambios.
 */
export function toggleHidden(
  available: string[],
  hidden: string[],
  visible: string[],
  name: string,
): string[] {
  if (hidden.includes(name)) return hidden.filter((v) => v !== name);
  if (visible.length <= 1 && visible.includes(name)) return hidden;
  const hide = new Set([...hidden, name]);
  return available.filter((v) => hide.has(v));
}

/** Si ocultar `name` dejaría la tabla sin columnas. */
export function isLastVisible(visible: string[], name: string): boolean {
  return visible.length <= 1 && visible.includes(name);
}

/** «Ocultar todas»: deja visible solo la primera de las que se ven ahora. */
export function hideAllButFirst(available: string[], visible: string[]): string[] {
  const keep = visible[0];
  return available.filter((v) => v !== keep);
}

/** «Ver solo esas»: las variables con diferencias vuelven a verse todas. */
export function unhide(hidden: string[], names: Set<string>): string[] {
  return hidden.filter((v) => !names.has(v));
}

export type PickerTab = 'all' | 'diff' | 'hidden';

/** La lista del selector: la pestaña y la búsqueda (sin distinguir mayúsculas ni acentos). */
export function pickerItems(
  available: string[],
  tab: PickerTab,
  query: string,
  hidden: Set<string>,
  diffNames: Set<string>,
): string[] {
  const q = fold(query.trim());
  return available.filter(
    (v) =>
      (tab === 'all' || (tab === 'diff' ? diffNames.has(v) : hidden.has(v))) &&
      (q === '' || fold(v).includes(q)),
  );
}

function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}
