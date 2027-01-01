import { describe, expect, it } from 'vitest';
import type { Base, GapRow, ResultRow, TemplateResult } from '../models/analysis-template.model';
import { breakdownView } from './template-breakdowns';
import {
  chartPanels,
  chartSelections,
  combinationMarks,
  comparedLayout,
  differenceLimit,
  figureFormat,
  groupedByBreakdown,
  markNotes,
  offeredCharts,
  pairMarks,
  pointDomain,
  pointMarks,
  pyramidMarks,
  shownChart,
} from './template-charts';

const SEX = {
  column: 'SEXO',
  label: 'Sexo',
  categories: [
    { code: '1', label: 'Hombre' },
    { code: '3', label: 'Mujer' },
  ],
};
const AREA = {
  column: 'AMBITO',
  label: 'Ámbito',
  categories: [
    { code: 'r', label: 'Rural' },
    { code: 'u', label: 'Urbano' },
  ],
};

const row = (over: Partial<ResultRow>): ResultRow =>
  ({
    nombre: 'México',
    cve: '00',
    criterio: null,
    corte: null,
    corte_codigo: null,
    grupo: null,
    grupo_codigo: null,
    desagregaciones: {},
    num: 10,
    den: 100,
    den_total: 200,
    casos: 50,
    casos_total: 80,
    casos_num: 40,
    proporcion: null,
    promedio: null,
    razon: null,
    li: null,
    ls: null,
    cv: 0.1,
    precision: 'alta',
    motivo: '',
    proporcion_total: null,
    li_total: null,
    ls_total: null,
    cv_total: 0.1,
    precision_total: 'alta',
    motivo_total: '',
    precision_num: 'alta',
    cv_num: 0.1,
    li_num: 8,
    ls_num: 12,
    motivo_num: '',
    brecha: null,
    es_total: true,
    ...over,
  }) as ResultRow;
const place = (cve: string, nombre: string, over: Partial<ResultRow>) =>
  row({ cve, nombre, es_total: false, ...over });

const result = (
  over: Partial<Omit<TemplateResult, 'charts'>> & { charts?: Partial<TemplateResult['charts']> },
): TemplateResult =>
  ({
    source: { title: '', design: 'sample', unitPlural: 'personas' },
    inputs: {},
    value: { kind: 'proportion', label: 'Porcentaje', unit: null },
    rows: [],
    ...over,
    charts: {
      recommended: ['barras_horizontales'],
      compatible: ['tabla', 'barras_horizontales'],
      views: {},
      pair: null,
      order: 'catalog',
      ...over.charts,
    },
    dimensions: { group: null, series: null, breakdowns: [], ...over.dimensions },
  }) as unknown as TemplateResult;
const BY_PLACE = {
  column: 'nombre',
  codeColumn: 'cve',
  label: 'Entidad',
  role: 'geographic',
} as const;

describe('which charts are offered', () => {
  const charts = {
    recommended: ['barras_horizontales'],
    compatible: ['tabla', 'barras_horizontales', 'puntos_intervalo', 'mancuernas'],
    views: { puntos_intervalo: ['own', 'total'], mancuernas: ['both'] },
  } as unknown as TemplateResult['charts'];

  it('the recommended apart, and only those that can show the base', () => {
    expect(offeredCharts({ charts }, 'own')).toEqual({
      recommended: ['barras_horizontales'],
      others: ['tabla', 'puntos_intervalo'],
    });
    expect(offeredCharts({ charts }, 'both').others).toEqual(['tabla', 'mancuernas']);
  });

  it('a chart that cannot show the base gives way to the recommended one', () => {
    expect(shownChart({ charts }, 'own', 'puntos_intervalo')).toBe('puntos_intervalo');
    expect(shownChart({ charts }, 'both', 'puntos_intervalo')).toBe('barras_horizontales');
  });
});

