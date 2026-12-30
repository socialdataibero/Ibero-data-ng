import { describe, expect, it } from 'vitest';
import type { Criterion, TemplateListing } from '../models/analysis-template.model';
import { choosePreset, EMPTY_RATIO, ratioColumns, ratioRequest, sameVariables } from './template-ratio';

const men = { variable: 'SEXO', valores: ['1'] };
const women = { variable: 'SEXO', valores: ['3'] };
const old = { variable: 'EDAD', rangos: [[80, null]] as [number | null, number | null][] };
const speaks = { variable: 'HLENGUA', valores: ['1'] };
const template = {
  id: 'ratio',
  inputs: ['numerator', 'denominator'].map((name) => ({ name, multiple: { min: 1, max: 3 } })),
  presets: [
    { id: 'hombres', name: 'Hombres', definition: '', numerator: [men], denominator: [women], takesCriterion: true, criterion: 'lengua' },
    { id: 'mono', name: 'Mono', definition: '', numerator: [speaks, { variable: 'HESPANOL', valores: ['3'] }], denominator: [speaks], takesCriterion: false, criterion: null },
  ],
} as unknown as TemplateListing;
const criteria: Criterion[] = [
  { id: 'lengua', label: 'Habla', sources: ['HLENGUA'], universe: null },
  { id: 'habla_y_se_considera', label: 'Ambas', sources: ['HLENGUA', 'PERTE'], universe: null },
];

describe('the choices of a ratio', () => {
  it('one with a name starts with its population; writing another keeps the one chosen', () => {
    const chosen = choosePreset(template, EMPTY_RATIO, 'hombres');
    expect(chosen).toMatchObject({ preset: 'hombres', criterion: 'lengua' });
    expect(choosePreset(template, chosen, 'mono').criterion).toBe('');
    expect(choosePreset(template, chosen, '').criterion).toBe('lengua');
  });

  it('uses the variables of both parts and of the criterion', () => {
    const chosen = { ...choosePreset(template, EMPTY_RATIO, 'hombres'), criterion: 'habla_y_se_considera' as const };
    expect(ratioColumns(template, chosen, criteria)).toEqual(['SEXO', 'HLENGUA', 'PERTE']);
    expect(ratioColumns(template, { ...EMPTY_RATIO, numerator: [old], denominator: [men] }, criteria)).toEqual(['EDAD', 'SEXO']);
  });

  it('knows when the not specified cannot change it', () => {
    expect(sameVariables(template, choosePreset(template, EMPTY_RATIO, 'hombres'))).toBe(true);
    expect(sameVariables(template, choosePreset(template, EMPTY_RATIO, 'mono'))).toBe(false);
  });

  it('asks for a name or for the two parts, never both, and waits for the missing one', () => {
    const written = { ...EMPTY_RATIO, numerator: [old], denominator: [men], name: ' Mayores ', multiplier: 1000 as const };
    expect(ratioRequest(template, written)).toEqual({ numerator: [old], denominator: [men], ratioName: 'Mayores', multiplier: 1000 });
    expect(ratioRequest(template, { ...written, denominator: [] })).toBeNull();
    expect(ratioRequest(template, choosePreset(template, written, 'hombres'))).toEqual({ preset: 'hombres', criterion: 'lengua', multiplier: 1000 });
    expect(ratioRequest(template, { ...written, preset: 'mono', criterion: 'lengua' })).toEqual({ preset: 'mono', multiplier: 1000 });
  });
});
