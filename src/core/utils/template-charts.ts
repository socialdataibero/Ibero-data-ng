import type {
  Base,
  BreakdownDimension,
  ChartType,
  ResultRow,
  TemplateResult,
} from '../models/analysis-template.model';
import { breakdownLabel, selectBreakdown, type BreakdownSelections } from './template-breakdowns';
import {
  basisText,
  countFigure,
  emptyText,
  formatCount,
  formatQuotient,
  formatValue,
  gapScale,
  groupLabel,
  intervalText,
  isDerived,
  isMissingLabel,
  percentDigits,
  precisionDetail,
  rowCases,
  rowFigure,
  seriesLabel,
  sideFigure,
  valueDomain,
  WITHIN_MARGIN,
  type Figure,
  type SingleBase,
} from './template-result';

/**
 * What each chart of a result takes: the breakdown it needs in view and, for the charts of
 * `src/graficas/`, its rows. They read the figures, intervals and precision of the server; the only
 * thing computed here is the scale, from 0 to 100 in a percentage, and the share of a pyramid.
 */

const PACKAGE_CHARTS = [
  'puntos_intervalo',
  'mancuernas',
  'diferencia_margen',
  'piramide',
  'combinaciones',
  'coropleta',
] as const;
/** The charts drawn by `src/graficas/`; the others are ours (`ResultChart`). */
export type PackageChart = (typeof PACKAGE_CHARTS)[number];
export const isPackageChart = (chart: ChartType): chart is PackageChart =>
  (PACKAGE_CHARTS as readonly ChartType[]).includes(chart);

/** The charts that can show `base`, the recommended ones apart. */
export function offeredCharts({ charts }: Pick<TemplateResult, 'charts'>, base: Base) {
  const shown = charts.compatible.filter((c) => charts.views[c]?.includes(base) ?? true);
  return {
    recommended: charts.recommended.filter((c) => shown.includes(c)),
    others: shown.filter((c) => !charts.recommended.includes(c)),
  };
}

/** `wanted` while it can be shown with this base; if not, the first one that can. */
export function shownChart(
  result: Pick<TemplateResult, 'charts'>,
  base: Base,
  wanted: ChartType,
): ChartType {
  const { recommended, others } = offeredCharts(result, base);
  const all = [...recommended, ...others];
  return all.includes(wanted) ? wanted : all[0];
}

/** Whether the chart puts side by side the two categories of `charts.pair`. */
export const comparesPair = (result: TemplateResult, chart: ChartType, base: Base) =>
  result.charts.pair !== null &&
  (chart === 'piramide' ||
    (chart === 'mancuernas' && result.value.kind !== 'gap' && base !== 'both'));

/** Without a group, whether the rows of the chart are the categories of a breakdown. */
const takesBreakdownAsRows = (result: TemplateResult, chart: ChartType) =>
  result.dimensions.group === null &&
  (['barras_apiladas_100', 'puntos_intervalo', 'mancuernas', 'diferencia_margen'].includes(chart) ||
    (chart === 'barras_horizontales' && result.dimensions.series?.column !== 'corte'));

/**
 * The breakdowns in view: what the user chose, except what the chart cannot do without. `fixed` is
 * the breakdown the user cannot change with this chart.
 */
export function chartSelections(
  result: TemplateResult,
  chosen: BreakdownSelections,
  chart: ChartType,
  base: Base,
): { selections: BreakdownSelections; fixed: string | null } {
  const first = result.dimensions.breakdowns?.[0];
  const selections =
    first && Object.keys(chosen).length === 0 && takesBreakdownAsRows(result, chart)
      ? selectBreakdown({}, first.column, { mode: 'compare' })
      : chosen;
  if (!comparesPair(result, chart, base)) return { selections, fixed: null };
  const { column } = result.charts.pair!;
  return { selections: selectBreakdown(selections, column, { mode: 'compare' }), fixed: column };
}

