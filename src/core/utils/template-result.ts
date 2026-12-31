import type { Base, Precision, ResultRow, TemplateResult } from '../models/analysis-template.model';
import { csvText } from './csv';
import { breakdownCode, breakdownLabel } from './template-breakdowns';

/**
 * Reading a template result in the browser. The server sends each figure with its interval and
 * precision for both bases of a proportion (`final-step.ts`), so switching the base needs no new
 * request and nothing is computed again here.
 */

export type SingleBase = 'own' | 'total';

/** A figure as it is shown. `value`: a share from 0 to 1, a mean, a ratio or a count; `null`: `precision` says why. */
export interface Figure {
  value: number | null;
  lo: number | null;
  hi: number | null;
  /** Coefficient of variation, a fraction. */
  cv: number | null;
  precision: Precision | null;
  motivo: string | null;
}

export function rowFigure(row: ResultRow, base: SingleBase): Figure {
  return base === 'total'
    ? { value: row.proporcion_total, lo: row.li_total, hi: row.ls_total, cv: row.cv_total, precision: row.precision_total, motivo: row.motivo_total }
    : { value: row.razon ?? row.promedio ?? row.proporcion, lo: row.li, hi: row.ls, cv: row.cv, precision: row.precision, motivo: row.motivo };
}

/** The count `num` of a row, with its own interval and precision. */
export function countFigure(row: ResultRow): Figure {
  return { value: row.num, lo: row.li_num, hi: row.ls_num, cv: row.cv_num,
    // A mean has no precision of its sum: an empty one is empty for the reason of the mean.
    precision: row.precision_num ?? (row.num === null ? row.precision : null), motivo: row.motivo_num };
}

export function rowValue(row: ResultRow, base: SingleBase): number | null {
  return rowFigure(row, base).value;
}

/** «precisión alta», but «sin error de muestreo»: the states are not a precision. */
export function precisionText(precision: Precision): string {
  return ['alta', 'moderada', 'baja', 'no definida'].includes(precision) ? `precisión ${precision}` : precision;
}

/** What to write where there is no figure: never 0. */
export function emptyText(figure: Figure): string {
  if (figure.precision === 'baja') return 'Omitida';
  return figure.precision === 'sin información' ? 'Sin información' : 'Sin dato';
}

export type PrecisionSymbol = 'full' | 'half' | 'hollow' | 'dash';

/** One symbol per level; the dash is for figures without a level (a census, a share of 0%…). */
export function precisionSymbol(precision: Precision): PrecisionSymbol {
  return precision === 'alta' ? 'full' : precision === 'moderada' ? 'half' : precision === 'baja' ? 'hollow' : 'dash';
}

/** What is said about the precision of a figure on demand: level, coefficient, records and reason. */
export function precisionDetail(figure: Figure, cases: number | null): string[] {
  if (!figure.precision) return [];
  const text = precisionText(figure.precision);
  return [
    text.charAt(0).toUpperCase() + text.slice(1),
    ...(figure.cv === null
      ? []
      : [`Coeficiente de variación: ${(figure.cv * 100).toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`]),
    ...(cases === null ? [] : [`Registros: ${formatCount(cases)}`]),
    ...(figure.motivo ? [`Motivo: ${figure.motivo}`] : []),
  ];
}

/**
 * «2 de 4 cifras con precisión baja», plus the counts when some are low; `null` when none is. When
 * the user chose to omit them, how many were.
 */
export function lowPrecisionSummary(rows: ResultRow[], base: Base): string | null {
  const bases: SingleBase[] = base === 'both' ? ['own', 'total'] : [base];
  const tally = (figures: Figure[]) => {
    const shown = figures.filter((f) => f.precision !== null && (f.value !== null || f.precision === 'baja'));
    return { low: shown.filter((f) => f.precision === 'baja').length, all: shown.length };
  };
  const main = tally(rows.flatMap((row) => bases.map((b) => rowFigure(row, b))));
  const counts = tally(rows.filter((row) => row.precision_num !== null).map(countFigure));
  if (main.low === 0 && counts.low === 0) return null;
  const n = (t: { low: number; all: number }) => `${formatCount(t.low)} de ${formatCount(t.all)}`;
  const omitted = rows.some((row) =>
    [countFigure(row), ...bases.map((b) => rowFigure(row, b))].some((f) => f.precision === 'baja' && f.value === null),
  );
  if (omitted) {
    const parts = [main.low > 0 ? `${n(main)} cifras` : '', counts.low > 0 ? `${n(counts)} conteos` : ''];
    return `Se omitieron por su precisión baja ${parts.filter(Boolean).join(' y ')}; la tabla indica cuáles y por qué.`;
  }
  return `${n(main)} cifras con precisión baja${counts.low > 0 ? `, y ${n(counts)} conteos` : ''}`;
}

/** The records of the source behind the denominator of a row. */
export function rowCases(row: ResultRow, base: SingleBase): number {
  return base === 'total' ? (row.casos_total ?? row.casos) : row.casos;
}

const countFormat = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });

export function formatCount(n: number | null): string {
  return n === null ? '—' : countFormat.format(n);
}

/** Percentages use one decimal, two when every figure of the view is under 1% (section 6.7). */
export function percentDigits(values: (number | null)[]): number {
  const present = values.filter((v): v is number => v !== null);
  return present.length > 0 && present.every((v) => v < 0.01) ? 2 : 1;
}

