import { nice } from 'd3';
import type { Base, TemplateResult } from '../models/analysis-template.model';
import { ENTIDADES, normalizarClave } from '../../graficas/geografia.js';
import { chartPanels, markNotes, named, pointMarks, type Mark } from './template-charts';
import { isDerived, type SingleBase } from './template-result';

/**
 * The map by state: which figure goes in each one and with which scale. A state without a figure
 * is gray and never 0.
 */

export interface StateMark extends Mark {
  /** The two digits that identify the state in its borders. */
  code: string;
  /** Only in a gap: the difference is within the margin of error. */
  within: boolean;
}

export interface StateMap {
  title: string | null;
  marks: StateMark[];
  /** The rows that are not a state, as «No especificado», with their figure. */
  apart: string[];
}

const STATES = new Map<string, string>(
  ENTIDADES.map((e: { cve: string; nombre: string }) => [e.cve, e.nombre]),
);

/** «Cumple todas»: what a map of combinations starts with, as the contract says. */
const ALL_CONDITIONS = 'todas';

/** The combinations a map can show, one at a time; none in the other templates. */
export function mapCombinations({
  dimensions,
  rows,
}: TemplateResult): { code: string; label: string }[] {
  if (!dimensions.series?.conditions) return [];
  const labels = new Map(rows.map((r) => [r.corte_codigo ?? '', r.corte ?? '']));
  return [...labels].map(([code, label]) => ({ code, label }));
}

/** `wanted` while the result has it. */
export const mapCombination = (result: TemplateResult, wanted: string) =>
  mapCombinations(result).some((c) => c.code === wanted) ? wanted : ALL_CONDITIONS;

/** A map per condition of a proportion; in the others, only one. */
export function stateMaps(
  result: TemplateResult,
  base: SingleBase,
  combination = ALL_CONDITIONS,
): StateMap[] {
  const { group, series } = result.dimensions;
  // In a distribution the states are the categories, not the group.
  const categories = !group && series?.column === 'corte';
  const rows = series?.conditions
    ? result.rows.filter((r) => r.corte_codigo === combination)
    : result.rows;
  const panels = categories
    ? [{ title: null, rows: rows.filter((r) => !isDerived(r)) }]
    : chartPanels({ ...result, rows });
  return panels.map(({ title, rows: own }) => {
    const marks = pointMarks(own, result, base).map((mark, i) => {
      const row = own[i];
      const name = categories ? (row.corte ?? '') : mark.name;
      return {
        ...mark,
        name,
        label: name,
        code: normalizarClave((categories ? row.corte_codigo : row.cve) ?? ''),
        within: row.brecha?.cabe_en_margen === true,
      };
    });
    const isState = (m: StateMark) => STATES.has(m.code);
    return {
      title,
      marks: marks.filter(isState),
      apart: marks.filter((m) => !isState(m)).map((m) => `${m.name} (${m.text.toLowerCase()})`),
    };
  });
}

/** One scale for every map of a result: from 0 in a percentage, and the same to both sides in a gap. */
export function mapDomain(
  result: TemplateResult,
  base: SingleBase,
  combination?: string,
): [number, number] {
  const values = stateMaps(result, base, combination).flatMap(({ marks }) =>
    marks.flatMap((m) => (m.value === null ? [] : [m.value])),
  );
  if (result.value.kind === 'gap') {
    const [, limit] = nice(0, Math.max(0, ...values.map(Math.abs)) || 1, 3);
    return [-limit, limit];
  }
  const max = Math.max(0, ...values);
  const min = result.value.kind === 'proportion' ? 0 : Math.min(max, ...values);
  return nice(min === max ? 0 : min, max || 1, 5);
}

/** What is missing in a map, and which of its figures are of low precision. */
export function mapNotes({ marks, apart }: StateMap): string[] {
  const shown = new Set(marks.map((m) => m.code));
  const missing = [
    ...marks
      .filter((m) => m.value === null)
      .map((m) => (m.empty === 'Sin dato' ? m.name : `${m.name} (${m.empty.toLowerCase()})`)),
    ...[...STATES]
      .filter(([code]) => !shown.has(code))
      .map(([, name]) => `${name} (sin registros)`),
  ];
  return [
    ...(missing.length ? [`Sin dato: ${named(missing)}.`] : []),
    ...(apart.length ? [`Fuera del mapa: ${named(apart)}.`] : []),
    ...markNotes(
      marks.filter((m) => m.value !== null),
      false,
    ),
  ];
}

/** A state that has no row, for its tooltip. */
export const withoutRow = (code: string): Mark => ({
  label: STATES.get(code) ?? code,
  order: 0,
  value: null,
  lo: null,
  hi: null,
  low: false,
  empty: 'Sin dato',
  name: STATES.get(code) ?? code,
  text: 'Sin dato',
  lines: ['Sin registros en el archivo'],
});

/** The bases a map can show: it has one color per state. */
export const mapBase = (base: Base): SingleBase => (base === 'both' ? 'own' : base);