/** Without a group, the compared breakdown takes its place, with «Todos» as the total. */
export function groupedByBreakdown(
  result: TemplateResult,
  selections: BreakdownSelections,
  compared: BreakdownDimension,
): TemplateResult {
  const others = result.dimensions.breakdowns.filter((d) => d.column !== compared.column);
  const inView = (row: ResultRow) =>
    others.every((d) => {
      const selection = selections[d.column];
      return (
        row.desagregaciones[d.column] === (selection?.mode === 'category' ? selection.code : null)
      );
    });
  return {
    ...result,
    dimensions: {
      ...result.dimensions,
      group: {
        column: 'grupo',
        codeColumn: 'grupo_codigo',
        label: compared.label,
        role: 'category',
      },
    },
    rows: result.rows.filter(inView).map((row) => {
      const code = row.desagregaciones[compared.column];
      return {
        ...row,
        grupo_codigo: code,
        grupo: breakdownLabel(row, compared),
        es_total: code === null,
      };
    }),
  };
}

/** How a chart takes what is compared: inside it, as its rows, or in a panel per category. */
export function comparedLayout(
  result: TemplateResult,
  chart: ChartType,
  base: Base,
): 'inside' | 'rows' | 'panels' {
  if (comparesPair(result, chart, base)) return 'inside';
  return takesBreakdownAsRows(result, chart) ? 'rows' : 'panels';
}

/** A figure of a chart, in its scale. */
export interface Mark {
  label: string;
  /** Position in the catalog. */
  order: number;
  value: number | null;
  lo: number | null;
  hi: number | null;
  low: boolean;
  empty: string;
  /** What its tooltip says. */
  name: string;
  text: string;
  lines: string[];
}

export interface PairMark {
  label: string;
  order: number;
  a: Mark;
  b: Mark;
  /** Only in a gap: its difference is within the margin of error. */
  within?: boolean;
}

export const chartScale = (result: TemplateResult) =>
  result.value.kind === 'proportion' ? 100 : result.value.kind === 'gap' ? gapScale(result) : 1;

/** Decimals of the figures of a chart, those of the table. */
const digitsOf = (result: TemplateResult, base: Base) =>
  percentDigits(result.rows.flatMap((row) => basesOf(base).map((b) => rowFigure(row, b).value)));

const basesOf = (base: Base): SingleBase[] => (base === 'both' ? ['own', 'total'] : [base]);

/** How a chart writes a figure of its scale: without its unit, which the axis says. */
export function figureFormat(result: TemplateResult, base: Base): (value: number) => string {
  const digits = digitsOf(result, base);
  const scale = chartScale(result);
  return (value) => formatValue(value / scale, { value: { ...result.value, unit: null } }, digits);
}

function markOf(
  figure: Figure,
  scale: number,
  write: (value: number) => string,
  at: {
    label: string;
    order: number;
    name: string;
    basis: string;
    cases: number | null;
    more?: string[];
  },
): Mark {
  const scaled = (value: number | null) => (value === null ? null : value * scale);
  const interval = intervalText(figure, write);
  return {
    label: at.label,
    order: at.order,
    value: scaled(figure.value),
    lo: scaled(figure.lo),
    hi: scaled(figure.hi),
    low: figure.precision === 'baja' && figure.value !== null,
    empty: emptyText(figure),
    name: at.name,
    text: figure.value === null ? emptyText(figure) : write(figure.value),
    lines: [
      ...(interval ? [`Intervalo al 90%: ${interval}`] : []),
      at.basis,
      ...precisionDetail(figure, at.cases),
      ...(at.more ?? []),
    ],
  };
}

/** Two places can have the same name, and the rows of a chart are told apart by it. */
export function rowLabels(rows: ResultRow[], result: TemplateResult): Map<ResultRow, string> {
  const code = (row: ResultRow) => row.grupo_codigo ?? row.cve;
  const codes = new Map<string, Set<string>>();
  for (const row of rows) {
    const name = groupLabel(row, result);
    codes.set(name, (codes.get(name) ?? new Set()).add(code(row)));
  }
  return new Map(
    rows.map((row) => {
      const name = groupLabel(row, result);
      return [row, codes.get(name)!.size > 1 ? `${name} (${code(row)})` : name];
    }),
  );
}

