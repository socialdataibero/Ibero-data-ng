import { describe, expect, it } from 'vitest';
import type { Criterion, TemplateListing } from '../models/analysis-template.model';
import {
  chooseSide,
  chooseSource,
  defaultGap,
  gapCategories,
  gapColumns,
  gapMode,
  gapRequest,
  gapTakesMissing,
  usedElsewhere,
  type GapChoices,
} from './template-gap';

const categories = (...labels: string[]) => labels.map((label, i) => ({ code: String(i + 1), label }));
const variable = (column: string, hasMissingCodes = false, ...labels: string[]) => ({
  column, label: column, role: 'category', universe: null, unit: null, hasMissingCodes, categories: categories(...labels),
});
const template = {
  id: 'gap',
  gaps: [
    {
      id: 'analfabetismo_lengua', name: 'Analfabetismo', definition: '', mode: 'pair', measure: null, criterion: null,
      conditions: [{ variable: 'ALFABET', valores: ['2'] }], compare: { criterion: 'lengua' }, columns: ['ALFABET', 'HLI'],
    },
    {
      id: 'hablantes_entidad', name: 'Hablantes', definition: '', mode: 'reference', measure: null, criterion: null,
      conditions: ['HLI'], compare: null, columns: ['HLI'],
    },
  ],
  inputs: [
    {
      name: 'conditions', options: [{ column: 'HLI', label: 'HLI', hasMissingCodes: true }],
      variables: [variable('HLI', true, 'Sí', 'No'), variable('ALFABET', false, 'Sí', 'No')],
    },
    { name: 'measure', options: [{ column: 'EDAD', label: 'Edad', hasMissingCodes: true }] },
    {
      name: 'compare', options: [],
      variables: [variable('HLI', true, 'Sí', 'No'), variable('SEXO', false, 'Hombre', 'Mujer'), variable('EDAD__grupos', false, '0-14', '15-64', '65+')],
    },
    { name: 'group', options: [{ column: 'ENT', label: 'Entidad', hasMissingCodes: false }, { column: 'NIVEL', label: 'Nivel', hasMissingCodes: true }] },
  ],
} as unknown as TemplateListing;
const criteria = [{ id: 'lengua', label: 'Hablantes', sources: ['HLI'] }] as unknown as Criterion[];
const originOf = (column: string) => column.split('__')[0];
const start = defaultGap(template, criteria, originOf);
const own = (over: Partial<GapChoices> = {}): GapChoices => ({ ...start, preset: '', ...over });

describe('what a gap starts with', () => {
  it('the first with a name, and its own parts with no variable twice', () => {
    expect(start).toMatchObject({ preset: 'analfabetismo_lengua', conditions: ['HLI'], measure: 'EDAD', source: 'variable:SEXO', a: '1', b: '2' });
    expect(gapRequest(template, start, '')).toEqual({ preset: 'analfabetismo_lengua' });
  });

  it('an edition with none with a name can still write its own', () => {
    const plain = { ...template, gaps: [] };
    expect(gapRequest(plain, defaultGap(plain, []), '')).toEqual({
      conditions: ['HLI'], mode: 'pair', compare: { variable: 'SEXO', a: '1', b: '2' },
    });
  });
});

describe('the two groups', () => {
  it('another source starts with its first two', () => {
    expect(chooseSource(own(), 'criterion:lengua', template, criteria)).toMatchObject({ a: 'si', b: 'no' });
    expect(gapCategories(template, 'criterion:lengua', criteria).map((c) => c.label)).toEqual(['Hablantes', 'El resto']);
    expect(chooseSource(own(), '', template, criteria)).toMatchObject({ source: '', a: '', b: '' });
  });

  it('are never the same: choosing the other side turns them over', () => {
    expect(chooseSide(own({ a: '1', b: '2' }), 'a', '2')).toMatchObject({ a: '2', b: '1' });
    expect(chooseSide(own({ source: 'variable:EDAD__grupos', a: '1', b: '2' }), 'b', '3')).toMatchObject({ a: '1', b: '3' });
  });
});

describe('a variable in two parts', () => {
  it('is found through its criterion and its age groups', () => {
    expect(usedElsewhere(own(), 'groups', ['HLI'], criteria, originOf)).toBe(true);
    expect(usedElsewhere(own(), 'population', ['HLI'], criteria, originOf)).toBe(true);
    expect(usedElsewhere(own({ of: 'mean' }), 'groups', ['EDAD__grupos'], criteria, originOf)).toBe(true);
    // The condition of a gap of a mean is not used.
    expect(usedElsewhere(own({ of: 'mean' }), 'groups', ['HLI'], criteria, originOf)).toBe(false);
  });

  it('none of those of the gap can also split it', () => {
    expect(gapColumns(template, start, criteria)).toEqual(['ALFABET', 'HLI']);
    expect(gapColumns(template, own({ of: 'mean', criterion: 'lengua' }), criteria)).toEqual(['EDAD', 'SEXO', 'HLI']);
  });
});

describe('the request', () => {
  it('a mean, in a population', () => {
    expect(gapRequest(template, own({ of: 'mean', criterion: 'lengua' }), '')).toEqual({
      measure: 'EDAD', mode: 'pair', compare: { variable: 'SEXO', a: '1', b: '2' }, criterion: 'lengua',
    });
  });

  it('against the total it needs a group and has no comparison', () => {
    const reference = own({ mode: 'reference' });
    expect(gapRequest(template, reference, '')).toBeNull();
    expect(gapRequest(template, reference, 'ENT')).toEqual({ conditions: ['HLI'], mode: 'reference' });
    const named = { ...start, preset: 'hablantes_entidad' };
    expect(gapMode(template, named)).toBe('reference');
    expect(gapRequest(template, named, '')).toBeNull();
  });

  it('is not made while something is missing', () => {
    expect(gapRequest(template, own({ conditions: [] }), '')).toBeNull();
    expect(gapRequest(template, own({ source: '', a: '', b: '' }), '')).toBeNull();
    expect(gapRequest(template, own({ of: 'mean', measure: '' }), '')).toBeNull();
  });
});

describe('«no especificados»', () => {
  it('count only in the condition and, against the total, in the group', () => {
    expect(gapTakesMissing(template, start, '')).toBe(false);
    expect(gapTakesMissing(template, own(), '')).toBe(true);
    expect(gapTakesMissing(template, own({ of: 'mean' }), 'NIVEL')).toBe(false);
    expect(gapTakesMissing(template, own({ of: 'mean', mode: 'reference' }), 'NIVEL')).toBe(true);
  });
});
