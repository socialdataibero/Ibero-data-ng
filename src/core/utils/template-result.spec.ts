import { describe, expect, it } from 'vitest';
import type { ResultRow, TemplateResult } from '../models/analysis-template.model';
import { resultCsvRows, rowCases } from './template-result';

const row: ResultRow = {
  fuente: 'Censo', edicion: 2020, indicador: 'Habla lengua', criterio: null, nivel: 'nacional',
  cve: '00', nombre: 'Todo el país', grupo_codigo: null, grupo: null, corte_codigo: null, corte: null,
  desagregaciones: {}, num: 316, den: 552, den_total: 864, ee: 0.064, ee_total: 0.046, ee_num: 54.5,
  casos: 56, casos_total: 98, casos_num: 37, es_total: true,
};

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
