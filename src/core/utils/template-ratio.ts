import type {
  ConditionInput,
  Criterion,
  CriterionId,
  Multiplier,
  RatioPreset,
  TemplateListing,
  TemplateRequest,
} from '../models/analysis-template.model';
import { conditionColumn } from './template-conditions';

/** What is chosen in a ratio: one with a name (`preset`) or, without it, the two parts written here. */
export interface RatioChoices {
  preset: string;
  numerator: ConditionInput[];
  denominator: ConditionInput[];
  name: string;
  /** `''`: everyone. */
  criterion: CriterionId | '';
  multiplier: Multiplier;
}

export const EMPTY_RATIO: RatioChoices = {
  preset: '',
  numerator: [],
  denominator: [],
  name: '',
  criterion: '',
  multiplier: 100,
};

export const chosenPreset = (template: TemplateListing | null, ratio: RatioChoices): RatioPreset | null =>
  template?.presets?.find((p) => p.id === ratio.preset) ?? null;

/** Another ratio starts with its own population: the criterion it asks for, or everyone. */
export function choosePreset(template: TemplateListing, ratio: RatioChoices, id: string): RatioChoices {
  const preset = template.presets?.find((p) => p.id === id);
  return { ...ratio, preset: id, criterion: preset ? (preset.criterion ?? '') : ratio.criterion };
}

/** The two parts in use, those of the ratio with a name or the ones written. */
export function ratioParts(template: TemplateListing | null, ratio: RatioChoices) {
  const { numerator, denominator } = chosenPreset(template, ratio) ?? ratio;
  return { numerator, denominator };
}

const unique = (conditions: ConditionInput[]) => [...new Set(conditions.map(conditionColumn))];

/** Every variable a ratio uses, those of its criterion too: none can also split the result. */
export function ratioColumns(template: TemplateListing | null, ratio: RatioChoices, criteria: Criterion[]): string[] {
  const { numerator, denominator } = ratioParts(template, ratio);
  const sources = criteria.find((c) => c.id === ratio.criterion)?.sources ?? [];
  return [...new Set([...unique([...numerator, ...denominator]), ...sources])];
}

/** With the same variables in both parts, a «No especificado» meets neither and the choice changes nothing. */
export function sameVariables(template: TemplateListing | null, ratio: RatioChoices): boolean {
  const { numerator, denominator } = ratioParts(template, ratio);
  const [above, below] = [unique(numerator), unique(denominator)];
  return above.length === below.length && above.every((c) => below.includes(c));
}

/** The ratio as the request takes it, or `null` while something is missing. */
export function ratioRequest(template: TemplateListing, ratio: RatioChoices): Partial<TemplateRequest> | null {
  const preset = chosenPreset(template, ratio);
  const shared = {
    ...(ratio.criterion && (!preset || preset.takesCriterion) ? { criterion: ratio.criterion } : {}),
    multiplier: ratio.multiplier,
  };
  if (preset) return { ...shared, preset: preset.id };
  const { numerator, denominator } = ratio;
  const fits = (name: 'numerator' | 'denominator') => {
    const limits = template.inputs.find((i) => i.name === name)?.multiple;
    return ratio[name].length >= (limits?.min ?? 1) && ratio[name].length <= (limits?.max ?? 3);
  };
  if (!fits('numerator') || !fits('denominator')) return null;
  const name = ratio.name.trim();
  return { ...shared, numerator, denominator, ...(name ? { ratioName: name } : {}) };
}
