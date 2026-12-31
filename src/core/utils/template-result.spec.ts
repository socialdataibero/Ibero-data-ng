import { describe, expect, it } from 'vitest';
import type { ResultRow, TemplateResult } from '../models/analysis-template.model';
import { countFigure, emptyText, formatCount, formatQuotient, formatSide, formatValue, gapLines, intervalText, lowPrecisionSummary, precisionDetail, precisionSymbol, precisionText, resultCsvRows, rowCases, rowFigure, valueDomain } from './template-result';

const row: ResultRow = {
  fuente: 'Censo', edicion: 2020, indicador: 'Habla lengua', criterio: null, nivel: 'nacional',
  cve: '00', nombre: 'Todo el país', grupo_codigo: null, grupo: null, corte_codigo: null, corte: null,
  desagregaciones: {}, num: 316, den: 552, den_total: 864, ee: 0.064, ee_total: 0.046, ee_num: 54.5,
  casos: 56, casos_total: 98, casos_num: 37,
  proporcion: 0.572464, promedio: null, razon: null, cv: 0.11, li: 0.467, ls: 0.678, precision: 'alta', motivo: '',
  proporcion_total: 0.365741, cv_total: 0.13, li_total: 0.29, ls_total: 0.44, precision_total: 'alta', motivo_total: '',
  cv_num: 0.17, li_num: 226.3, ls_num: 405.7, precision_num: 'moderada', motivo_num: '', es_total: true,
};

describe('figures as the server sends them', () => {
  it('each base and the count have their own interval and precision', () => {
    expect(rowFigure(row, 'own')).toMatchObject({ value: 0.572464, lo: 0.467, precision: 'alta' });
    expect(rowFigure(row, 'total')).toMatchObject({ value: 0.365741, lo: 0.29 });
    expect(countFigure(row)).toMatchObject({ value: 316, precision: 'moderada' });
    expect(rowFigure({ ...row, proporcion: null, promedio: 4.5 }, 'own').value).toBe(4.5);
  });

  it('an empty figure says why, never 0', () => {
    const empty = { ...row, num: null, proporcion: null };
    expect(emptyText(rowFigure({ ...empty, precision: 'sin información' }, 'own'))).toBe('Sin información');
    expect(emptyText(rowFigure({ ...empty, precision: 'sin dato' }, 'own'))).toBe('Sin dato');
    expect(formatCount(null)).toBe('—');
  });

  it('writes the interval only where it has a width', () => {
    expect(intervalText(countFigure(row), formatCount)).toBe('226 a 406');
    expect(intervalText({ ...countFigure(row), lo: 5, hi: 5 }, formatCount)).toBeNull();
    expect(intervalText({ ...countFigure(row), lo: null, hi: null }, formatCount)).toBeNull();
  });

  it('a state is not called a precision', () => {
    expect([precisionText('baja'), precisionText('sin error de muestreo')]).toEqual(['precisión baja', 'sin error de muestreo']);
  });
});

describe('figures omitted for their low precision', () => {
  const omitted: ResultRow = {
    ...row, proporcion: null, num: null, precision: 'baja', motivo: 'coeficiente de variación de 30% o más', precision_num: 'baja',
  };

  it('say so, and how many were in view', () => {
    expect(emptyText(rowFigure(omitted, 'own'))).toBe('Omitida');
    expect(emptyText(countFigure(omitted))).toBe('Omitida');
    expect(lowPrecisionSummary([row, omitted], 'own')).toBe(
      'Se omitieron por su precisión baja 1 de 2 cifras y 1 de 2 conteos; la tabla indica cuáles y por qué.',
    );
    expect(lowPrecisionSummary([row, row], 'own')).toBeNull();
  });

  it('the sum of a mean is empty for the reason of the mean', () => {
    const mean = { ...omitted, precision_num: null, motivo_num: null };
    expect(emptyText(countFigure(mean))).toBe('Omitida');
    expect(lowPrecisionSummary([mean], 'own')).toBe('Se omitieron por su precisión baja 1 de 1 cifras; la tabla indica cuáles y por qué.');
  });
});

describe('precision at a glance', () => {
  it('has one symbol per level and a dash for what is not a level', () => {
    expect((['alta', 'moderada', 'baja'] as const).map(precisionSymbol)).toEqual(['full', 'half', 'hollow']);
    for (const state of ['no definida', 'sin dato', 'sin información', 'sin error de muestreo', 'diseño no declarado'] as const)
      expect(precisionSymbol(state)).toBe('dash');
  });

  it('gives the coefficient, the records and the reason on demand', () => {
    expect(precisionDetail(rowFigure(row, 'own'), 56)).toEqual(['Precisión alta', 'Coeficiente de variación: 11.0%', 'Registros: 56']);
    const low = { ...rowFigure(row, 'own'), cv: null, precision: 'baja' as const, motivo: 'menos de 30 registros en el denominador' };
    expect(precisionDetail(low, 20)).toEqual(['Precisión baja', 'Registros: 20', 'Motivo: menos de 30 registros en el denominador']);
    expect(precisionDetail({ ...low, precision: null }, 20)).toEqual([]);
  });

  it('says how many of the figures shown are low, and the counts only when some are', () => {
    const low: ResultRow = { ...row, precision: 'baja' };
    const none: ResultRow = { ...row, num: null, proporcion: null, precision: 'sin información', precision_num: 'sin información' };
    expect(lowPrecisionSummary([row, row], 'own')).toBeNull();
    expect(lowPrecisionSummary([low, low, row, row, none], 'own')).toBe('2 de 4 cifras con precisión baja');
    expect(lowPrecisionSummary([low, low, row, row], 'total')).toBeNull();
    expect(lowPrecisionSummary([low, row], 'both')).toBe('1 de 4 cifras con precisión baja');
    expect(lowPrecisionSummary([row, { ...row, precision_num: 'baja' }], 'own')).toBe('0 de 2 cifras con precisión baja, y 1 de 2 conteos');
  });
});

