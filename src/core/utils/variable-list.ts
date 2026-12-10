import type { FilterSection } from '../../components/shared/filters/Filters';
import {
  VALUE_TYPE_LABEL,
  type ComparisonStatus,
  type SurveyCanonicalVariable,
  type ValueType,
} from '../models/harmonizer.model';

/**
 * Búsqueda, filtros, orden y página de la lista de variables canónicas de una encuesta. El
 * servidor manda todas las variables de una vez, así que todo se resuelve aquí. Se guarda en la
 * URL, como la lista de encuestas (`survey-list.ts`): `q`, `codes`, `use`, `type`, `ed`,
 * `recoded`, `sort` y `page`.
 */

export type CodesFilter = ComparisonStatus;
export type UseFilter = 'undescribed' | 'described';
/** `none` = tipo sin confirmar. */
export type TypeFilter = 'none' | ValueType;
export type VariableSort = 'review' | 'name' | 'editions';

export interface VariableListFilters {
  q: string;
  codes: CodesFilter[];
  use: UseFilter[];
  type: TypeFilter[];
  /** Ids de edición: la variable aparece en alguna de ellas. */
  ed: string[];
  recoded: boolean;
  sort: VariableSort;
  page: number;
}

export const VARIABLE_SORT_OPTIONS: { value: VariableSort; label: string }[] = [
  { value: 'review', label: 'Por revisar primero' },
  { value: 'name', label: 'Nombre (A–Z)' },
  { value: 'editions', label: 'Más ediciones' },
];

export const CODES_FILTER_LABEL: Record<CodesFilter, string> = {
  warning: 'Con diferencias sin revisar',
  reviewed: 'Revisadas',
  ok: 'Coinciden',
  single: 'Una sola edición',
};

const USE_FILTER_LABEL: Record<UseFilter, string> = {
  undescribed: 'Sin describir',
  described: 'Descritas',
};

const TYPE_ORDER: TypeFilter[] = ['none', 'text', 'integer', 'decimal'];

export const EMPTY_VARIABLE_FILTERS: Omit<VariableListFilters, 'q' | 'sort' | 'page'> = {
  codes: [],
  use: [],
  type: [],
  ed: [],
  recoded: false,
};

const isCodes = (v: string): v is CodesFilter => v in CODES_FILTER_LABEL;
const isUse = (v: string): v is UseFilter => v in USE_FILTER_LABEL;
const isType = (v: string): v is TypeFilter => (TYPE_ORDER as string[]).includes(v);
const isSort = (v: string): v is VariableSort => VARIABLE_SORT_OPTIONS.some((o) => o.value === v);