/** The rows of the group, or those of a condition of a proportion, with one chart each. */
export function chartPanels(
  result: TemplateResult,
): { title: string | null; rows: ResultRow[]; total: ResultRow | null }[] {
  const series = result.dimensions.series
    ? [...new Set(result.rows.map((r) => seriesLabel(r, result)))]
    : [null];
  return series.map((title) => {
    const own = result.rows.filter((r) => seriesLabel(r, result) === title);
    const rows = own.filter((r) => !r.es_total);
    // With nothing to compare, the total is the figure of the chart and not a reference.
    if (rows.length === 0) return { title, rows: own, total: null };
    return { title, rows, total: own.find((r) => r.es_total) ?? null };
  });
}

/** One figure per row: points with their interval, and the differences of a gap. */
export function pointMarks(rows: ResultRow[], result: TemplateResult, base: SingleBase): Mark[] {
  const labels = rowLabels(rows, result);
  const digits = digitsOf(result, base);
  const write = (value: number) => formatValue(value, result, digits);
  return rows.map((row, order) => {
    const gap = row.brecha;
    const sides = gap
      ? [gap.a, gap.b].map(
          (s) =>
            `${s.nombre}: ${s.cifra === null ? emptyText(sideFigure(s)) : sideFormat(result)(s.cifra)}${s.precision === 'baja' && s.cifra !== null ? '*' : ''}`,
        )
      : [];
    return markOf(rowFigure(row, base), chartScale(result), write, {
      label: labels.get(row)!,
      order,
      name: labels.get(row)!,
      basis: gap ? sides.join(' · ') : basisText(row, result, base),
      cases: gap ? null : rowCases(row, base),
      more: gap ? gapLines(gap) : [],
    });
  });
}

const gapLines = (gap: NonNullable<ResultRow['brecha']>) => [
  ...(gap.cociente === null ? [] : [formatQuotient(gap.cociente)]),
  ...(gap.cabe_en_margen ? [WITHIN_MARGIN] : []),
];

/** The figure of one of the two groups of a gap. */
function sideFormat(result: TemplateResult): (value: number) => string {
  const { of, unit } = result.value;
  const value =
    of === 'mean'
      ? { kind: 'mean' as const, label: '', unit }
      : { kind: 'proportion' as const, label: '', unit: null };
  const digits = percentDigits(
    result.rows.flatMap((r) => [r.brecha?.a.cifra ?? null, r.brecha?.b.cifra ?? null]),
  );
  return (figure) => formatValue(figure, { value }, digits);
}

export interface Pairs {
  /** What each end is called. */
  a: string;
  b: string;
  rows: PairMark[];
}

/**
 * Two figures per row: the groups of a gap, the two bases of a proportion or the two categories of
 * `charts.pair`.
 */
