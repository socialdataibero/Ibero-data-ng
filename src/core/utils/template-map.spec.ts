import { describe, expect, it } from 'vitest';
import type { GapRow, ResultRow, TemplateResult } from '../models/analysis-template.model';
import {
  mapCombination,
  mapCombinations,
  mapDomain,
  mapNotes,
  stateMaps,
  withoutRow,
} from './template-map';

const row = (cve: string, nombre: string, over: Partial<ResultRow> = {}): ResultRow =>
  ({
    nombre,
    cve,
    criterio: null,
    corte: null,
    corte_codigo: null,
    grupo: null,
    grupo_codigo: null,
    fila: null,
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
    brecha: null,
    es_total: false,
    ...over,
  }) as ResultRow;
const total = (over: Partial<ResultRow>) => row('00', 'México', { es_total: true, ...over });

const result = (
  over: Partial<Omit<TemplateResult, 'dimensions'>> & {
    dimensions?: Partial<TemplateResult['dimensions']>;
  },
) =>
  ({
    source: { title: '', design: 'sample', unitPlural: 'personas' },
    value: { kind: 'proportion', label: 'Porcentaje', unit: null },
    rows: [],
    ...over,
    dimensions: { group: BY_STATE, series: null, breakdowns: [], ...over.dimensions },
  }) as unknown as TemplateResult;
const BY_STATE = {
  column: 'nombre',
  codeColumn: 'cve',
  label: 'Entidad',
  role: 'geographic',
} as const;
const CUT = { column: 'corte', codeColumn: 'corte_codigo', label: 'Entidad' } as const;

describe('which figure goes in each state', () => {
  it('by the code of the state, also without its zero, and never the total', () => {
    const [map] = stateMaps(
      result({
        rows: [
          row('1', 'Aguascalientes', { proporcion: 0.2 }),
          row('32', 'Zacatecas', { proporcion: 0.4 }),
          total({ proporcion: 0.3 }),
        ],
      }),
      'own',
    );
    expect(map.marks.map((m) => [m.code, m.name, m.value])).toEqual([
      ['01', 'Aguascalientes', 20],
      ['32', 'Zacatecas', 40],
    ]);
  });

  it('what is not a state goes as a note with its figure', () => {
    const [map] = stateMaps(
      result({
        rows: [
          row('01', 'Aguascalientes', { proporcion: 0.2 }),
          row('99', 'No especificado', { proporcion: 0.05 }),
        ],
      }),
      'own',
    );
    expect(map.apart).toEqual(['No especificado (5.0%)']);
    expect(map.marks).toHaveLength(1);
  });

  it('a map per condition of a proportion, with the base in view', () => {
    const figures = { proporcion: 0.2, proporcion_total: 0.1 };
    const maps = stateMaps(
      result({
        dimensions: { series: { column: 'criterio', codeColumn: 'criterio', label: 'Condición' } },
        rows: ['Habla', 'Se considera'].map((criterio) =>
          row('01', 'Aguascalientes', { criterio, ...figures }),
        ),
      }),
      'total',
    );
    expect(maps.map((m) => [m.title, m.marks[0].value])).toEqual([
      ['Habla', 10],
      ['Se considera', 10],
    ]);
  });

  it('in a distribution the states are the categories, and there is no group', () => {
    const [map] = stateMaps(
      result({
        dimensions: { group: null, series: CUT },
        rows: [
          total({ corte_codigo: '09', corte: 'Ciudad de México', proporcion: 0.25 }),
          total({ corte_codigo: '15', corte: 'México', proporcion: 0.5 }),
        ],
      }),
      'own',
    );
    expect(map.marks.map((m) => [m.code, m.name, m.value])).toEqual([
      ['09', 'Ciudad de México', 25],
      ['15', 'México', 50],
    ]);
  });

  it('the combinations, one at a time: «Cumple todas» unless another is chosen', () => {
    const combined = result({
      dimensions: { series: { ...CUT, conditions: ['Habla', 'Se considera'] } },
      rows: [
        ['10', 'Sólo habla', 0.1],
        ['todas', 'Cumple todas', 0.4],
      ].map(([corte_codigo, corte, proporcion]) =>
        row('01', 'Aguascalientes', { corte_codigo, corte, proporcion } as Partial<ResultRow>),
      ),
    });
    expect(mapCombinations(combined)).toEqual([
      { code: '10', label: 'Sólo habla' },
      { code: 'todas', label: 'Cumple todas' },
    ]);
    expect(stateMaps(combined, 'own').map((m) => [m.title, m.marks[0].value])).toEqual([
      ['Cumple todas', 40],
    ]);
    expect(stateMaps(combined, 'own', '10').map((m) => [m.title, m.marks[0].value])).toEqual([
      ['Sólo habla', 10],
    ]);
    // With other conditions, the one chosen before may not exist.
    expect([mapCombination(combined, '10'), mapCombination(combined, '110')]).toEqual([
      '10',
      'todas',
    ]);
    expect(mapCombinations(result({}))).toEqual([]);
  });
});

