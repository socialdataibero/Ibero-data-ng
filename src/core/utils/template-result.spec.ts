import { describe, expect, it } from 'vitest';
import type { ResultRow, TemplateResult } from '../models/analysis-template.model';
import { countFigure, emptyText, formatCount, intervalText, precisionText, resultCsvRows, rowCases, rowFigure } from './template-result';

const row: ResultRow = {
  fuente: 'Censo', edicion: 2020, indicador: 'Habla lengua', criterio: null, nivel: 'nacional',
  cve: '00', nombre: 'Todo el país', grupo_codigo: null, grupo: null, corte_codigo: null, corte: null,
  desagregaciones: {}, num: 316, den: 552, den_total: 864, ee: 0.064, ee_total: 0.046, ee_num: 54.5,
  casos: 56, casos_total: 98, casos_num: 37,
  proporcion: 0.572464, promedio: null, cv: 0.11, li: 0.467, ls: 0.678, precision: 'alta', motivo: '',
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
