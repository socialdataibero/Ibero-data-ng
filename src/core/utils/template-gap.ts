import type {
  ConditionInput,
  ConditionVariable,
  Criterion,
  CriterionId,
  GapComparison,
  GapMode,
  GapPreset,
  TemplateListing,
  TemplateRequest,
} from '../models/analysis-template.model';
import { conditionColumn } from './template-conditions';

/** What is chosen in a gap: one with a name (`preset`) or, without it, its parts. */
export interface GapChoices {
  preset: string;
  of: 'proportion' | 'mean';
  /** The condition of a proportion, or none yet. */
  conditions: ConditionInput[];
  measure: string;
  mode: GapMode;
  /** Where the two groups come from: `variable:SEXO`, `criterion:lengua` or `''`. */
  source: string;
  a: string;
  b: string;
  /** `''`: everyone. */
  criterion: CriterionId | '';
}

export const EMPTY_GAP: GapChoices = {
  preset: '',
  of: 'proportion',
  conditions: [],
  measure: '',
  mode: 'pair',
  source: '',
  a: '',
  b: '',
  criterion: '',
};

type OriginOf = (column: string) => string;

export const chosenGap = (template: TemplateListing | null, gap: GapChoices): GapPreset | null =>
  template?.gaps?.find((p) => p.id === gap.preset) ?? null;

export const gapInput = (template: TemplateListing | null, name: 'conditions' | 'measure' | 'compare') =>
  template?.inputs.find((i) => i.name === name);

/** The two groups a source can give, `si` and `no` in a criterion. */
export function gapCategories(
  template: TemplateListing | null,
  source: string,
  criteria: Criterion[],
): { code: string; label: string }[] {
  const { variable, criterion } = readSource(source);
  if (criterion) {
    const found = criteria.find((c) => c.id === criterion);
    return found ? [{ code: 'si', label: found.label }, { code: 'no', label: 'El resto' }] : [];
  }
  return gapInput(template, 'compare')?.variables?.find((v) => v.column === variable)?.categories ?? [];
}

function readSource(source: string): { variable?: string; criterion?: CriterionId } {
  const at = source.indexOf(':');
  if (at < 0) return {};
  const value = source.slice(at + 1);
  return source.startsWith('criterion:') ? { criterion: value as CriterionId } : { variable: value };
}

const sourcesOf = (criteria: Criterion[], id: string | undefined) => criteria.find((c) => c.id === id)?.sources ?? [];

/** The variables of the file each part uses. */
function partColumns(gap: GapChoices, criteria: Criterion[]) {
  const { variable, criterion } = readSource(gap.source);
  return {
    figure: gap.of === 'mean' ? [gap.measure].filter(Boolean) : gap.conditions.map(conditionColumn),
    groups: gap.mode === 'pair' ? (variable ? [variable] : sourcesOf(criteria, criterion)) : [],
    population: sourcesOf(criteria, gap.criterion),
  };
}

/** Whether some of `columns` is already used in a part of the gap other than `part`. */
export function usedElsewhere(
  gap: GapChoices,
  part: 'figure' | 'groups' | 'population',
  columns: string[],
  criteria: Criterion[],
  originOf: OriginOf,
): boolean {
  const parts = partColumns(gap, criteria);
  const others = (Object.keys(parts) as (keyof typeof parts)[]).filter((p) => p !== part).flatMap((p) => parts[p]);
  const used = new Set(others.map(originOf));
  return columns.some((c) => used.has(originOf(c)));
}

/** Another source starts with its first two groups. */
export function chooseSource(
  gap: GapChoices,
  source: string,
  template: TemplateListing | null,
  criteria: Criterion[],
): GapChoices {
  const [a, b] = gapCategories(template, source, criteria);
  return { ...gap, source, a: a?.code ?? '', b: b?.code ?? '' };
}

/** Choosing for one side the group of the other turns them over: they are never the same. */
export function chooseSide(gap: GapChoices, side: 'a' | 'b', code: string): GapChoices {
  const other = side === 'a' ? 'b' : 'a';
  return gap[other] === code ? { ...gap, a: gap.b, b: gap.a } : { ...gap, [side]: code };
}

export const swapSides = (gap: GapChoices): GapChoices => ({ ...gap, a: gap.b, b: gap.a });

/** A gap with a name if the edition has one; its own parts also start chosen, for whoever writes another. */
export function defaultGap(template: TemplateListing, criteria: Criterion[], originOf: OriginOf = (c) => c): GapChoices {
  const first = gapInput(template, 'conditions')?.options[0]?.column;
  const measure = gapInput(template, 'measure')?.options[0]?.column ?? '';
  const start: GapChoices = {
    ...EMPTY_GAP,
    preset: template.gaps?.[0]?.id ?? '',
    conditions: first ? [first] : [],
    measure,
  };
  const free = gapInput(template, 'compare')?.variables?.find(
    (v) => !usedElsewhere(start, 'groups', [v.column], criteria, originOf),
  );
  return free ? chooseSource(start, `variable:${free.column}`, template, criteria) : start;
}

export const gapMode = (template: TemplateListing | null, gap: GapChoices): GapMode => chosenGap(template, gap)?.mode ?? gap.mode;

/** Every variable a gap uses: none can also split the result. */
export function gapColumns(template: TemplateListing | null, gap: GapChoices, criteria: Criterion[]): string[] {
  const preset = chosenGap(template, gap);
  return preset ? preset.columns : [...new Set(Object.values(partColumns(gap, criteria)).flat())];
}

/**
 * Whether «no especificados» can change the figures: those of the condition or, against the
 * total, those of the group. A measure never counts its own.
 */
export function gapTakesMissing(template: TemplateListing | null, gap: GapChoices, group: string): boolean {
  const preset = chosenGap(template, gap);
  const conditions = preset ? preset.conditions : gap.of === 'proportion' ? gap.conditions : [];
  const variables = gapInput(template, 'conditions')?.variables ?? [];
  const has = (column: string, list: Pick<ConditionVariable, 'column' | 'hasMissingCodes'>[]) =>
    list.some((v) => v.column === column && v.hasMissingCodes);
  const groups = template?.inputs.find((i) => i.name === 'group')?.options ?? [];
  return (
    conditions.some((c) => has(conditionColumn(c), variables)) ||
    (gapMode(template, gap) === 'reference' && has(group, groups))
  );
}

/** The gap as the request takes it, or `null` while something is missing. */
export function gapRequest(template: TemplateListing, gap: GapChoices, group: string): Partial<TemplateRequest> | null {
  if (gapMode(template, gap) === 'reference' && !group) return null;
  const preset = chosenGap(template, gap);
  if (preset) return { preset: preset.id };
  const { of, conditions, measure, mode, source, a, b, criterion } = gap;
  if (of === 'mean' ? !measure : conditions.length !== 1) return null;
  let compare: GapComparison | null = null;
  if (mode === 'pair') {
    if (!source || !a || !b || a === b) return null;
    compare = { ...readSource(source), a, b };
  }
  return {
    ...(of === 'mean' ? { measure } : { conditions }),
    mode,
    ...(compare ? { compare } : {}),
    ...(criterion ? { criterion } : {}),
  };
}
