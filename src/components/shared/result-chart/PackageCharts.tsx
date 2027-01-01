import { useMemo } from 'react';
import type { Base, TemplateResult } from '../../../core/models/analysis-template.model';
import {
  chartPanels,
  combinationMarks,
  differenceLimit,
  figureFormat,
  markNotes,
  pairMarks,
  pointDomain,
  pointMarks,
  pyramidMarks,
  type Mark,
  type PackageChart,
  type PairMark,
} from '../../../core/utils/template-charts';
import {
  mapBase,
  mapDomain,
  mapNotes,
  stateMaps,
  withoutRow,
  type StateMark,
} from '../../../core/utils/template-map';
import { rowFigure, type SingleBase } from '../../../core/utils/template-result';
import { P, rampaCambio, rampaTema, sexos, significado } from '../../../graficas/paleta.js';
import { Grafica, type Dibujar } from '../grafica/Grafica';
import { chartTooltip } from './chart-tooltip';
import { stateBorders, type StateBorder } from './state-borders';
import type { ResultChartOptions } from './ResultChart';

interface Panel {
  title: string | null;
  draw: Dibujar;
  notes: string[];
}

type Options = Omit<ResultChartOptions, 'chart'> & { chart: PackageChart };
type PanelsOf = (result: TemplateResult, options: Options, scale: TemplateResult) => Panel[];

/** An axis mark: «40%» or «1,200», with the decimals it needs. */
const axisFormat = (result: TemplateResult) => {
  const percent = result.value.kind === 'proportion' || result.value.of === 'proportion' ? '%' : '';
  return (value: number) =>
    `${value.toLocaleString('es-MX', { maximumFractionDigits: 2 })}${percent}`;
};

/** What the axis measures: the figures go without their unit. */
function axisLabel({ value }: TemplateResult): string {
  if (value.kind === 'gap')
    return value.of === 'proportion'
      ? 'Porcentaje'
      : `Promedio${value.unit ? `, en ${value.unit}` : ''}`;
  return value.unit ? `${value.label}, en ${value.unit}` : value.label;
}

const byCatalog = (a: { order: number }, b: { order: number }) => a.order - b.order;

const points: PanelsOf = (result, { base, sort, showReference }, scale) => {
  const own = base as SingleBase;
  const domain = pointDomain(scale, own);
  const write = figureFormat(result, own);
  return chartPanels(result).map(({ title, rows, total }) => {
    const marks = pointMarks(rows, result, own);
    const reference =
      result.value.reference ??
      (total && { value: rowFigure(total, own).value, label: total.nombre });
    const referenceValue =
      reference?.value == null
        ? null
        : reference.value * (result.value.kind === 'proportion' ? 100 : 1);
    const inDomain =
      referenceValue !== null && referenceValue >= domain[0] && referenceValue <= domain[1];
    return {
      title,
      notes: markNotes(marks, true),
      draw: async (ancho) => {
        const { puntosIntervalo } = await import('../../../graficas/formas/puntos-intervalo.js');
        return puntosIntervalo(marks, {
          ancho,
          etiqueta: (m: Mark) => m.label,
          valor: (m: Mark) => m.value,
          intervalo: (m: Mark) => [m.lo, m.hi],
          orden: sort === 'catalog' ? byCatalog : null,
          incierta: (m: Mark) => m.low,
          referencia:
            showReference && inDomain
              ? { valor: referenceValue, texto: `${reference!.label}: ${write(referenceValue)}` }
              : null,
          dominioX: domain,
          formato: write,
          formatoEje: axisFormat(result),
          rotuloX: axisLabel(result),
          globo: chartTooltip(
            (m: Mark) => m,
            () => P.serie,
          ),
        });
      },
    };
  });
};

/** Women and men have colors of their own; any other two, gray and the color of the charts. */
function pairColors(a: string, b: string): [string, string] {
  const color = sexos();
  const pair: [string, string] = [color(a), color(b)];
  return pair.includes(P.otras) ? [P.resumen, P.serie] : pair;
}