describe('the scale of the colors', () => {
  const states = (kind: 'proportion' | 'mean', values: number[]) =>
    result({
      value: { kind, label: '', unit: null },
      rows: [
        ...values.map((v, i) =>
          row(`0${i + 1}`, `E${i}`, { [kind === 'mean' ? 'promedio' : 'proporcion']: v }),
        ),
        total({ [kind === 'mean' ? 'promedio' : 'proporcion']: 99 }),
      ],
    });

  it('a percentage starts at 0; a mean, near its lowest figure', () => {
    expect(mapDomain(states('proportion', [0.008, 0.089]), 'own')).toEqual([0, 10]);
    expect(mapDomain(states('mean', [28.2, 37.1]), 'own')).toEqual([28, 38]);
  });

  it('with one figure or none it is still a scale', () => {
    expect(mapDomain(states('mean', [30]), 'own')).toEqual([0, 30]);
    expect(mapDomain(states('proportion', []), 'own')).toEqual([0, 1]);
  });

  it('a gap goes the same to both sides of 0, and knows what is within its margin', () => {
    const side = { nombre: 'A', num: 1, den: 2, casos: 50, cifra: 0.5, motivo: '' };
    const gap = (diferencia: number, cabe_en_margen: boolean) =>
      ({
        diferencia,
        cabe_en_margen,
        motivo: '',
        cociente: null,
        a: side,
        b: side,
      }) as unknown as GapRow;
    const gaps = result({
      value: { kind: 'gap', of: 'proportion', label: 'Diferencia', unit: null },
      rows: [
        row('01', 'A', { brecha: gap(-0.172, false) }),
        row('02', 'B', { brecha: gap(0.01, true) }),
      ],
    });
    const [low, high] = mapDomain(gaps, 'own');
    expect(low).toBe(-high);
    expect(high).toBeGreaterThanOrEqual(17.2);
    expect(stateMaps(gaps, 'own')[0].marks.map((m) => m.within)).toEqual([false, true]);
  });
});

it('a state without a figure is named, whether it was omitted or has no records', () => {
  const all = Array.from({ length: 31 }, (_, i) =>
    row(String(i + 1).padStart(2, '0'), `E${i + 1}`, { proporcion: 0.2 }),
  );
  all[4] = row('05', 'E5', { precision: 'baja' });
  all[5] = row('06', 'E6', { proporcion: 0.2, precision: 'baja' });
  all[6] = row('07', 'E7');
  const [map] = stateMaps(result({ rows: all }), 'own');
  const [missing, low] = mapNotes(map);
  expect(missing).toMatch(/^Sin dato: E5 \(omitida\); E7; Zacatecas \(sin registros\)\.$/);
  expect(low).toMatch(/^Con precisión baja .+: E6\.$/);
  expect(withoutRow('32')).toMatchObject({ name: 'Zacatecas', text: 'Sin dato', value: null });
});