describe('the breakdown a chart needs', () => {
  const pair = { column: 'SEXO', codes: ['1', '3'] };
  const grouped = result({
    charts: { pair },
    dimensions: { group: BY_PLACE, series: null, breakdowns: [AREA, SEX] },
  });
  const alone = result({
    charts: { pair },
    dimensions: { group: null, series: null, breakdowns: [AREA, SEX] },
  });

  it('dumbbells show both categories whatever was chosen, and the other breakdown stays', () => {
    const chosen = {
      SEXO: { mode: 'category', code: '1' },
      AMBITO: { mode: 'category', code: 'u' },
    } as const;
    expect(chartSelections(grouped, chosen, 'mancuernas', 'own')).toEqual({
      selections: { SEXO: { mode: 'compare' }, AMBITO: { mode: 'category', code: 'u' } },
      fixed: 'SEXO',
    });
    // With both bases, the two ends are the bases.
    expect(chartSelections(grouped, chosen, 'mancuernas', 'both')).toEqual({
      selections: chosen,
      fixed: null,
    });
  });

  it('without a group the rows are the first breakdown, until another is chosen', () => {
    expect(chartSelections(alone, {}, 'barras_horizontales', 'own').selections).toEqual({
      AMBITO: { mode: 'compare' },
    });
    expect(
      chartSelections(alone, { AMBITO: { mode: 'all' } }, 'barras_horizontales', 'own').selections,
    ).toEqual({ AMBITO: { mode: 'all' } });
    expect(chartSelections(alone, {}, 'tabla', 'own').selections).toEqual({});
    expect(chartSelections(grouped, {}, 'barras_horizontales', 'own').selections).toEqual({});
  });

  it('bars of a distribution keep their categories as rows, in a panel per breakdown', () => {
    const series = { column: 'corte', codeColumn: 'corte_codigo', label: 'Edad' } as const;
    const ages = result({ dimensions: { group: null, series, breakdowns: [SEX] } });
    expect(comparedLayout(ages, 'barras_horizontales', 'own')).toBe('panels');
    expect(comparedLayout(ages, 'barras_apiladas_100', 'own')).toBe('rows');
    expect(comparedLayout(alone, 'puntos_intervalo', 'own')).toBe('rows');
    expect(comparedLayout(grouped, 'puntos_intervalo', 'own')).toBe('panels');
    expect(comparedLayout(grouped, 'mancuernas', 'own')).toBe('inside');
  });

  it('a breakdown in the place of the group keeps «Todos» as the total', () => {
    const cell = (SEXO: string | null, AMBITO: string | null, proporcion: number) =>
      row({ desagregaciones: { SEXO, AMBITO }, proporcion });
    const rows = [
      cell(null, null, 0.5),
      cell('1', null, 0.4),
      cell('3', null, 0.6),
      cell('1', 'r', 0.1),
      cell('3', 'r', 0.2),
      cell(null, 'r', 0.15),
    ];
    const both = result({
      rows,
      dimensions: { group: null, series: null, breakdowns: [SEX, AREA] },
    });
    const view = (selections: Parameters<typeof groupedByBreakdown>[1]) =>
      groupedByBreakdown(both, selections, SEX).rows.map((r) => [
        r.grupo_codigo,
        r.grupo,
        r.es_total,
        r.proporcion,
      ]);
    expect(view({})).toEqual([
      [null, 'Todos', true, 0.5],
      ['1', 'Hombre', false, 0.4],
      ['3', 'Mujer', false, 0.6],
    ]);
    expect(view({ AMBITO: { mode: 'category', code: 'r' } })).toEqual([
      ['1', 'Hombre', false, 0.1],
      ['3', 'Mujer', false, 0.2],
      [null, 'Todos', true, 0.15],
    ]);
  });
});

