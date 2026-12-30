import { describe, expect, it } from 'vitest';
import type { ConditionVariable } from '../models/analysis-template.model';
import { conditionKey, conditionLabel, readRanges } from './template-conditions';

const base = { universe: null, hasMissingCodes: false };
const variables: ConditionVariable[] = [
  { ...base, column: 'EDAD', label: 'Edad', role: 'measure', unit: 'años', categories: [] },
  {
    ...base, column: 'ESC', label: 'Escolaridad', role: 'ordinal', unit: null,
    categories: [{ code: '3', label: 'Media superior' }, { code: '4', label: 'Superior' }],
  },
];

describe('conditions of a proportion', () => {
  it('writes the label as the server does', () => {
    expect(conditionLabel({ variable: 'EDAD', rangos: [[65, null], [0, 14]] }, variables)).toBe(
      'Edad: de 0 a 14 años o de 65 años y más',
    );
    expect(conditionLabel({ variable: 'EDAD', rangos: [[null, 5], [18, 18]] }, variables)).toBe('Edad: hasta 5 años o 18 años');
    expect(conditionLabel({ variable: 'ESC', valores: ['4', '3'] }, variables)).toBe('Escolaridad: Media superior o Superior');
    expect(conditionLabel({ variable: 'ESC', valores: ['4'], etiqueta: 'Con carrera' }, variables)).toBe('Con carrera');
  });

  it('the same choice is the same condition in any order and with any name', () => {
    expect(conditionKey({ variable: 'ESC', valores: ['4', '3'], etiqueta: 'x' })).toBe(conditionKey({ variable: 'ESC', valores: ['3', '4'] }));
    expect(conditionKey({ variable: 'EDAD', rangos: [[0, 14]] })).not.toBe(conditionKey({ variable: 'EDAD', rangos: [[0, 15]] }));
  });

  it('reads the typed ranges, an empty box as no limit, and says what is wrong', () => {
    expect(readRanges([{ from: '60', to: '' }, { from: '', to: '' }, { from: '0', to: '14' }])).toEqual({ ranges: [[60, null], [0, 14]] });
    expect(readRanges([{ from: '', to: ' ' }])).toHaveProperty('error');
    expect(readRanges([{ from: '1.5', to: '' }])).toHaveProperty('error');
    expect(readRanges([{ from: '20', to: '10' }])).toHaveProperty('error');
  });
});
