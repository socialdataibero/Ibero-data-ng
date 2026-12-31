import type {
  ConditionInput,
  CombinationPreset,
  Criterion,
  CriterionId,
  InputOption,
  TemplateListing,
  TemplateRequest,
} from '../models/analysis-template.model';
import { conditionColumn } from './template-conditions';

/** What is crossed in the combinations: a set with a name (`preset`) or, without it, the conditions chosen here. */
export interface CombinationChoices {
  preset: string;
  conditions: ConditionInput[];
  /** `''`: everyone. */
  criterion: CriterionId | '';
}

export const EMPTY_COMBINATION: CombinationChoices = { preset: '', conditions: [], criterion: '' };

export const chosenCombination = (
  template: TemplateListing | null,
  choices: CombinationChoices,
): CombinationPreset | null => template?.combinations?.find((p) => p.id === choices.preset) ?? null;

const conditionsInput = (template: TemplateListing | null) => template?.inputs.find((i) => i.name === 'conditions');

/** The «sí» of a variable, named as the server does. */
const yesOf = ({ column, yes }: InputOption): ConditionInput =>
  yes ? { variable: column, valores: [yes.code], etiqueta: yes.label } : column;

/** A set with a name if the edition has one; else its first two yes/no variables. */
export function defaultCombination(template: TemplateListing): CombinationChoices {
  return {
    ...EMPTY_COMBINATION,
    preset: template.combinations?.[0]?.id ?? '',
    conditions: (conditionsInput(template)?.options ?? []).slice(0, 2).map(yesOf),
  };
}

const sourcesOf = (criteria: Criterion[], id: CriterionId | '' | null) =>
  criteria.find((c) => c.id === id)?.sources ?? [];

/** Adds the variable at the end (the order names the combinations) or takes it away. */
export function toggleCombined(choices: CombinationChoices, option: InputOption): CombinationChoices {
  const without = choices.conditions.filter((c) => conditionColumn(c) !== option.column);
  return {
    ...choices,
    conditions: without.length < choices.conditions.length ? without : [...choices.conditions, yesOf(option)],
  };
}

/** Another short name for a condition; empty goes back to that of the variable. */
export function nameCombined(choices: CombinationChoices, option: InputOption, name: string): CombinationChoices {
  const etiqueta = name.trim();
  const conditions = choices.conditions.map((c) => {
    if (conditionColumn(c) !== option.column) return c;
    const original = yesOf(option);
    return etiqueta && typeof original === 'object' ? { ...original, etiqueta } : original;
  });
  return { ...choices, conditions };
}

/** The variables that define a population cannot also be crossed inside it. */
export function chooseCombinedPopulation(
  choices: CombinationChoices,
  criterion: CriterionId | '',
  criteria: Criterion[],
): CombinationChoices {
  const sources = sourcesOf(criteria, criterion);
  return { ...choices, criterion, conditions: choices.conditions.filter((c) => !sources.includes(conditionColumn(c))) };
}

/** The variables that are crossed, without those of the population. */
export function combinedColumns(template: TemplateListing | null, choices: CombinationChoices): string[] {
  return (chosenCombination(template, choices) ?? choices).conditions.map(conditionColumn);
}

/** Every variable the combinations use: none can also split the result. */
export function combinationColumns(
  template: TemplateListing | null,
  choices: CombinationChoices,
  criteria: Criterion[],
): string[] {
  const { criterion } = chosenCombination(template, choices) ?? choices;
  return [...new Set([...combinedColumns(template, choices), ...sourcesOf(criteria, criterion)])];
}

/** The combinations as the request takes them, or `null` while conditions are missing. */
export function combinationRequest(
  template: TemplateListing,
  choices: CombinationChoices,
): Partial<TemplateRequest> | null {
  const preset = chosenCombination(template, choices);
  if (preset) return { preset: preset.id };
  const { min, max } = conditionsInput(template)?.multiple ?? { min: 2, max: 4 };
  if (choices.conditions.length < min || choices.conditions.length > max) return null;
  return { conditions: choices.conditions, ...(choices.criterion ? { criterion: choices.criterion } : {}) };
}