describe('points with their interval', () => {
  const rows = [
    row({ proporcion: 0.3, li: 0.28, ls: 0.32 }),
    place('01', 'Centro', { proporcion: 0.25, li: 0.2, ls: 0.3 }),
    place('02', 'Centro', {
      proporcion: 0.02,
      li: 0,
      ls: 0.05,
      precision: 'baja',
      motivo: 'menos de 30 registros en el denominador',
    }),
    place('03', 'Norte', {
      proporcion: null,
      num: null,
      den: null,
      precision: 'sin información',
      cv: null,
    }),
  ];
  const shares = result({ rows, dimensions: { group: BY_PLACE, series: null, breakdowns: [] } });
  const [panel] = chartPanels(shares);
  const marks = pointMarks(panel.rows, shares, 'own');

  it('the interval is the one of the server, from 0 to 100', () => {
    expect(marks.map((m) => [m.value, m.lo, m.hi])).toEqual([
      [25, 20, 30],
      [2, 0, 5],
      [null, null, null],
    ]);
    expect(panel.total?.proporcion).toBe(0.3);
    expect(marks[0].text).toBe('25.0%');
    expect(marks[0].lines).toContain('Intervalo al 90%: 20.0% a 30.0%');
  });

  it('the total goes as a point only when there is nothing else to compare', () => {
    const total = row({ proporcion: 0.3 });
    expect(chartPanels(result({ rows: [total] }))).toEqual([
      { title: null, rows: [total], total: null },
    ]);
    const one = place('01', 'Colima', { proporcion: 0.2 });
    expect(chartPanels(result({ rows: [one, total] }))).toEqual([
      { title: null, rows: [one], total },
    ]);
  });

  it('two places with the same name are two rows', () => {
    expect(marks.map((m) => m.label)).toEqual(['Centro (01)', 'Centro (02)', 'Norte']);
  });

  it('what is not drawn is said, never as 0', () => {
    expect(markNotes(marks, true)).toEqual(['No se dibuja: Norte (sin información).']);
    expect(markNotes(marks, false)[1]).toBe(
      'Con precisión baja (coeficiente de variación de 30% o más, o menos de 30 registros): Centro (02).',
    );
    const many = Array.from({ length: 7 }, (_, i) => ({ ...marks[2], name: `L${i}` }));
    expect(markNotes(many, true)[0]).toMatch(/; L4 \(sin información\) y 2 más\.$/);
  });

  it('a mean is not drawn from 0', () => {
    const means = result({
      value: { kind: 'mean', label: 'Edad promedio', unit: 'años' },
      rows: [
        place('01', 'A', { promedio: 28, li: 27, ls: 29 }),
        place('02', 'B', { promedio: 32, li: 31, ls: 37 }),
      ],
      dimensions: { group: BY_PLACE, series: null, breakdowns: [] },
    });
    const [min, max] = pointDomain(means, 'own');
    expect(min).toBeGreaterThan(20);
    expect(min).toBeLessThan(27);
    expect(max).toBeGreaterThan(37);
    expect(figureFormat(means, 'own')(28)).toBe('28.0');
  });
});

describe('dumbbells', () => {
  const dimensions = { group: BY_PLACE, series: null, breakdowns: [SEX] };
  const pair = { column: 'SEXO', codes: ['1', '3'] };

  it('the two categories of a breakdown, without the places that have only one', () => {
    const cell = (cve: string, SEXO: string | null, proporcion: number) =>
      place(cve, `L${cve}`, { desagregaciones: { SEXO }, proporcion });
    const all = result({
      charts: { pair },
      dimensions,
      rows: [cell('1', null, 0.5), cell('1', '1', 0.4), cell('1', '3', 0.6), cell('2', '1', 0.1)],
    });
    const { selections } = chartSelections(all, {}, 'mancuernas', 'own');
    const view = breakdownView(all, selections).result;
    const pairs = pairMarks(chartPanels(view)[0].rows, view, 'own');
    expect([pairs.a, pairs.b]).toEqual(['Hombre', 'Mujer']);
    expect(pairs.rows.map((r) => [r.label, r.a.value, r.b.value])).toEqual([['L1', 40, 60]]);
    expect(pairs.rows[0].a.name).toBe('L1 · Hombre');
  });

  it('the two bases of a proportion', () => {
    const rows = [place('1', 'L1', { proporcion: 0.2, proporcion_total: 0.1 })];
    const shares = result({ rows, dimensions: { ...dimensions, breakdowns: [] } });
    const pairs = pairMarks(rows, shares, 'both');
    expect([pairs.a, pairs.rows[0].a.value, pairs.b, pairs.rows[0].b.value]).toEqual([
      'Población total',
      10,
      'Universo propio',
      20,
    ]);
  });
});