export function formatValue(
  value: number | null,
  result: Pick<TemplateResult, 'value'>,
  digits = 1,
): string {
  if (value === null) return 'Sin dato';
  if (result.value.kind === 'proportion') {
    return `${(value * 100).toLocaleString('es-MX', { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
  }
  const mean = value.toLocaleString('es-MX', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return result.value.unit ? `${mean} ${result.value.unit}` : mean;
}

/** What a figure rests on: the people counted in it. */
export function basisText(row: ResultRow, result: TemplateResult, base: SingleBase): string {
  const den = formatCount(base === 'total' ? row.den_total : row.den);
  const people = result.source.unitPlural;
  if (result.value.kind === 'mean') return `${den} ${people} con dato`;
  return `${formatCount(row.num)} ${result.value.kind === 'ratio' ? 'entre' : 'de'} ${den} ${people}`;
}

/** The 90% interval as text («4.1% a 6.3%»), or `null` when there is none to show. */
export function intervalText(figure: Figure, format: (value: number) => string): string | null {
  return figure.lo === null || figure.hi === null || figure.lo === figure.hi
    ? null
    : `${format(figure.lo)} a ${format(figure.hi)}`;
}

/** Shared value scale for chart panels and breakdown small multiples. */
export function valueDomain(
  result: TemplateResult,
  base: Base,
  showInterval: boolean,
): [number, number] {
  const bases: SingleBase[] = base === 'both' ? ['own', 'total'] : [base];
  const ranges = result.rows.flatMap((row) =>
    bases.map((b) => {
      const { value, lo, hi } = rowFigure(row, b);
      return showInterval && lo !== null && hi !== null ? [lo, hi] : [value ?? 0, value ?? 0];
    }),
  );
  const max = Math.max(0, ...ranges.map((range) => range[1]));
  const min = Math.min(0, ...ranges.map((range) => range[0])) * 1.1;
  return [
    min,
    result.value.kind === 'proportion' ? (max < 0.1 ? max * 1.15 || 0.01 : 1) : max * 1.1 || 1,
  ];
}

/** What the rows of a result are split by, as text: the group (place or category) and the series. */
export function groupLabel(row: ResultRow, result: TemplateResult): string {
  const group = result.dimensions.group;
  if (!group) return row.nombre;
  if (row.es_total) return `${result.rows.find((r) => r.es_total)?.nombre ?? row.nombre} (total)`;
  return (group.column === 'nombre' ? row.nombre : row.grupo) ?? '';
}

export function seriesLabel(row: ResultRow, result: TemplateResult): string | null {
  const series = result.dimensions.series;
  if (!series) return null;
  return row[series.column];
}

/** Short series label for headings: a proportion's criterion without its universe. */
export function shortSeries(label: string | null): string {
  return label?.split(', ')[0] ?? '';
}

/** A row that sums several others: it cannot be stacked with them. */
export const isDerived = (row: ResultRow) => row.fila === 'derivada';

/** "No especificado" and "No aplica" categories: always gray, never part of a scale (section 6.9). */
export function isMissingLabel(label: string | null): boolean {
  return !!label && /^no (especificado|aplica)/i.test(label);
}

/**
 * The result table as CSV (section 2.9): every row and column, numerators and denominators
 * included so it can be added up again, and a first comment line with the source and the date.
 */
export function resultCsvRows(result: TemplateResult, now = new Date()): string[][] {
  const columns: (keyof ResultRow)[] = [
    'fuente',
    'edicion',
    'indicador',
    'criterio',
    'nivel',
    'cve',
    'nombre',
    'grupo_codigo',
    'grupo',
    'fila',
    'corte_codigo',
    'corte',
    'num',
    'den',
    'den_total',
    'ee',
    'ee_total',
    'ee_num',
    'casos',
    'casos_total',
    'casos_num',
    'proporcion',
    'promedio',
    'razon',
    'cv',
    'li',
    'ls',
    'precision',
    'motivo',
    'proporcion_total',
    'cv_total',
    'li_total',
    'ls_total',
    'precision_total',
    'motivo_total',
    'cv_num',
    'li_num',
    'ls_num',
    'precision_num',
    'motivo_num',
    'es_total',
  ];
  const used = columns.filter((c) => result.rows.some((r) => r[c] !== null && r[c] !== undefined));
  const cell = (v: unknown) =>
    v === null || v === undefined ? '' : typeof v === 'string' ? csvText(v) : String(v);
  const breakdowns = result.dimensions.breakdowns ?? [];
  const split = used.indexOf('num');
  return [
    [
      `# ${result.texts.title}. Fuente: ${result.source.title}. ${result.texts.note} Generado el ${now.toLocaleDateString('es-MX')}.`,
    ],
    [
      ...used.slice(0, split),
      ...breakdowns.flatMap((dimension) => {
        const name = csvText(`desag_${dimension.column.toLowerCase()}`);
        return [`${name}_codigo`, name];
      }),
      ...used.slice(split),
    ],
    ...result.rows.map((r) => [
      ...used.slice(0, split).map((c) => cell(r[c])),
      ...breakdowns.flatMap((dimension) => [
        csvText(breakdownCode(r, dimension)),
        csvText(breakdownLabel(r, dimension)),
      ]),
      ...used.slice(split).map((c) => cell(r[c])),
    ]),
  ];
}