export function pairMarks(rows: ResultRow[], result: TemplateResult, base: Base): Pairs {
  const labels = rowLabels(rows, result);
  const scale = chartScale(result);
  if (result.value.kind === 'gap') {
    const write = sideFormat(result);
    const difference = figureFormat(result, 'own');
    const first = rows[0]?.brecha;
    return {
      a: first?.a.nombre ?? '',
      b: first?.b.nombre ?? '',
      rows: rows.map((row, order) => {
        const gap = row.brecha!;
        const figure = rowFigure(row, 'own');
        const interval = intervalText(figure, (v) => difference(v * scale));
        const more = [
          ...(figure.value === null
            ? []
            : [
                `Diferencia: ${formatValue(figure.value, result, digitsOf(result, 'own'))}${interval ? ` (de ${interval})` : ''}`,
              ]),
          ...gapLines(gap),
        ];
        const [a, b] = [gap.a, gap.b].map((side) =>
          markOf(sideFigure(side), scale, write, {
            label: labels.get(row)!,
            order,
            name: `${labels.get(row)} · ${side.nombre}`,
            // The sum behind a mean says nothing by itself.
            basis:
              result.value.of === 'mean'
                ? `${formatCount(side.den)} ${result.source.unitPlural} con dato`
                : `${formatCount(side.num)} de ${formatCount(side.den)} ${result.source.unitPlural}`,
            cases: side.casos,
            more,
          }),
        );
        return { label: labels.get(row)!, order, a, b, within: gap.cabe_en_margen === true };
      }),
    };
  }

  const digits = digitsOf(result, base);
  const write = (value: number) => formatValue(value, result, digits);
  const end = (row: ResultRow, order: number, b: SingleBase, side: string) =>
    markOf(rowFigure(row, b), scale, write, {
      label: labels.get(row)!,
      order,
      name: `${labels.get(row)} · ${side}`,
      basis: basisText(row, result, b),
      cases: rowCases(row, b),
    });
  if (base === 'both') {
    const [a, b] = ['Población total', 'Universo propio'];
    return {
      a,
      b,
      rows: rows.map((row, order) => ({
        label: labels.get(row)!,
        order,
        a: end(row, order, 'total', a),
        b: end(row, order, 'own', b),
      })),
    };
  }
  const { column, codes } = result.charts.pair!;
  const categories = result.dimensions.breakdowns.find((d) => d.column === column)!.categories;
  const [a, b] = codes.map((code) => categories.find((c) => c.code === code)?.label ?? code);
  const groups = [...new Set(labels.values())];
  return {
    a,
    b,
    rows: groups.flatMap((label, order) => {
      const [first, second] = codes.map((code) =>
        rows.find((r) => labels.get(r) === label && r.desagregaciones[column] === code),
      );
      // A place with people of only one of the two categories has nothing to compare.
      return first && second
        ? [{ label, order, a: end(first, order, base, a), b: end(second, order, base, b) }]
        : [];
    }),
  };
}

export interface Pyramid {
  /** Left and right. */
  sides: [string, string];
  /** From the youngest to the oldest. */
  ages: string[];
  marks: (Mark & { side: string })[];
  /** The categories that are not an age, with their share. */
  apart: string[];
}

/** The share of each age and side over the people of both sides. */
export function pyramidMarks(result: TemplateResult): Pyramid {
  const { column, codes } = result.charts.pair!;
  const categories = result.dimensions.breakdowns.find((d) => d.column === column)!.categories;
  const sides = codes.map((code) => categories.find((c) => c.code === code)?.label ?? code) as [
    string,
    string,
  ];
  const rows = result.rows.filter((r) => codes.includes(r.desagregaciones[column] ?? ''));
  const side = (row: ResultRow) => sides[codes.indexOf(row.desagregaciones[column]!)];
  // `den`, not the sum of `num`: an omitted count is empty and its people are still there.
  const people = codes.reduce(
    (sum, code) => sum + (rows.find((r) => r.desagregaciones[column] === code)?.den ?? 0),
    0,
  );
  const isAge = (row: ResultRow) =>
    !isMissingLabel(row.corte) && !row.corte_codigo?.startsWith('_');
  const share = (row: ResultRow) => (row.num === null || people === 0 ? null : row.num / people);
  const percent = (value: number) =>
    formatValue(value, { value: { kind: 'proportion', label: '', unit: null } });
  return {
    sides,
    ages: [...new Set(rows.filter(isAge).map((r) => r.corte!))],
    marks: rows.filter(isAge).map((row, order) => {
      const count = countFigure(row);
      const value = share(row);
      return {
        label: row.corte!,
        order,
        side: side(row),
        value: value === null ? null : value * 100,
        lo: null,
        hi: null,
        low: count.precision === 'baja' && value !== null,
        empty: emptyText(count),
        name: `${row.corte} · ${side(row)}`,
        text: value === null ? emptyText(count) : percent(value),
        lines: [
          `${formatCount(row.num)} de ${formatCount(people)} ${result.source.unitPlural}`,
          ...precisionDetail(count, row.casos_num),
        ],
      };
    }),
    apart: [...new Set(rows.filter((r) => !isAge(r)).map((r) => r.corte!))].flatMap((label) => {
      const sum = rows
        .filter((r) => r.corte === label)
        .reduce((total, r) => total + (r.num ?? 0), 0);
      return sum > 0 && people > 0 ? [`${label} (${percent(sum / people)})`] : [];
    }),
  };
}

