import type { HarmonizerDatasetSummary } from '../models/harmonizer.model';

/** Ediciones que se ven al desplegar una encuesta larga, antes de «Ver todas». */
export const EDITIONS_PREVIEW = 5;
/** Si al recortar quedarían ocultas esta cantidad o menos, se muestran todas: no vale un clic. */
const MIN_HIDDEN = 3;

export type EditionMappingStatus = 'unmapped' | 'partial' | 'complete';

/** Mismo criterio que `MappingStatusBadge`: «sin mapeo», parcial o todas las columnas. */
export function editionMappingStatus(
  edition: Pick<HarmonizerDatasetSummary, 'mappedColumns' | 'totalColumns'>,
): EditionMappingStatus {
  if (edition.mappedColumns === 0) return 'unmapped';
  return edition.totalColumns > 0 && edition.mappedColumns >= edition.totalColumns
    ? 'complete'
    : 'partial';
}

/** Parte de las columnas que ya están mapeadas, de 0 a 1 (0 si la edición no tiene columnas). */
export function mappedFraction(edition: Pick<HarmonizerDatasetSummary, 'mappedColumns' | 'totalColumns'>): number {
  if (edition.totalColumns <= 0) return 0;
  return Math.min(1, Math.max(0, edition.mappedColumns / edition.totalColumns));
}

export interface SurveyEditionsSummary {
  count: number;
  firstYear: number | null;
  lastYear: number | null;
  unmapped: number;
  partial: number;
}

export function summarizeEditions(editions: HarmonizerDatasetSummary[]): SurveyEditionsSummary {
  const years = editions.map((e) => e.year);
  return {
    count: editions.length,
    firstYear: years.length > 0 ? Math.min(...years) : null,
    lastYear: years.length > 0 ? Math.max(...years) : null,
    unmapped: editions.filter((e) => editionMappingStatus(e) === 'unmapped').length,
    partial: editions.filter((e) => editionMappingStatus(e) === 'partial').length,
  };
}

/** «1990–2020», o un solo año si todas las ediciones son del mismo; `null` sin ediciones. */
export function yearRangeLabel(summary: SurveyEditionsSummary): string | null {
  if (summary.firstYear === null || summary.lastYear === null) return null;
  return summary.firstYear === summary.lastYear
    ? String(summary.firstYear)
    : `${summary.firstYear}–${summary.lastYear}`;
}

export interface SurveyMappingHeadline {
  status: EditionMappingStatus;
  label: string;
}

/**
 * El estado de mapeo que más importa de una encuesta, para verlo sin desplegarla: primero las
 * ediciones sin mapeo (son las que hay que trabajar), luego las parciales y, si no queda
 * ninguna, «Completo». `null` sin ediciones.
 */
export function surveyMappingHeadline(summary: SurveyEditionsSummary): SurveyMappingHeadline | null {
  if (summary.count === 0) return null;
  if (summary.unmapped > 0) return { status: 'unmapped', label: `${summary.unmapped} sin mapeo` };
  if (summary.partial > 0) {
    return {
      status: 'partial',
      label: `${summary.partial} ${summary.partial === 1 ? 'parcial' : 'parciales'}`,
    };
  }
  return { status: 'complete', label: 'Completo' };
}

/**
 * La más reciente primero: por año y, en el mismo año, la que se subió después. La API las manda
 * por año y orden de subida ascendentes, así que el índice desempata.
 */
export function newestFirst(editions: HarmonizerDatasetSummary[]): HarmonizerDatasetSummary[] {
  return editions
    .map((edition, index) => ({ edition, index }))
    .sort((a, b) => b.edition.year - a.edition.year || b.index - a.index)
    .map(({ edition }) => edition);
}

export interface EditionsPreview {
  shown: HarmonizerDatasetSummary[];
  hidden: number;
}

/**
 * Ediciones a la vista de una encuesta desplegada, de la más reciente a la más antigua. Con
 * `showAll` o pocas ediciones, todas. Si no, las que no tienen mapeo (son las que hay que
 * trabajar) y las de `pinned` (las que encontró la búsqueda), más las más recientes hasta
 * llegar a `limit`.
 */
export function previewEditions(
  editions: HarmonizerDatasetSummary[],
  showAll: boolean,
  pinned: ReadonlySet<string> = new Set(),
  limit = EDITIONS_PREVIEW,
): EditionsPreview {
  const ordered = newestFirst(editions);
  if (showAll || ordered.length - limit < MIN_HIDDEN) return { shown: ordered, hidden: 0 };

  const keep = new Set(
    ordered.filter((e) => editionMappingStatus(e) === 'unmapped' || pinned.has(e.id)).map((e) => e.id),
  );
  for (const edition of ordered) {
    if (keep.size >= limit) break;
    keep.add(edition.id);
  }
  const shown = ordered.filter((e) => keep.has(e.id));
  return { shown, hidden: ordered.length - shown.length };
}
