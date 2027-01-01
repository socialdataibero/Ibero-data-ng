import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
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
import { isPackageChart, rowLabels } from '../../../core/utils/template-charts';
import { rotulosFila } from '../../../graficas/formas/comun.js';
import { alCambiarModo, CATALOGO, MODO, P, rampaTema, tintaSobre } from '../../../graficas/paleta.js';
import { PlotFigure } from './PlotFigure';
import { PackageCharts } from './PackageCharts';
import { HighlightNumbers } from './HighlightNumbers';
import './result-chart.css';

/**
 * The charts of the analysis templates, from the result rows and their roles (`dimensions`), never
 * from the template itself. Bars, lollipops and highlighted numbers are drawn here, with the colors
 * and the layout of `src/graficas/`; the others are its own (`PackageCharts`). Every panel of one
 * result shares the same scale, so they can be compared.
 */

export interface ResultChartOptions {
  chart: Exclude<ChartType, 'tabla'>;
  base: Base;
  showInterval: boolean;
  showReference: boolean;
  sort: 'catalog' | 'value';
  /** Only in a map of combinations: the one it paints (`corte_codigo`). */
  combination?: string;
  /** In one of several panels, the rows of all of them, which share their scale. */
  scale?: TemplateResult;
}

/** The narrowest column of row names: «Hombre» does not fit in the 60 px of the package. */
const MIN_LABELS = 72;

const BASE_LABEL: Record<SingleBase, string> = { own: 'Universo propio', total: 'Población total' };
/** Only the figures of low precision carry a mark in a chart. */
const LOW_MARK = '*';
/** Room for the figure after its bar. */
const FIGURE_WIDTH = 64;
const axisLabel = (label: string) => label.length > 30 ? `${label.slice(0, 29)}…` : label;

/**
 * A color per category: the three of the palette or, with more, a longer set; always gray for «no
 * especificado» and «no aplica».
 */
