import type {
  ConditionInput,
  ConditionRange,
  ConditionVariable,
  TemplateListing,
} from '../models/analysis-template.model';

/** Conditions of a proportion: a yes/no variable by its name, or a variable with values or ranges. */

/** One range as it is typed; an empty box is «no limit». */
export interface RangeDraft {
  from: string;
  to: string;
}

export const conditionColumn = (condition: ConditionInput) =>
  typeof condition === 'string' ? condition : condition.variable;

/** The variables a condition can be written with, in the file's order. */
export function conditionVariables(template: TemplateListing | null): ConditionVariable[] {
  return template?.inputs.find((i) => i.name === 'conditions')?.variables ?? [];
}

/** The same for two conditions that count the same records, whatever they are called. */
export function conditionKey(condition: ConditionInput): string {
  if (typeof condition === 'string') return condition;
  const { variable, valores, rangos } = condition;
  return JSON.stringify([variable, valores ? [...valores].sort() : null, rangos ? sortRanges(rangos) : null]);
}

const sortRanges = (ranges: ConditionRange[]) =>
  [...ranges].sort((a, b) => (a[0] ?? -Infinity) - (b[0] ?? -Infinity) || (a[1] ?? Infinity) - (b[1] ?? Infinity));

function rangeText([from, to]: ConditionRange, unit: string | null): string {
  const units = unit ? ` ${unit}` : '';
  if (to === null) return `de ${from}${units} y más`;
  if (from === null) return `hasta ${to}${units}`;
  return from === to ? `${from}${units}` : `de ${from} a ${to}${units}`;
}

/** What the server calls it (`conditions.ts`): its name or, without one, the variable and the choice. */
export function conditionLabel(condition: ConditionInput, variables: ConditionVariable[]): string {
  const variable = variables.find((v) => v.column === conditionColumn(condition));
  const label = variable?.label ?? conditionColumn(condition);
  if (typeof condition === 'string') return label;
  if (condition.etiqueta) return condition.etiqueta;
  const parts = condition.rangos
    ? sortRanges(condition.rangos).map((r) => rangeText(r, variable?.unit ?? null))
    : (variable?.categories ?? []).filter((c) => condition.valores?.includes(c.code)).map((c) => c.label);
  return `${label}: ${parts.join(' o ')}`;
}

/** The typed ranges, or what is wrong with them. Rows left empty are ignored. */
export function readRanges(drafts: RangeDraft[]): { ranges: ConditionRange[] } | { error: string } {
  const ranges: ConditionRange[] = [];
  for (const draft of drafts) {
    const from = draft.from.trim();
    const to = draft.to.trim();
    if (!from && !to) continue;
    if ([from, to].some((v) => v && (!/^-?\d+$/.test(v) || !Number.isSafeInteger(Number(v)))))
      return { error: 'Escribe números enteros, sin decimales.' };
    const range: ConditionRange = [from ? Number(from) : null, to ? Number(to) : null];
    if (range[0] !== null && range[1] !== null && range[0] > range[1])
      return { error: '«Desde» no puede ser mayor que «Hasta».' };
    ranges.push(range);
  }
  return ranges.length > 0 ? { ranges } : { error: 'Escribe al menos un límite del rango.' };
}
