import type { FilterSection } from '../../components/shared/filters/Filters';
import type {
  HarmonizerDatasetSummary,
  HarmonizerSurveyOrganizationOption,
} from '../models/harmonizer.model';

/** Valores que entiende `GET /harmonizer/surveys` (README del servidor, «Listing surveys»). */
export type SurveySort = 'name-asc' | 'name-desc' | 'recent' | 'editions-desc';
export type SurveyStatus = 'unmapped' | 'partial' | 'complete' | 'empty';

/** `org=none`: las encuestas creadas antes de que tuvieran organización. */
export const NO_ORGANIZATION = 'none';

/** Mismo estilo de etiquetas que «Ordenar por» en Organizaciones y Conjuntos de datos. */
export const SURVEY_SORT_OPTIONS: { value: SurveySort; label: string }[] = [
  { value: 'name-asc', label: 'Nombre (A–Z)' },
  { value: 'name-desc', label: 'Nombre (Z–A)' },
  { value: 'recent', label: 'Más recientes' },
  { value: 'editions-desc', label: 'Más ediciones' },
];

export const SURVEY_STATUS_LABEL: Record<SurveyStatus, string> = {
  unmapped: 'Con ediciones sin mapeo',
  partial: 'Con mapeo parcial',
  complete: 'Todo mapeado',
  empty: 'Sin ediciones',
};

export interface SurveyListFilters {
  q: string;
  /** Ids de organización; `none` = sin organización. Vacío = todas. */
  org: string[];
  /** Vacío = todos los estados. */
  status: SurveyStatus[];
  sort: SurveySort;
  page: number;
}

const isSort = (value: string): value is SurveySort =>
  SURVEY_SORT_OPTIONS.some((option) => option.value === value);
const isStatus = (value: string): value is SurveyStatus => value in SURVEY_STATUS_LABEL;

/** Valores de un parámetro separado por comas, sin vacíos ni repetidos. */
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

/** Lee los filtros de la URL; lo que no se entiende vale lo de por defecto. */
export function filtersFromParams(params: URLSearchParams): SurveyListFilters {
  const sort = params.get('sort') ?? '';
  const page = Number(params.get('page'));
  return {
    q: params.get('q') ?? '',
    org: listParam(params.get('org')),
    status: listParam(params.get('status')).filter(isStatus),
    sort: isSort(sort) ? sort : 'name-asc',
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** La URL de unos filtros: solo lo que no es por defecto, para que `/harmonizer` quede limpia. */
export function paramsFromFilters(filters: SurveyListFilters): URLSearchParams {
  const params = new URLSearchParams();
  const q = filters.q.trim();
  if (q) params.set('q', q);
  if (filters.org.length > 0) params.set('org', filters.org.join(','));
  if (filters.status.length > 0) params.set('status', filters.status.join(','));
  if (filters.sort !== 'name-asc') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

/** Si algo distinto del orden y la página reduce la lista. */
export function isFiltering(filters: SurveyListFilters): boolean {
  return filters.q.trim() !== '' || filters.org.length > 0 || filters.status.length > 0;
}

// Ids de las casillas del panel de filtros: el prefijo dice a qué filtro va cada una.
const ORG_PREFIX = 'org:';
const STATUS_PREFIX = 'status:';

/**
 * Secciones del panel `Filters`: las organizaciones con encuestas legibles (si hay más de una)
 * y el estado del mapeo.
 */
export function surveyFilterSections(
  organizations: HarmonizerSurveyOrganizationOption[],
): FilterSection[] {
  const sections: FilterSection[] = [];
  if (organizations.length > 1) {
    sections.push({
      id: 'organization',
      label: 'Organización',
      subsections: [
        {
          id: 'owner',
          label: 'Dueña de la encuesta',
          options: organizations.map((o) => ({
            id: `${ORG_PREFIX}${o.id ?? NO_ORGANIZATION}`,
            label: o.name ?? 'Sin organización',
            count: o.surveys,
          })),
        },
      ],
    });
  }
  sections.push({
    id: 'mapping',
    label: 'Mapeo',
    subsections: [
      {
        id: 'status',
        label: 'Estado de las ediciones',
        options: (Object.keys(SURVEY_STATUS_LABEL) as SurveyStatus[]).map((status) => ({
          id: `${STATUS_PREFIX}${status}`,
          label: SURVEY_STATUS_LABEL[status],
        })),
      },
    ],
  });
  return sections;
}

/** Las casillas marcadas que corresponden a unos filtros. */
export function filterIdsFrom(filters: Pick<SurveyListFilters, 'org' | 'status'>): string[] {
  return [
    ...filters.org.map((id) => `${ORG_PREFIX}${id}`),
    ...filters.status.map((status) => `${STATUS_PREFIX}${status}`),
  ];
}

/** Los filtros que dicen unas casillas marcadas. */
export function filtersFromIds(ids: string[]): Pick<SurveyListFilters, 'org' | 'status'> {
  return {
    org: ids.filter((id) => id.startsWith(ORG_PREFIX)).map((id) => id.slice(ORG_PREFIX.length)),
    status: ids
      .filter((id) => id.startsWith(STATUS_PREFIX))
      .map((id) => id.slice(STATUS_PREFIX.length))
      .filter(isStatus),
  };
}

/**
 * Si una edición es la que encontró la búsqueda: su nombre contiene el texto (sin distinguir
 * mayúsculas) o, con cuatro cifras, es de ese año. La misma regla que usa el servidor.
 */
export function editionMatches(edition: HarmonizerDatasetSummary, q: string): boolean {
  const term = q.trim().toLocaleLowerCase('es');
  if (!term) return false;
  if (/^\d{4}$/.test(term) && edition.year === Number(term)) return true;
  return edition.name.toLocaleLowerCase('es').includes(term);
}