const dumbbells: PanelsOf = (result, { base, sort }, scale) => {
  const domain = pointDomain(scale, base);
  const gap = result.value.kind === 'gap';
  const size = ({ a, b }: PairMark) => (gap ? (a.value ?? 0) - (b.value ?? 0) : (b.value ?? 0));
  return chartPanels(result).map(({ title, rows }) => {
    const pairs = pairMarks(rows, result, base);
    const marks = pairs.rows.flatMap(({ a, b }) => [a, b]);
    return {
      title,
      notes: [
        ...(pairs.rows.some((d) => d.within)
          ? ['Con el segmento en gris, la diferencia cabe en el margen de error.']
          : []),
        ...markNotes(marks, false),
        // A row with only one of its two figures is not drawn either.
        ...(pairs.rows.some(({ a, b }) => (a.value === null) !== (b.value === null))
          ? ['Cada renglón necesita sus dos cifras; la tabla trae la que sí hay.']
          : []),
      ],
      draw: async (ancho) => {
        const { dumbbell } = await import('../../../graficas/formas/dumbbell.js');
        const [colorA, colorB] = pairColors(pairs.a, pairs.b);
        return dumbbell(pairs.rows, {
          ancho,
          etiqueta: (d: PairMark) => d.label,
          a: (d: PairMark) => d.a.value,
          b: (d: PairMark) => d.b.value,
          nombreA: pairs.a,
          nombreB: pairs.b,
          colorA,
          colorB,
          colorSegmento: gap ? (d: PairMark) => (d.within ? P.contexto : P.serie) : null,
          orden: sort === 'catalog' ? byCatalog : (p: PairMark, q: PairMark) => size(q) - size(p),
          formatoEje: axisFormat(result),
          rotuloX: axisLabel(result),
          dominioX: domain,
          globo: chartTooltip(
            (d: PairMark & { lado: 'a' | 'b' }) => d[d.lado],
            (d) => (d.lado === 'a' ? colorA : colorB),
          ),
        });
      },
    };
  });
};

/** What the color of a difference says. */
function gapMeaning({ rows, inputs }: TemplateResult) {
  const gap = rows[0]?.brecha;
  const against = inputs.gap?.mode === 'reference';
  return significado({
    baja: against ? 'por debajo del total' : `más alto en «${gap?.b.nombre ?? ''}»`,
    sube: against ? 'por encima del total' : `más alto en «${gap?.a.nombre ?? ''}»`,
    gris: 'cabe en el margen de error',
  });
}

/** What the axis of a difference measures. */
const differenceLabel = ({ value }: TemplateResult) =>
  value.of === 'proportion'
    ? 'Diferencia, en puntos porcentuales'
    : `Diferencia${value.unit ? `, en ${value.unit}` : ''}`;

const differences: PanelsOf = (result, { sort }, scale) => {
  const limit = differenceLimit(scale);
  const [{ rows }] = chartPanels(result);
  const marks = pointMarks(rows, result, 'own');
  const within = new Map(marks.map((m, i) => [m, rows[i].brecha?.cabe_en_margen === true]));
  const side = (m: Mark) => (within.get(m) || !m.value ? 'igual' : m.value < 0 ? 'baja' : 'sube');
  const meaning = gapMeaning(result);
  const number = figureFormat(result, 'own');
  return [
    {
      title: null,
      notes: markNotes(marks, true),
      draw: async (ancho) => {
        const { diferenciaMargen } = await import('../../../graficas/formas/diferencia-margen.js');
        return diferenciaMargen(marks, {
          ancho,
          etiqueta: (m: Mark) => m.label,
          dif: (m: Mark) => m.value,
          intervalo: (m: Mark) => [m.lo, m.hi],
          lado: side,
          orden: sort === 'catalog' ? byCatalog : null,
          formato: number,
          sig: meaning,
          limite: limit,
          rotuloX: differenceLabel(result),
          globo: chartTooltip(
            (m: Mark) => m,
            (m) => meaning.color(side(m)),
          ),
        });
      },
    },
  ];
};

const pyramid: PanelsOf = (result) => {
  const { sides, ages, marks, apart } = pyramidMarks(result);
  return [
    {
      title: null,
      notes: [
        `Cada barra es una parte de todas las ${result.source.unitPlural} de los dos lados; en la tabla, el porcentaje es dentro de cada lado.`,
        ...(apart.length ? [`Fuera de la gráfica: ${apart.join('; ')}.`] : []),
        ...markNotes(marks, false),
      ],
      draw: async (ancho) => {
        const { piramide } = await import('../../../graficas/formas/piramide.js');
        const [left, right] = pairColors(...sides);
        const color = (side: string) => (side === sides[0] ? left : right);
        return piramide(marks, {
          ancho,
          edad: (m: Mark) => m.label,
          lado: (m: Mark & { side: string }) => m.side,
          valor: (m: Mark) => m.value,
          izquierda: sides[0],
          derecha: sides[1],
          edades: ages,
          rotuloX: 'Porcentaje de la población',
          formatoEje: axisFormat({
            ...result,
            value: { kind: 'proportion', label: '', unit: null },
          }),
          color,
          globo: chartTooltip(
            (m: Mark & { side: string }) => m,
            (m) => color(m.side),
          ),
        });
      },
    },
  ];
};