/** The combinations somebody meets, and those that go as a note: none of the conditions, and no answer. */
export function combinationMarks(result: TemplateResult): {
  marks: (Mark & { code: string })[];
  apart: string[];
} {
  const rows = result.rows.filter((r) => !isDerived(r) && r.corte_codigo !== null);
  const digits = digitsOf(result, 'own');
  const write = (value: number) => formatValue(value, result, digits);
  const isCombination = (row: ResultRow) => /^[01]*1[01]*$/.test(row.corte_codigo!);
  return {
    marks: rows
      .filter((row) => isCombination(row) && row.num !== 0)
      .map((row, order) => ({
        ...markOf(rowFigure(row, 'own'), chartScale(result), write, {
          label: row.corte!,
          order,
          name: row.corte!,
          basis: basisText(row, result, 'own'),
          cases: rowCases(row, 'own'),
        }),
        code: row.corte_codigo!,
      })),
    apart: rows
      .filter((row) => !isCombination(row) && row.proporcion !== null)
      .map((row) => `${row.corte} (${write(row.proporcion!)})`),
  };
}

const NAMED = 5;
/** «A; B; C; D; E y 4 más»: the names can have commas of their own. */
export const named = (items: string[]) =>
  items.slice(0, NAMED).join('; ') +
  (items.length > NAMED ? ` y ${formatCount(items.length - NAMED)} más` : '');

/** What the chart cannot show: the figures that are missing and, if it has no mark for them, those of low precision. */
export function markNotes(marks: Mark[], marksLow: boolean): string[] {
  const empty = marks.filter((m) => m.value === null);
  const low = marks.filter((m) => m.low);
  return [
    ...(empty.length
      ? [`No se dibuja: ${named(empty.map((m) => `${m.name} (${m.empty.toLowerCase()})`))}.`]
      : []),
    ...(low.length && !marksLow
      ? [
          `Con precisión baja (coeficiente de variación de 30% o más, o menos de 30 registros): ${named(low.map((m) => m.name))}.`,
        ]
      : []),
  ];
}

/** The scale of points and dumbbells: where the figures are, because their length says nothing. */
export function pointDomain(result: TemplateResult, base: Base): [number, number] {
  const scale = chartScale(result);
  const gap = result.value.kind === 'gap';
  const shares = result.value.kind === 'proportion' || result.value.of === 'proportion';
  if (!gap && shares && base !== 'both')
    return valueDomain(result, base, true).map((v) => v * scale) as [number, number];
  const values = result.rows
    .flatMap((row) =>
      row.brecha
        ? [row.brecha.a, row.brecha.b].map(sideFigure)
        : basesOf(base).map((b) => rowFigure(row, b)),
    )
    .flatMap((f) =>
      f.value === null
        ? []
        : [f.value * scale, (f.lo ?? f.value) * scale, (f.hi ?? f.value) * scale],
    );
  if (values.length === 0) return [0, 1];
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const room = (max - min) * 0.08 || Math.abs(max) * 0.1 || 1;
  return [
    min >= 0 ? Math.max(0, min - room) : min - room,
    shares ? Math.min(100, max + room) : max + room,
  ];
}

/** How far from 0 the differences of a gap go, to either side. */
export function differenceLimit(result: TemplateResult): number {
  const scale = chartScale(result);
  const sizes = result.rows
    .filter((row) => !row.es_total || result.dimensions.group === null)
    .map((row) => rowFigure(row, 'own'))
    .flatMap((f) => [f.value, f.lo, f.hi].map((v) => Math.abs(v ?? 0) * scale));
  return Math.max(0, ...sizes) * 1.08 || 1;
}
