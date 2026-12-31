import { useEffect, useMemo, useRef, useState } from 'react';
import * as Plot from '@observablehq/plot';
import type {
  Base,
  ChartType,
  Precision,
  ResultRow,
  TemplateResult,
} from '../../../core/models/analysis-template.model';
import {
  basisText,
  formatValue,
  gapLines,
  gapScale,
  groupLabel,
  isDerived,
  emptyText,
  isMissingLabel,
  percentDigits,
  precisionDetail,
  rowCases,
  rowFigure,
  rowValue,
  seriesLabel,
  shortSeries,
  valueDomain,
  type SingleBase,
} from '../../../core/utils/template-result';
import { PlotFigure } from './PlotFigure';
import { HighlightNumbers } from './HighlightNumbers';
import './result-chart.css';

/**
 * The generic chart of the analysis templates (section 6 of the proposal), drawn with Observable
 * Plot from the result rows and their roles (`dimensions`), never from the template itself. Every
 * panel of one result shares the same scale, so they can be compared.
 */

export interface ResultChartOptions {
  chart: Exclude<ChartType, 'tabla'>;
  base: Base;
  showInterval: boolean;
  showReference: boolean;
  sort: 'catalog' | 'value';
  xDomain?: [number, number];
}

const BASE_LABEL: Record<SingleBase, string> = { own: 'Universo propio', total: 'Población total' };
const BASE_COLOR: Record<SingleBase, string> = { own: '#2f6db3', total: '#c46a1b' };
const BAR_COLOR = '#2f6db3';
const GRAY = '#9a9a9a';
/** Rows that sum others, set apart from them. */
const DERIVED_COLOR = '#8fb1d9';
/** Only the figures of low precision carry a mark in a chart. */
const LOW_MARK = '*';
const PALETTE = ['#2f6db3', '#c46a1b', '#3d8f4f', '#8a5cb8', '#b8434b', '#2a8c8c', '#a07b1f'];
const axisLabel = (label: string) => label.length > 30 ? `${label.slice(0, 29)}…` : label;

interface Point {
  group: string;
  series: string | null;
  base: string;
  value: number | null;
  lo: number | null;
  hi: number | null;
  precision: Precision | null;
  empty: string;
  title: string;
  row: ResultRow;
}

function useContainerWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(280, Math.floor(entry.contentRect.width))),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

function pointsOf(rows: ResultRow[], result: TemplateResult, bases: SingleBase[], digits: number): Point[] {
  return rows.flatMap((row) =>
    bases.map((base) => {
      const figure = rowFigure(row, base);
      const { value, lo, hi, precision } = figure;
      // An interval of zero width (an error of 0) is not drawn: it would read as certainty.
      const hasInterval = lo !== null && hi !== null && lo < hi;
      const lines = [
        `${groupLabel(row, result)}${seriesLabel(row, result) ? ` · ${shortSeries(seriesLabel(row, result))}` : ''}`,
        bases.length > 1 ? BASE_LABEL[base] : null,
        value === null ? emptyText(figure) : formatValue(value, result, digits),
        ...(row.brecha ? gapLines(row.brecha, result) : [basisText(row, result, base)]),
        ...precisionDetail(figure, rowCases(row, base)),
      ];
      return {
        group: groupLabel(row, result),
        series: seriesLabel(row, result),
        base: BASE_LABEL[base],
        value,
        lo: hasInterval ? lo : null,
        hi: hasInterval ? hi : null,
        empty: emptyText(figure),
        precision,
        title: lines.filter(Boolean).join('\n'),
        row,
      };
    }),
  );
}