function listParam(value: string | null): string[] {
  return [
    ...new Set(
      (value ?? '')
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
}

export function variableFiltersFromParams(params: URLSearchParams): VariableListFilters {
  const sort = params.get('sort') ?? '';
  const page = Number(params.get('page'));
  return {
    q: params.get('q') ?? '',
    codes: listParam(params.get('codes')).filter(isCodes),
    use: listParam(params.get('use')).filter(isUse),
    type: listParam(params.get('type')).filter(isType),
    ed: listParam(params.get('ed')),
    recoded: params.get('recoded') === '1',
    sort: isSort(sort) ? sort : 'review',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

export function paramsFromVariableFilters(filters: VariableListFilters): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.q.trim();
  if (q) params.set('q', q);
  if (filters.codes.length > 0) params.set('codes', filters.codes.join(','));
  if (filters.use.length > 0) params.set('use', filters.use.join(','));
  if (filters.type.length > 0) params.set('type', filters.type.join(','));
  if (filters.ed.length > 0) params.set('ed', filters.ed.join(','));
  if (filters.recoded) params.set('recoded', '1');
  if (filters.sort !== 'review') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

/** Cuántos filtros del panel hay aplicados (sin contar la búsqueda). */
export function activeVariableFilterCount(filters: VariableListFilters): number {
  return filterIdsFromVariableFilters(filters).length;
}

export function isFilteringVariables(filters: VariableListFilters): boolean {
  return filters.q.trim() !== '' || activeVariableFilterCount(filters) > 0;
}

/* Ids de las casillas del panel: `grupo:valor`. */
const CODES = 'codes:';
const USE = 'use:';
const TYPE = 'type:';
const ED = 'ed:';
const RECODED_ID = 'recoded:yes';

export function filterIdsFromVariableFilters(
  filters: Pick<VariableListFilters, 'codes' | 'use' | 'type' | 'ed' | 'recoded'>,
): string[] {
  return [
    ...filters.codes.map((v) => CODES + v),
    ...filters.use.map((v) => USE + v),
    ...filters.type.map((v) => TYPE + v),
    ...filters.ed.map((v) => ED + v),
    ...(filters.recoded ? [RECODED_ID] : []),
  ];
}

export function variableFiltersFromIds(
  ids: string[],
): Pick<VariableListFilters, 'codes' | 'use' | 'type' | 'ed' | 'recoded'> {
  const values = (prefix: string) =>
    ids.filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length));
  return {
    codes: values(CODES).filter(isCodes),
    use: values(USE).filter(isUse),
    type: values(TYPE).filter(isType),
    ed: values(ED),
    recoded: ids.includes(RECODED_ID),
  };
}

/** Si tiene «Uso en análisis»: un rol propio o el rol muestral que le da el mapeo. */
export function isDescribed(v: SurveyCanonicalVariable): boolean {
  return v.analysis.role !== null || v.sampleRole !== null;
}

export function isRecoded(v: SurveyCanonicalVariable): boolean {
  return v.categories.length > 0;
}

function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Busca en el nombre de la variable y en el de las ediciones (archivos) que la mapean. */
export function matchesVariableSearch(v: SurveyCanonicalVariable, q: string): boolean {
  const term = fold(q.trim());
  if (!term) return true;
  return fold(v.name).includes(term) || v.usages.some((u) => fold(u.datasetName).includes(term));
}

type Group = 'codes' | 'use' | 'type' | 'ed' | 'recoded';
type GroupFilters = Pick<VariableListFilters, Group>;

/** Dentro de un grupo basta una opción (O); entre grupos, todas (Y). `skip` ignora un grupo. */
function matchesGroups(v: SurveyCanonicalVariable, f: GroupFilters, skip?: Group): boolean {
  if (skip !== 'codes' && f.codes.length > 0 && !f.codes.includes(v.comparison.status)) {
    return false;
  }
  if (
    skip !== 'use' &&
    f.use.length > 0 &&
    !f.use.includes(isDescribed(v) ? 'described' : 'undescribed')
  ) {
    return false;
  }
  if (skip !== 'type' && f.type.length > 0 && !f.type.includes(v.dataType ?? 'none')) return false;
  if (skip !== 'ed' && f.ed.length > 0 && !v.usages.some((u) => f.ed.includes(u.datasetId))) {
    return false;
  }
  if (skip !== 'recoded' && f.recoded && !isRecoded(v)) return false;
  return true;
}

export function filterVariables(
  items: SurveyCanonicalVariable[],
  filters: Pick<VariableListFilters, 'q' | Group>,
): SurveyCanonicalVariable[] {
  return items.filter((v) => matchesVariableSearch(v, filters.q) && matchesGroups(v, filters));
}

const byName = (a: SurveyCanonicalVariable, b: SurveyCanonicalVariable) =>
  a.name.localeCompare(b.name, 'es', { sensitivity: 'base' });

/**
 * «Por revisar primero»: las de diferencias sin revisar, de más a menos diferencias, y luego el
 * resto por nombre. «Más ediciones»: de más a menos ediciones, y por nombre.
 */
export function sortVariables(
  items: SurveyCanonicalVariable[],
  sort: VariableSort,
): SurveyCanonicalVariable[] {
  const sorted = [...items];
  if (sort === 'name') return sorted.sort(byName);
  if (sort === 'editions') {
    return sorted.sort((a, b) => b.usages.length - a.usages.length || byName(a, b));
  }
  const pending = (v: SurveyCanonicalVariable) =>
    v.comparison.status === 'warning' ? v.comparison.issueCount : -1;
  return sorted.sort((a, b) => pending(b) - pending(a) || byName(a, b));
}

/** Las ediciones donde aparece alguna variable, por año y nombre. */
export function editionsOf(
  items: SurveyCanonicalVariable[],
): { id: string; name: string; year: number }[] {
  const byId = new Map<string, { id: string; name: string; year: number }>();
  for (const v of items) {
    for (const u of v.usages) {
      if (!byId.has(u.datasetId))
        byId.set(u.datasetId, { id: u.datasetId, name: u.datasetName, year: u.year });
    }
  }
  return [...byId.values()].sort(
    (a, b) => a.year - b.year || a.name.localeCompare(b.name, 'es', { sensitivity: 'base' }),
  );
}

/**
 * Secciones del panel de filtros. El conteo de cada opción son las variables que quedarían al
 * aplicarla junto con la búsqueda y lo marcado en los otros grupos (`selectedIds`), así coincide
 * con el resultado al aplicar.
 */
export function variableFilterSections(
  items: SurveyCanonicalVariable[],
  q: string,
  selectedIds: string[],
): FilterSection[] {
  const selected = { ...variableFiltersFromIds(selectedIds), q };
  const searched = items.filter((v) => matchesVariableSearch(v, q));
  const count = (group: Group, test: (v: SurveyCanonicalVariable) => boolean) =>
    searched.filter((v) => matchesGroups(v, selected, group) && test(v)).length;

  const types = TYPE_ORDER.filter((t) => t === 'none' || items.some((v) => v.dataType === t));
  const sections: FilterSection[] = [
    {
      id: 'codes',
      label: 'Códigos entre ediciones',
      subsections: [
        {
          id: 'codes-status',
          label: 'Comparación de valores',
          options: (Object.keys(CODES_FILTER_LABEL) as CodesFilter[]).map((status) => ({
            id: CODES + status,
            label: CODES_FILTER_LABEL[status],
            count: count('codes', (v) => v.comparison.status === status),
          })),
        },
      ],
    },
    {
      id: 'use',
      label: 'Uso en análisis',
      subsections: [
        {
          id: 'use-described',
          label: 'Descripción de la variable',
          options: (Object.keys(USE_FILTER_LABEL) as UseFilter[]).map((use) => ({
            id: USE + use,
            label: USE_FILTER_LABEL[use],
            count: count('use', (v) => isDescribed(v) === (use === 'described')),
          })),
        },
      ],
    },
    {
      id: 'type',
      label: 'Tipo',
      subsections: [
        {
          id: 'type-value',
          label: 'Tipo de variable',
          options: types.map((type) => ({
            id: TYPE + type,
            label: type === 'none' ? 'Sin confirmar' : VALUE_TYPE_LABEL[type],
            count: count('type', (v) => (v.dataType ?? 'none') === type),
          })),
        },
      ],
    },
  ];
  const editions = editionsOf(items);
  if (editions.length > 0) {
    sections.push({
      id: 'ed',
      label: 'Edición',
      subsections: [
        {
          id: 'ed-usage',
          label: 'Dónde aparece la variable',
          options: editions.map((e) => ({
            id: ED + e.id,
            label: e.name,
            count: count('ed', (v) => v.usages.some((u) => u.datasetId === e.id)),
          })),
        },
      ],
    });
  }
  if (items.some(isRecoded)) {
    sections.push({
      id: 'recoded',
      label: 'Recodificación',
      subsections: [
        {
          id: 'recoded-catalog',
          label: 'Con catálogo de categorías',
          options: [{ id: RECODED_ID, label: 'Recodificadas', count: count('recoded', isRecoded) }],
        },
      ],
    });
  }
  return sections;
}