describe('records behind a figure', () => {
  it('are those of the base shown', () => {
    expect([rowCases(row, 'own'), rowCases(row, 'total')]).toEqual([56, 98]);
  });

  it('go in the CSV with the error of the count', () => {
    const [, header, cells] = resultCsvRows({
      rows: [row],
      dimensions: { breakdowns: [] },
      texts: { title: '', note: '' },
      source: { title: '' },
    } as unknown as TemplateResult);
    const at = (column: string) => cells[header.indexOf(column)];
    expect(['ee_num', 'casos', 'casos_total', 'casos_num'].map(at)).toEqual(['54.5', '56', '98', '37']);
  });
});

describe('a gap', () => {
  const side = (nombre: string, cifra: number, precision: 'alta' | 'baja') => ({
    nombre, num: 10, den: 100, ee: 0.01, casos: 40, cifra, cv: 0.1, li: cifra - 0.02, ls: cifra + 0.02, precision, motivo: '',
  });
  const gap = (a: number, b: number, half: number): ResultRow => ({
    ...row, num: null, den: null, casos: null, proporcion: null, precision: null, motivo: null,
    brecha: {
      a: side('Mujer', a, 'baja'), b: side('Hombre', b, 'alta'),
      diferencia: a - b, ee_diferencia: half / 1.645, li_diferencia: a - b - half, ls_diferencia: a - b + half,
      cabe_en_margen: Math.abs(a - b) <= half, cociente: a / b, ee_log_cociente: 0.1, li_cociente: 0.5, ls_cociente: 2, estado: '', motivo: '',
    },
  });
  const result = (of: 'proportion' | 'mean', unit: string | null, rows: ResultRow[] = []) =>
    ({ value: { kind: 'gap', of, label: 'Diferencia', unit }, bases: null, rows, dimensions: { group: null, breakdowns: [] }, texts: {} }) as unknown as TemplateResult;
  const points = result('proportion', 'puntos');

  it('is written with its sign, in points or in the unit of the mean', () => {
    expect(formatValue(0.17304, points)).toBe('+17.3 puntos');
    expect(formatValue(-3.72, result('mean', 'grados'))).toBe('-3.7 grados');
    expect([formatSide(0.2096, points), formatSide(6.21, result('mean', 'grados'))]).toEqual(['21.0%', '6.2 grados']);
    expect([formatQuotient(5.74), formatQuotient(0.63), formatQuotient(1.04), formatQuotient(null)]).toEqual(['5.7 veces', '0.63 veces', '1.04 veces', '—']);
  });

  it('says both figures, the quotient and the margin', () => {
    expect(gapLines(gap(0.12, 0.1, 0.05).brecha!, points)).toEqual(['Mujer: 12.0%*', 'Hombre: 10.0%', '1.20 veces', 'Cabe en el margen de error']);
    expect(gapLines(gap(0.3, 0.1, 0.05).brecha!, points)).toHaveLength(3);
  });

  it('counts the precision of its two figures, not of the difference', () => {
    expect(rowFigure(gap(0.3, 0.1, 0.05), 'own').precision).toBeNull();
    expect(lowPrecisionSummary([gap(0.3, 0.1, 0.05)], 'own')).toBe('1 de 2 cifras con precisión baja');
  });

  it('its axis always has the 0, also when every difference is negative', () => {
    const [lo, hi] = valueDomain(result('proportion', 'puntos', [gap(0.1, 0.4, 0.05)]), 'own', true);
    expect(lo).toBeLessThan(-0.35);
    expect(hi).toBe(0);
  });

  it('goes whole to the CSV', () => {
    const [, head, first] = resultCsvRows({
      ...result('proportion', 'puntos', [gap(0.12, 0.1, 0.05)]),
      texts: { title: 'Brecha', subtitle: '', missing: '', method: '' }, source: { title: 'Censo' },
    } as unknown as TemplateResult);
    const at = (name: string) => first[head.indexOf(name)];
    expect(head).toHaveLength(new Set(head).size);
    expect([at('compara_a'), at('cifra_a'), at('casos_b'), at('cabe_en_margen')].map(String)).toEqual(['Mujer', '0.12', '40', 'sí']);
  });
});