export function ResultChart({ result, options }: { result: TemplateResult; options: ResultChartOptions }) {
  const { ref, width } = useContainerWidth();
  const bases: SingleBase[] = options.base === 'both' ? ['own', 'total'] : [options.base];
  const grouped = result.dimensions.group !== null;
  const proportion = result.value.kind === 'proportion';
  const gap = result.value.kind === 'gap';

  const panels = useMemo(() => {
    if (result.rows.length === 0 || options.chart === 'numero_destacado') return [];
    const allValues = result.rows.flatMap((r) => bases.map((b) => rowValue(r, b)));
    const digits = percentDigits(allValues);
    const tick = (d: number) =>
      proportion
        ? `${(d * 100).toLocaleString('es-MX', { maximumFractionDigits: digits + 1 })}%`
        : gap
          ? (d * gapScale(result)).toLocaleString('es-MX', { maximumFractionDigits: digits + 1, signDisplay: 'exceptZero' })
          : d.toLocaleString('es-MX');

    if (options.chart === 'barras_apiladas_100') {
      // A sum of other rows would take the bar past 100%.
      const stacked = result.rows.filter((r) => !isDerived(r));
      const groupRows = stacked.filter((r) => !r.es_total);
      const totalRows = stacked.filter((r) => r.es_total);
      const points = pointsOf([...groupRows, ...totalRows], result, ['own'], digits);
      const groups = [...new Set(points.map((p) => p.group))];
      const series = [...new Set(points.map((p) => p.series ?? ''))];
      const range = series.map((s, i) => (isMissingLabel(s) ? GRAY : PALETTE[i % PALETTE.length]));
      const labelWidth = Math.min(260, 18 + 8 * Math.max(0, ...groups.map((g) => axisLabel(g).length)));
      return [
        {
          key: 'stacked',
          title: null as string | null,
          labels: groups,
          options: {
            ariaLabel: result.texts.title,
            width: Math.max(width, labelWidth + 180),
            height: groups.length * 28 + 70,
            marginLeft: labelWidth,
            marginTop: 24,
            style: { fontSize: '13px', fontFamily: 'inherit', background: 'transparent' },
            x: { domain: [0, 1], tickFormat: tick, label: null, grid: true },
            y: { domain: groups, label: null, tickFormat: axisLabel },
            color: { domain: series, range, legend: true },
            marks: [
              Plot.barX(
                points,
                Plot.stackX({
                  x: 'value',
                  y: 'group',
                  fill: 'series',
                  order: series,
                  title: 'title',
                  tip: true,
                }),
              ),
              // The mark goes inside its segment, with a halo to be read over any color.
              Plot.text(
                points,
                Plot.stackX({
                  x: 'value',
                  y: 'group',
                  z: 'series',
                  order: series,
                  text: (p: Point) => (p.precision === 'baja' && p.value !== null ? LOW_MARK : ''),
                  fill: '#fff',
                  stroke: '#1a1a1a',
                  strokeWidth: 3,
                  fontSize: 16,
                  dy: 3,
                }),
              ),
              Plot.text(
                groups.flatMap((g) => {
                  const own = points.filter((p) => p.group === g);
                  return own.every((p) => p.value === null) ? own.slice(0, 1) : [];
                }),
                { x: 0, y: 'group', text: 'empty', textAnchor: 'start', dx: 4, fill: 'currentColor', fillOpacity: 0.7 },
              ),
              Plot.ruleX([0]),
            ],
          } as Plot.PlotOptions,
        },
      ];
    }

    // One panel per series when there is a group (all with the same scale); otherwise one panel.
    const seriesValues = grouped ? [...new Set(result.rows.map((r) => seriesLabel(r, result)))] : [null];
    const domain = options.xDomain ?? valueDomain(result, options.base, options.showInterval);

    return seriesValues.map((series) => {
      const rows = grouped
        ? result.rows.filter((r) => !r.es_total && seriesLabel(r, result) === series)
        : result.rows.filter((r) => r.es_total);
      const total = grouped
        ? result.rows.find((r) => r.es_total && seriesLabel(r, result) === series)
        : undefined;
      let points = pointsOf(rows, result, bases, digits);
      // Without a group, each bar is a series (a condition, or a category of a distribution).
      if (!grouped) points = points.map((p) => ({ ...p, group: shortSeries(p.series) || p.group }));
      if (options.sort === 'value') {
        const first = (g: string) => points.find((p) => p.group === g)?.value ?? -Number.MAX_VALUE;
        // «No especificado» and «No aplica» are not part of the ranking: they go last, before the sums.
        const sums = new Set(points.filter((p) => isDerived(p.row)).map((p) => p.group));
        const last = (g: string) => (sums.has(g) ? 2 : Number(isMissingLabel(g)));
        points = [...points].sort(
          (a, b) => last(a.group) - last(b.group) || first(b.group) - first(a.group),
        );
      }
      const groups = [...new Set(points.map((p) => p.group))];
      const both = bases.length > 1;
      const yKey = both ? 'base' : 'group';
      const fy = both ? 'group' : undefined;
      const fill = both
        ? 'base'
        : gap
          ? (p: Point) => (p.row.brecha?.cabe_en_margen ? GRAY : BAR_COLOR)
          : (p: Point) => (isMissingLabel(p.group) || isMissingLabel(p.series) ? GRAY : isDerived(p.row) ? DERIVED_COLOR : BAR_COLOR);
      const low = points.filter((p) => p.precision === 'baja' && p.value !== null);
      const withInterval = points.filter((p) => p.lo !== null);
      const empty = points.filter((p) => p.value === null);
      // A figure that means something by itself (as many men as women) goes instead of the total.
      const reference = grouped ? (result.value.reference?.value ?? (total ? rowValue(total, bases[0]) : null)) : null;
      const lollipop = options.chart === 'lollipop';

      const marks: Plot.Markish[] = [Plot.ruleX([0])];
      if (lollipop) {
        marks.push(
          Plot.ruleY(points, {
            y: yKey,
            fy,
            x1: 0,
            x2: 'value',
            stroke: fill,
          }),
          Plot.dot(points, {
            x: 'value',
            y: yKey,
            fy,
            fill,
            r: 5,
            title: 'title',
            tip: true,
          }),
        );
      } else {
        marks.push(
          Plot.barX(points, {
            x: 'value',
            y: yKey,
            fy,
            fill,
            title: 'title',
            tip: true,
          }),
        );
      }
      if (options.showInterval) {
        marks.push(
          Plot.ruleY(withInterval, {
            y: yKey,
            fy,
            x1: 'lo',
            x2: 'hi',
            stroke: 'currentColor',
            strokeWidth: 1.5,
          }),
          Plot.tickX(withInterval, { x: 'lo', y: yKey, fy, stroke: 'currentColor', inset: 6 }),
          Plot.tickX(withInterval, { x: 'hi', y: yKey, fy, stroke: 'currentColor', inset: 6 }),
        );
      }
      if (low.length > 0) {
        marks.push(
          Plot.text(low, {
            x: (p: Point) => (options.showInterval && p.hi !== null ? p.hi : Math.max(p.value!, 0)),
            y: yKey,
            fy,
            text: () => LOW_MARK,
            textAnchor: 'start',
            dx: lollipop && !options.showInterval ? 9 : 5,
            dy: 3,
            fontSize: 16,
            fill: 'currentColor',
          }),
        );
      }
      if (empty.length > 0) {
        marks.push(
          Plot.text(empty, {
            x: 0,
            y: yKey,
            fy,
            text: 'empty',
            textAnchor: 'start',
            dx: 4,
            fill: 'currentColor',
            fillOpacity: 0.7,
          }),
        );
      }
      if (options.showReference && reference !== null && !both) {
        marks.push(
          Plot.ruleX([reference], { stroke: 'currentColor', strokeDasharray: '4 3' }),
          Plot.text([reference], {
            x: (d: number) => d,
            frameAnchor: 'top',
            dy: -14,
            text: () => `${result.value.reference?.label ?? total!.nombre}: ${formatValue(reference, result, digits)}`,
            fill: 'currentColor',
          }),
        );
      }
      const labelWidth = Math.min(260, 18 + 8 * Math.max(0, ...groups.map((g) => axisLabel(g).length)));
      return {
        key: series ?? 'all',
        title: grouped && series ? series : null,
        labels: groups,
        options: {
          ariaLabel: result.texts.title,
          width: Math.max(width, labelWidth + 180),
          height: both ? groups.length * 44 + 60 : groups.length * 28 + (gap ? 72 : 56),
          marginLeft: both ? 8 : labelWidth,
          marginTop: options.showReference && reference !== null && !both ? 36 : 24,
          ...(gap ? { marginBottom: 44 } : {}),
          marginRight: 24,
          style: { fontSize: '13px', fontFamily: 'inherit', background: 'transparent' },
          x: { domain, tickFormat: tick, label: gap ? (result.value.of === 'proportion' ? 'puntos porcentuales' : result.value.unit) : null, labelArrow: 'none', labelOffset: 34, grid: true },
          y: both ? { axis: null, domain: bases.map((b) => BASE_LABEL[b]) } : { domain: groups, label: null, tickFormat: axisLabel },
          ...(both
            ? {
                fy: { domain: groups, label: null, axis: 'left' as const, tickFormat: axisLabel },
                marginLeft: labelWidth,
                color: {
                  domain: bases.map((b) => BASE_LABEL[b]),
                  range: bases.map((b) => BASE_COLOR[b]),
                  legend: true,
                },
              }
            : {}),
          marks,
        } as Plot.PlotOptions,
      };
    });
  }, [result, options, width, grouped, proportion, gap, bases.join()]);

  // Without a group the bars are the totals; with one, the totals are only in the stacked chart.
  const hasLow = result.rows.some(
    (r) =>
      (options.chart === 'barras_apiladas_100' ? !isDerived(r) : r.es_total !== grouped) &&
      bases.some((b) => rowFigure(r, b).precision === 'baja' && rowValue(r, b) !== null),
  );

  return (
    <div className="c-result-chart" ref={ref}>
      {result.rows.length === 0 ? <p role="status">No hay población con dato para esta selección.</p> : null}
      {options.chart === 'numero_destacado' ? <HighlightNumbers result={result} bases={bases} /> : null}
      {panels.map((panel) => (
        <figure key={panel.key} className="c-result-chart__panel">
          {panel.title ? <figcaption className="c-result-chart__caption">{panel.title}</figcaption> : null}
          <PlotFigure options={panel.options} labels={panel.labels} />
        </figure>
      ))}
      {options.chart !== 'numero_destacado' && (hasLow || options.showInterval || gap) ? (
        <p className="c-result-chart__legend-note">
          {[
            gap && result.rows.some((r) => r.brecha?.cabe_en_margen)
              ? 'En gris, la diferencia cabe en el margen de error: no se puede afirmar que un grupo esté por encima del otro.'
              : null,
            hasLow
              ? `${LOW_MARK} Precisión baja: coeficiente de variación de 30% o más, o menos de 30 registros.`
              : null,
            options.showInterval && options.chart !== 'barras_apiladas_100' && result.source.design === 'sample'
              ? 'Las líneas negras son el intervalo de confianza al 90%, el nivel que usa la estadística oficial para cifras de muestra.'
              : null,
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      ) : null}
    </div>
  );
}