function categoryColors(series: string[]): string[] {
  const named = series.filter((s) => !isMissingLabel(s));
  const long: string[] = CATALOGO.categorias.observable10[MODO.oscuro ? 'oscuro' : 'claro'].slice(0, 9);
  const colors: string[] = named.length <= P.categorias.length ? P.categorias : long;
  return series.map((s) => (isMissingLabel(s) ? P.otras : colors[named.indexOf(s) % colors.length]));
}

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
  const labels = rowLabels(rows, result);
  return rows.flatMap((row) =>
    bases.map((base) => {
      const figure = rowFigure(row, base);
      const { value, lo, hi, precision } = figure;
      // An interval of zero width (an error of 0) is not drawn: it would read as certainty.
      const hasInterval = lo !== null && hi !== null && lo < hi;
      const lines = [
        `${labels.get(row)}${seriesLabel(row, result) ? ` · ${shortSeries(seriesLabel(row, result))}` : ''}`,
        bases.length > 1 ? BASE_LABEL[base] : null,
        value === null ? emptyText(figure) : formatValue(value, result, digits),
        ...(row.brecha ? gapLines(row.brecha, result) : [basisText(row, result, base)]),
        ...precisionDetail(figure, rowCases(row, base)),
      ];
      return {
        group: labels.get(row)!,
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
  const { chart } = options;
  if (result.rows.length === 0) return <p role="status">No hay población con dato para esta selección.</p>;
  return isPackageChart(chart) ? (
    <div className="c-result-chart">
      <PackageCharts result={result} options={{ ...options, chart }} />
    </div>
  ) : (
    <OwnChart result={result} options={options} />
  );
}

function OwnChart({ result, options }: { result: TemplateResult; options: ResultChartOptions }) {
  const { ref, width } = useContainerWidth();
  // The palette changes its colors in place with the theme.
  const dark = useSyncExternalStore<boolean>(alCambiarModo, () => MODO.oscuro);
  const bases: SingleBase[] = options.base === 'both' ? ['own', 'total'] : [options.base];
  const grouped = result.dimensions.group !== null;
  const proportion = result.value.kind === 'proportion';
  const gap = result.value.kind === 'gap';

  const panels = useMemo(() => {
    if (options.chart === 'numero_destacado') return [];
    const allValues = result.rows.flatMap((r) => bases.map((b) => rowValue(r, b)));
    const digits = percentDigits(allValues);
    const tick = (d: number) =>
      proportion
        ? `${(d * 100).toLocaleString('es-MX', { maximumFractionDigits: digits + 1 })}%`
        : gap
          ? (d * gapScale(result)).toLocaleString('es-MX', { maximumFractionDigits: digits + 1, signDisplay: 'exceptZero' })
          : d.toLocaleString('es-MX');
    // The axis says the unit.
    const write = (p: Point) =>
      `${formatValue(p.value, { value: { ...result.value, unit: null } }, digits)}${p.precision === 'baja' ? LOW_MARK : ''}`;

    if (options.chart === 'barras_apiladas_100') {
      // A sum of other rows would take the bar past 100%.
      const stacked = result.rows.filter((r) => !isDerived(r));
      const groupRows = stacked.filter((r) => !r.es_total);
      const totalRows = stacked.filter((r) => r.es_total);
      const points = pointsOf([...groupRows, ...totalRows], result, ['own'], digits);
      const groups = [...new Set(points.map((p) => p.group))];
      const series = [...new Set(points.map((p) => p.series ?? ''))];
      const range = categoryColors(series);
      const names = rotulosFila(groups, width, { min: MIN_LABELS });
      const fits = (p: Point) => (p.value ?? 0) * (width - names.margen - 24) > 46;
      const stack = { x: 'value', y: 'group', z: 'series', order: series } as const;
      return [
        {
          key: 'stacked',
          title: null as string | null,
          labels: [] as string[],
          reference: null as string | null,
          options: {
            ariaLabel: result.texts.title,
            width,
            height: groups.length * (34 + names.extra) + 40,
            marginLeft: names.margen,
            marginRight: 24,
            marginTop: 30,
            marginBottom: 8,
            style: { fontSize: '13px', fontFamily: 'inherit', background: 'transparent' },
            x: { axis: 'top', domain: [0, 1], tickFormat: tick, label: null, grid: true, ticks: width < 520 ? 3 : 5 },
            y: { domain: groups, label: null, tickSize: 0, padding: 0.22 },
            color: { domain: series, range, legend: true },
            marks: [
              names.eje,
              Plot.barX(
                points,
                Plot.stackX({
                  x: 'value',
                  y: 'group',
                  fill: 'series',
                  order: series,
                  title: 'title',
                  tip: true,
                  insetLeft: 0.75,
                  insetRight: 0.75,
                }),
              ),
              Plot.text(
                points,
                Plot.stackX({
                  ...stack,
                  text: (p: Point) => (fits(p) ? write(p) : ''),
                  fill: (p: Point) => tintaSobre(range[series.indexOf(p.series ?? '')]),
                  fontSize: 12,
                }),
              ),
              // In a narrow segment only the mark fits, with a halo to be read over any color.
              Plot.text(
                points,
                Plot.stackX({
                  ...stack,
                  text: (p: Point) => (p.precision === 'baja' && p.value !== null && !fits(p) ? LOW_MARK : ''),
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
    const domain = valueDomain(options.scale ?? result, options.base, options.showInterval);
    const light = rampaTema([0, 1])(0.4);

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
          ? (p: Point) => (p.row.brecha?.cabe_en_margen ? P.gris : P.serie)
          : (p: Point) => (isMissingLabel(p.group) || isMissingLabel(p.series) ? P.gris : isDerived(p.row) ? light : P.serie);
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
      // Under the figures, which have a halo: the line does not cross them.
      const showReference = options.showReference && reference !== null && !both;
      if (showReference) marks.push(Plot.ruleX([reference], { stroke: P.tinta2, strokeWidth: 1.3, strokeDasharray: '4 3' }));
      marks.push(
        Plot.text(
          points.filter((p) => p.value !== null),
          {
            x: (p: Point) => Math.max(options.showInterval && p.hi !== null ? p.hi : p.value!, 0),
            y: yKey,
            fy,
            text: write,
            textAnchor: 'start',
            dx: lollipop ? 10 : 6,
            fontSize: 12.5,
            fill: P.tinta,
            stroke: P.fondo,
            strokeWidth: 3,
          },
        ),
      );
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
      const names = both ? null : rotulosFila(groups, width, { min: MIN_LABELS });
      if (names?.eje) marks.push(names.eje);
      const labelWidth = names?.margen ?? Math.min(260, 18 + 8 * Math.max(0, ...groups.map((g) => axisLabel(g).length)));
      const label = gap ? (result.value.of === 'proportion' ? 'puntos porcentuales' : result.value.unit) : result.value.unit;
      return {
        key: series ?? 'all',
        title: grouped && series ? series : null,
        labels: both ? groups : [],
        reference: showReference
          ? `${result.value.reference?.label ?? total!.nombre}: ${formatValue(reference, result, digits)}`
          : null,
        options: {
          ariaLabel: result.texts.title,
          width: both ? Math.max(width, labelWidth + 180) : width,
          height: groups.length * (both ? 48 : 26 + names!.extra) + (label ? 62 : 42),
          marginLeft: labelWidth,
          marginTop: label ? 50 : 30,
          marginBottom: 8,
          marginRight: FIGURE_WIDTH,
          style: { fontSize: '13px', fontFamily: 'inherit', background: 'transparent' },
          x: { axis: 'top', domain, tickFormat: tick, label, labelArrow: 'none', grid: true, ticks: width < 520 ? 3 : 6 },
          y: both ? { axis: null, domain: bases.map((b) => BASE_LABEL[b]) } : { domain: groups, label: null, tickSize: 0, padding: 0.18 },
          ...(both
            ? {
                fy: { domain: groups, label: null, axis: 'left' as const, tickFormat: axisLabel },
                color: {
                  domain: bases.map((b) => BASE_LABEL[b]),
                  range: bases.map((b) => (b === 'own' ? P.serie : P.resumen)),
                  legend: true,
                },
              }
            : {}),
          marks,
        } as Plot.PlotOptions,
      };
    });
  }, [result, options, width, grouped, proportion, gap, bases.join(), dark]);

  // Without a group the bars are the totals; with one, the totals are only in the stacked chart.
  const hasLow = result.rows.some(
    (r) =>
      (options.chart === 'barras_apiladas_100' ? !isDerived(r) : r.es_total !== grouped) &&
      bases.some((b) => rowFigure(r, b).precision === 'baja' && rowValue(r, b) !== null),
  );

  return (
    <div className="c-result-chart" ref={ref}>
      {options.chart === 'numero_destacado' ? <HighlightNumbers result={result} bases={bases} /> : null}
      {panels.map((panel) => (
        <figure key={panel.key} className="c-result-chart__panel">
          {panel.title ? <figcaption className="c-result-chart__caption">{panel.title}</figcaption> : null}
          {panel.reference ? <p className="c-result-chart__reference">{panel.reference}</p> : null}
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
