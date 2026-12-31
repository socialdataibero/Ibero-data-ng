import { describe, expect, it } from 'vitest';
import type { Criterion, InputOption, TemplateListing } from '../models/analysis-template.model';
import {
  chooseCombinedPopulation,
  combinationColumns,
  combinationRequest,
  defaultCombination,
  EMPTY_COMBINATION,
  nameCombined,
  toggleCombined,
} from './template-combinations';

const option = (column: string, label: string) =>
  ({ column, label: column, role: 'dichotomous', yes: { code: '1', label } }) as unknown as InputOption;
const speaks = option('HLENGUA', 'Habla lengua indígena');
const belongs = option('PERTE', 'Se considera indígena');
const afro = option('AFRODES', 'Se considera afrodescendiente');
const yes = (o: InputOption, etiqueta = o.yes!.label) => ({ variable: o.column, valores: ['1'], etiqueta });
const template = {
  id: 'combinations',
  inputs: [{ name: 'conditions', multiple: { min: 2, max: 4 }, options: [speaks, belongs, afro] }],
  combinations: [
    { id: 'entre_hablantes', name: '', definition: '', conditions: [yes(belongs), yes(afro)], criterion: 'lengua' },
  ],
} as unknown as TemplateListing;
const criteria: Criterion[] = [{ id: 'lengua', label: 'Habla', sources: ['HLENGUA'], universe: null }];

describe('the choices of the combinations', () => {
  it('starts with a set with a name, or with two conditions when the edition has none', () => {
    expect(combinationRequest(template, defaultCombination(template))).toEqual({ preset: 'entre_hablantes' });
    const none = { ...template, combinations: [] };
    expect(combinationRequest(none, defaultCombination(none))).toEqual({ conditions: [yes(speaks), yes(belongs)] });
  });

  it('keeps the order in which the conditions are chosen, and asks for two', () => {
    const one = toggleCombined(EMPTY_COMBINATION, afro);
    expect(combinationRequest(template, one)).toBeNull();
    const two = toggleCombined(one, speaks);
    expect(combinationRequest(template, two)).toEqual({ conditions: [yes(afro), yes(speaks)] });
    expect(toggleCombined(two, afro).conditions).toEqual([yes(speaks)]);
  });

  it('an empty short name goes back to that of the variable', () => {
    const named = nameCombined(toggleCombined(EMPTY_COMBINATION, speaks), speaks, ' habla ');
    expect(named.conditions).toEqual([yes(speaks, 'habla')]);
    expect(nameCombined(named, speaks, ' ').conditions).toEqual([yes(speaks)]);
  });

  it('a population takes its variables away from the conditions and from the breakdowns', () => {
    const all = [speaks, belongs, afro].reduce(toggleCombined, EMPTY_COMBINATION);
    const inside = chooseCombinedPopulation(all, 'lengua', criteria);
    expect(combinationRequest(template, inside)).toEqual({ conditions: [yes(belongs), yes(afro)], criterion: 'lengua' });
    expect(combinationColumns(template, inside, criteria)).toEqual(['PERTE', 'AFRODES', 'HLENGUA']);
    expect(combinationColumns(template, defaultCombination(template), criteria)).toEqual(['PERTE', 'AFRODES', 'HLENGUA']);
  });
});