describe('a gap', () => {
  const side = (nombre: string, cifra: number | null) => ({
    nombre,
    cifra,
    num: 21,
    den: 100,
    ee: 0.01,
    casos: 90,
    cv: 0.1,
    li: cifra,
    ls: cifra,
    precision: 'alta',
    motivo: '',
  });
  const gap = (a: number, b: number, half: number): GapRow =>
    ({
      a: side('Hablantes', a),
      b: side('El resto', b),
      diferencia: a - b,
      li_diferencia: a - b - half,
      ls_diferencia: a - b + half,
      cabe_en_margen: Math.abs(a - b) <= half,
      cociente: a / b,
      estado: '',
      motivo: '',
    }) as unknown as GapRow;
  const rows = [
    place('1', 'L1', { brecha: gap(0.5, 0.25, 0.1) }),
    place('2', 'L2', { brecha: gap(0.25, 0.5, 0.3) }),
  ];
  const gaps = result({
    rows,
    value: { kind: 'gap', of: 'proportion', label: 'Diferencia', unit: 'puntos' },
    dimensions: { group: BY_PLACE, series: null, breakdowns: [] },
  });

  it('its dumbbell has the two figures, and the tooltip their difference', () => {
    const pairs = pairMarks(rows, gaps, 'own');
    expect(pairs.rows.map((r) => [r.a.value, r.b.value])).toEqual([
      [50, 25],
      [25, 50],
    ]);
    expect(pairs.rows[0].a.text).toBe('50.0%');
    expect(pairs.rows[0].a.lines).toContain('21 de 100 personas');
    expect(pairs.rows[0].a.lines).toContain('Diferencia: +25.0 puntos (de +15.0 a +35.0)');
    expect(pairs.rows[1].b.lines).toContain('Cabe en el margen de error');
    expect(pairs.rows.map((r) => r.within)).toEqual([false, true]);
  });

  it('its difference goes in points, with a scale for both directions', () => {
    const marks = pointMarks(rows, gaps, 'own');
    expect(marks.map((m) => [m.value, Math.round(m.lo!), Math.round(m.hi!)])).toEqual([
      [25, 15, 35],
      [-25, -55, 5],
    ]);
    expect(figureFormat(gaps, 'own')(25)).toBe('+25.0');
    expect(differenceLimit(gaps)).toBeCloseTo(55 * 1.08);
  });
});

describe('a population pyramid', () => {
  const cell = (
    SEXO: string,
    corte_codigo: string,
    corte: string,
    num: number | null,
    den: number,
  ) => row({ desagregaciones: { SEXO }, corte_codigo, corte, num, den });
  const ages = result({
    charts: { pair: { column: 'SEXO', codes: ['1', '3'] } },
    dimensions: {
      group: null,
      series: { column: 'corte', codeColumn: 'corte_codigo', label: 'Edad' },
      breakdowns: [SEX],
    },
    rows: [
      cell('1', '0', '0 a 4 años', 30, 40),
      cell('1', '1', '5 a 9 años', null, 40),
      cell('1', '9', 'No especificado', 5, 40),
      cell('3', '0', '0 a 4 años', 20, 60),
      cell('3', '1', '5 a 9 años', 35, 60),
      cell('3', '9', 'No especificado', 5, 60),
    ],
  });

  it('each bar is a part of the people of both sides, also with an omitted count', () => {
    const { sides, ages: groups, marks, apart } = pyramidMarks(ages);
    expect(sides).toEqual(['Hombre', 'Mujer']);
    expect(groups).toEqual(['0 a 4 años', '5 a 9 años']);
    expect(marks.map((m) => [m.side, m.value])).toEqual([
      ['Hombre', 30],
      ['Hombre', null],
      ['Mujer', 20],
      ['Mujer', 35],
    ]);
    expect(apart).toEqual(['No especificado (10.0%)']);
  });
});

describe('three conditions at once', () => {
  const cell = (
    corte_codigo: string,
    corte: string,
    proporcion: number,
    num = 10,
    fila: ResultRow['fila'] = 'combinación',
  ) => row({ corte_codigo, corte, proporcion, num, fila });
  const set = result({
    rows: [
      cell('111', 'Las tres', 0.1),
      cell('100', 'Sólo A', 0.2),
      cell('010', 'Sólo B', 0, 0),
      cell('000', 'Ninguna', 0.65),
      cell('ne', 'No especificado', 0.05),
      cell('al_menos_una', 'Cumple al menos una', 0.3, 30, 'derivada'),
    ],
  });

  it('only the combinations somebody meets; nobody in any and no answer go as a note', () => {
    const { marks, apart } = combinationMarks(set);
    expect(marks.map((m) => [m.code, m.value])).toEqual([
      ['111', 10],
      ['100', 20],
    ]);
    expect(apart).toEqual(['Ninguna (65.0%)', 'No especificado (5.0%)']);
  });
});

it('the scale of both bases takes both', () => {
  const rows = [place('1', 'A', { proporcion: 0.5, proporcion_total: 0.2 })];
  const shares = result({ rows, dimensions: { group: BY_PLACE, series: null, breakdowns: [] } });
  const [min, max] = pointDomain(shares, 'both' as Base);
  expect(min).toBeLessThan(20);
  expect(max).toBeGreaterThan(50);
});