const combinations: PanelsOf = (result, _, scale) => {
  const { marks, apart } = combinationMarks(result);
  const conditions = result.dimensions.series?.conditions ?? [];
  const top = Math.max(0, ...combinationMarks(scale).marks.map((m) => m.value ?? 0));
  const write = figureFormat(result, 'own');
  return [
    {
      title: null,
      notes: [
        ...(apart.length ? [`Fuera de la gráfica: ${apart.join('; ')}.`] : []),
        ...markNotes(marks, false),
      ],
      draw: async (ancho) => {
        const { combinaciones } = await import('../../../graficas/formas/combinaciones.js');
        return combinaciones(marks, {
          ancho,
          condiciones: conditions,
          tiene: (m: Mark & { code: string }, condition: string) =>
            m.code[conditions.indexOf(condition)] === '1',
          valor: (m: Mark) => m.value,
          nombre: (m: Mark) => m.label,
          formato: write,
          tope: top || null,
          leyenda: ['Cumple la condición', 'No la cumple'],
          globo: chartTooltip(
            (m: Mark) => m,
            () => P.serie,
          ),
        });
      },
    },
  ];
};

/** The INEGI asks to be cited wherever its borders are used. */
const bordersSource = (year: number) => `Mapa: INEGI, Marco Geoestadístico ${year}.`;

const signed = (value: number) =>
  value.toLocaleString('es-MX', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });

const maps: PanelsOf = (result, { base, combination }, scale) => {
  const own = mapBase(base);
  const gap = result.value.kind === 'gap';
  const domain = mapDomain(scale, own, combination);
  const year = result.edition.year!;
  return stateMaps(result, own, combination).map((map, i, all) => {
    const figures = new Map(map.marks.map((m) => [m.code, m]));
    return {
      title: map.title,
      notes: [...mapNotes(map), ...(i === all.length - 1 ? [bordersSource(year)] : [])],
      draw: async (ancho) => {
        const [{ coropleta }, { leyendaItems }, borders] = await Promise.all([
          import('../../../graficas/formas/coropleta.js'),
          import('../../../graficas/formas/comun.js'),
          stateBorders(year),
        ]);
        const ramp = gap ? rampaCambio(domain[1]) : rampaTema(domain);
        // The scale gets the whole figure: a difference within the margin of error has no side.
        const color = (m: StateMark | null) => (m?.within ? P.gris : ramp(m ? m.value : null));
        const node: HTMLElement = coropleta(borders, figures, {
          ancho,
          valor: (m: StateMark) => m,
          escala: Object.assign(color, { dominio: ramp.dominio, interpolar: ramp.interpolar }),
          clave: (f: StateBorder) => f.properties.cve_ent,
          tituloLeyenda: gap ? differenceLabel(result) : axisLabel(result),
          formatoLeyenda: gap ? signed : axisFormat(result),
          globo: chartTooltip(
            (d: StateMark | { cve: string }) => ('cve' in d ? withoutRow(d.cve) : d),
            (d) => color('cve' in d ? null : d),
          ),
        });
        const legend = node.querySelector('.leyenda-continua')!;
        const complete = borders.features.every(
          (f) => (figures.get(f.properties.cve_ent)?.value ?? null) !== null,
        );
        // A legend only has what the map has.
        if (complete) legend.querySelector('.leyenda-sin-dato')?.remove();
        if (gap) {
          const [down, up, within] = gapMeaning(result).leyenda('cuadro');
          const some = map.marks.some((m) => m.within);
          legend.after(leyendaItems([down, up, ...(some ? [within] : [])]));
        }
        return node;
      },
    };
  });
};

const PANELS: Record<PackageChart, PanelsOf> = {
  puntos_intervalo: points,
  mancuernas: dumbbells,
  diferencia_margen: differences,
  piramide: pyramid,
  combinaciones: combinations,
  coropleta: maps,
};

/** The charts of `src/graficas/` with the rows of a result, and below, what they do not show. */
export function PackageCharts({ result, options }: { result: TemplateResult; options: Options }) {
  const { chart, showInterval, showReference, sort, scale, combination } = options;
  const base: Base = options.base;
  const panels = useMemo(
    () =>
      PANELS[chart](
        result,
        { chart, base, showInterval, showReference, sort, combination },
        scale ?? result,
      ),
    [result, scale, chart, base, showInterval, showReference, sort, combination],
  );
  const figures = panels.map((panel, i) => (
    <figure key={panel.title ?? i} className="c-result-chart__panel">
      {panel.title ? (
        <figcaption className="c-result-chart__caption">{panel.title}</figcaption>
      ) : null}
      <Grafica dibujar={panel.draw} />
      {panel.notes.map((note) => (
        <p key={note} className="c-result-chart__legend-note">
          {note}
        </p>
      ))}
    </figure>
  ));
  return chart === 'coropleta' && panels.length > 1 ? (
    <div className="c-result-chart__maps">{figures}</div>
  ) : (
    figures
  );
}
