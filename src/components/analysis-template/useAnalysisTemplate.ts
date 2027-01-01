import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { analysisTemplatesService } from '../../core/services/analysis-templates.service';
import { errorMessage } from '../../core/api/http';
import { hasTemplateMetadata } from '../../core/utils/source-metadata';
import { conditionColumn } from '../../core/utils/template-conditions';
import {
  EMPTY_COMBINATION,
  combinationColumns,
  combinationRequest,
  defaultCombination,
  type CombinationChoices,
} from '../../core/utils/template-combinations';
import {
  EMPTY_RATIO,
  choosePreset,
  ratioColumns,
  ratioRequest,
  type RatioChoices,
} from '../../core/utils/template-ratio';
import {
  EMPTY_GAP,
  defaultGap,
  gapColumns,
  gapMode,
  gapRequest,
  type GapChoices,
} from '../../core/utils/template-gap';
import { useTemplateSource } from './useTemplateSource';
import type {
  Base,
  ChartType,
  ConditionInput,
  Criterion,
  LowPrecisionChoice,
  MissingChoice,
  TemplateCatalog,
  TemplateId,
  TemplateListing,
  TemplateRequest,
  TemplateResult,
} from '../../core/models/analysis-template.model';

export interface Choices {
  variable: string;
  conditions: ConditionInput[];
  measure: string;
  ratio: RatioChoices;
  combination: CombinationChoices;
  gap: GapChoices;
  group: string;
  breakdowns: string[];
}

const EMPTY_CHOICES: Choices = {
  variable: '',
  conditions: [],
  measure: '',
  ratio: EMPTY_RATIO,
  combination: EMPTY_COMBINATION,
  gap: EMPTY_GAP,
  group: '',
  breakdowns: [],
};

/** The variables the figure itself is made of. */
function mainColumnsOf(template: TemplateListing | null, choices: Choices, criteria: Criterion[]): string[] {
  if (template?.id === 'ratio') return ratioColumns(template, choices.ratio, criteria);
  if (template?.id === 'combinations') return combinationColumns(template, choices.combination, criteria);
  if (template?.id === 'gap') return gapColumns(template, choices.gap, criteria);
  return [choices.variable, choices.measure, ...choices.conditions.map(conditionColumn)].filter(Boolean);
}

/** The column of the file an option is read from: age groups are still the age. */
const originIn = (template: TemplateListing | null) => (column: string) =>
  template?.inputs.flatMap((i) => i.options).find((o) => o.column === column)?.origin ?? column;

/** Reasonable first choices so the user sees a result with one click: the first options. */
function defaultChoices(template: TemplateListing, criteria: Criterion[]): Choices {
  const options = (name: string) => template.inputs.find((i) => i.name === name)?.options ?? [];
  const groups = options('group');
  const firstNonGeographic = options('variable').find((o) => o.role !== 'geographic');
  const choices: Choices = {
    variable: firstNonGeographic?.column ?? options('variable')[0]?.column ?? '',
    conditions: options('conditions')[0] ? [options('conditions')[0].column] : [],
    measure: options('measure')[0]?.column ?? '',
    ratio: template.presets?.[0] ? choosePreset(template, EMPTY_RATIO, template.presets[0].id) : EMPTY_RATIO,
    combination: template.id === 'combinations' ? defaultCombination(template) : EMPTY_COMBINATION,
    gap: template.id === 'gap' ? defaultGap(template, criteria, originIn(template)) : EMPTY_GAP,
    group: groups.find((o) => o.role === 'geographic')?.column ?? '',
    breakdowns: [],
  };
  if (mainColumnsOf(template, choices, criteria).includes(choices.group)) choices.group = '';
  return choices;
}

const toggled = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((c) => c !== item) : [...list, item];

/** Drops the group and the breakdowns read from a column the analysis already uses. */
function prune(choices: Choices, mainColumns: string[], originOf: (column: string) => string): Choices {
  const main = mainColumns.map(originOf);
  const group = choices.group && main.includes(originOf(choices.group)) ? '' : choices.group;
  const used = group ? [...main, originOf(group)] : main;
  const breakdowns = choices.breakdowns.filter((c) => !used.includes(originOf(c)));
  return { ...choices, group, breakdowns };
}

function toRequest(
  resourceId: string,
  edition: string | null,
  template: TemplateListing,
  choices: Choices,
  missing: MissingChoice,
  lowPrecision: LowPrecisionChoice,
): TemplateRequest | null {
  const request: TemplateRequest = {
    resourceId,
    templateId: template.id,
    group: choices.group || null,
    ...(choices.breakdowns.length ? { breakdowns: choices.breakdowns } : {}),
    ...(edition ? { edition } : {}),
    ...(lowPrecision === 'omit' ? { lowPrecision } : {}),
  };
  if (template.id === 'proportion') {
    const limits = template.inputs.find((input) => input.name === 'conditions')?.multiple;
    if (choices.conditions.length < (limits?.min ?? 1) || choices.conditions.length > (limits?.max ?? 6))
      return null;
    return { ...request, conditions: choices.conditions, missing };
  }
  if (template.id === 'distribution') {
    if (!choices.variable) return null;
    return { ...request, variable: choices.variable, missing };
  }
  if (template.id === 'ratio') {
    const ratio = ratioRequest(template, choices.ratio);
    return ratio && { ...request, ...ratio, missing };
  }
  if (template.id === 'combinations') {
    const combination = combinationRequest(template, choices.combination);
    return combination && { ...request, ...combination, missing };
  }
  if (template.id === 'gap') {
    const gap = gapRequest(template, choices.gap, choices.group);
    return gap && { ...request, ...gap, missing };
  }
  if (!choices.measure) return null;
  return { ...request, measure: choices.measure };
}

export function useAnalysisTemplate() {
  const { organizationId = '', datasetId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const source = useTemplateSource(organizationId, datasetId);
  const { resources } = source;
  const [catalog, setCatalog] = useState<TemplateCatalog | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogAttempt, setCatalogAttempt] = useState(0);

  const [templateId, setTemplateId] = useState<TemplateId | null>(null);
  const [choices, setChoices] = useState<Choices>(EMPTY_CHOICES);
  const [missing, setMissing] = useState<MissingChoice>('exclude');
  const [lowPrecision, setLowPrecision] = useState<LowPrecisionChoice>('mark');

  const [result, setResult] = useState<TemplateResult | null>(null);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [live, setLive] = useState(false);
  const [runAttempt, setRunAttempt] = useState(0);
  const shape = useRef('');
  const ordered = useRef('');

  const [base, setBase] = useState<Base>('own');
  const [chart, setChart] = useState<ChartType>('barras_horizontales');
  const [showInterval, setShowInterval] = useState(false);
  const [showReference, setShowReference] = useState(true);
  const [sort, setSort] = useState<'catalog' | 'value'>('catalog');

  // The resource of `?resource=`, or the first one the templates can use.
  const resourceId = useMemo(() => {
    const wanted = searchParams.get('resource');
    if (wanted && resources?.some((r) => r.id === wanted)) return wanted;
    return resources?.find((r) => hasTemplateMetadata(r.sourceMetadata))?.id ?? resources?.[0]?.id ?? '';
  }, [resources, searchParams]);

  // The edition of the analysis, when the file has several (`?edition=`, else its first one).
  const editions = useMemo(
    () => resources?.find((r) => r.id === resourceId)?.sourceMetadata?.editions ?? [],
    [resources, resourceId],
  );
  const edition = useMemo(() => {
    if (editions.length < 2) return null;
    const wanted = searchParams.get('edition');
    return editions.find((e) => e.id === wanted)?.id ?? editions[0].id;
  }, [editions, searchParams]);

  const selectEdition = useCallback(
    (id: string) =>
      setSearchParams(
        (params) => {
          params.set('edition', id);
          return params;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  const selectResource = useCallback(
    (id: string) =>
      setSearchParams(
        (params) => {
          params.set('resource', id);
          params.delete('edition');
          return params;
        },
        { replace: true },
      ),
    [setSearchParams],
  );

  useEffect(() => {
    const controller = new AbortController();
    setCatalog(null);
    setCatalogError(null);
    setTemplateId(null);
    setChoices(EMPTY_CHOICES);
    setResult(null);
    setLive(false);
    setRunError(null);
    setRunning(false);
    if (!resourceId) return;
    analysisTemplatesService
      .list(organizationId, datasetId, resourceId, edition, controller.signal)
      .then((answer) => {
        if (!controller.signal.aborted) setCatalog(answer);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted)
          setCatalogError(errorMessage(err, 'No se pudieron cargar las plantillas.'));
      });
    return () => controller.abort();
  }, [organizationId, datasetId, resourceId, edition, catalogAttempt]);

  const criteria = useMemo(() => catalog?.criteria ?? [], [catalog]);
  const template = useMemo(
    () =>
      catalog?.resourceId === resourceId
        ? (catalog.templates.find((t) => t.id === templateId) ?? null)
        : null,
    [catalog, resourceId, templateId],
  );

  const chooseTemplate = useCallback(
    (id: TemplateId) => {
      const next = catalog?.templates.find((t) => t.id === id);
      if (!next?.compatible) return;
      setTemplateId(id);
      setChoices(defaultChoices(next, catalog?.criteria ?? []));
      setMissing(next.missing?.default ?? 'exclude');
      setResult(null);
      setRunError(null);
      setLive(false);
      setBase('own');
      // The margin is what tells whether there is a gap.
      setShowInterval(id === 'gap');
      shape.current = '';
      ordered.current = '';
    },
    [catalog],
  );

  const request = useMemo(
    () => (template && resourceId ? toRequest(resourceId, edition, template, choices, missing, lowPrecision) : null),
    [template, resourceId, edition, choices, missing, lowPrecision],
  );

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setRunError(null);
    setRunning(false);
    if (!live || !request) return;
    setRunning(true);
    void analysisTemplatesService
      .preview(organizationId, datasetId, request, controller.signal)
      .then((answer) => {
        if (controller.signal.aborted) return;
        // What the charts depend on: with another group or other breakdowns it starts with the recommended one.
        const { group, conditions, breakdowns } = answer.inputs;
        const nextShape = [answer.template.id, group ?? '', conditions.length, ...breakdowns].join('|');
        const sameShape = shape.current === nextShape;
        setChart((current) =>
          sameShape && answer.charts.compatible.includes(current) ? current : answer.charts.recommended[0],
        );
        shape.current = nextShape;
        // The order starts as the bars ask for, and stays as chosen while they are of the same thing.
        const bars = group ?? answer.inputs.variable ?? breakdowns[0] ?? '';
        if (ordered.current !== `${answer.template.id}|${bars}`) setSort(answer.charts.order);
        ordered.current = `${answer.template.id}|${bars}`;
        setResult(answer);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setRunError(errorMessage(err, 'No se pudo calcular el análisis.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setRunning(false);
      });
    return () => controller.abort();
  }, [organizationId, datasetId, request, live, runAttempt]);

  const originOf = useMemo(() => originIn(template), [template]);

  const calculate = useCallback(() => {
    setLive(true);
    setRunAttempt((value) => value + 1);
  }, []);

  /** Every change of what is chosen goes through here, to drop what no longer fits with it. */
  const change = useCallback(
    (next: (current: Choices) => Choices) =>
      setChoices((current) => {
        const choices = next(current);
        return prune(choices, mainColumnsOf(template, choices, criteria), originOf);
      }),
    [template, criteria, originOf],
  );

  const setChoice = useCallback(
    <K extends keyof Choices>(key: K, value: Choices[K]) => change((current) => ({ ...current, [key]: value })),
    [change],
  );

  const changeRatio = useCallback(
    (next: (ratio: RatioChoices) => RatioChoices) =>
      change((current) => ({ ...current, ratio: next(current.ratio) })),
    [change],
  );

  const changeCombination = useCallback(
    (next: (combination: CombinationChoices) => CombinationChoices) =>
      change((current) => ({ ...current, combination: next(current.combination) })),
    [change],
  );

  const changeGap = useCallback(
    (next: (gap: GapChoices) => GapChoices) => change((current) => ({ ...current, gap: next(current.gap) })),
    [change],
  );

  const toggleCondition = useCallback(
    (condition: ConditionInput) =>
      change((current) => ({ ...current, conditions: toggled(current.conditions, condition) })),
    [change],
  );

  const toggleBreakdown = useCallback(
    (column: string) =>
      change((current) => ({ ...current, breakdowns: toggled(current.breakdowns, column) })),
    [change],
  );

  return {
    organizationId,
    datasetId,
    ...source,
    resourceId,
    selectResource,
    editions,
    edition,
    selectEdition,
    catalog,
    catalogError,
    retryCatalog: () => setCatalogAttempt((value) => value + 1),
    template,
    chooseTemplate,
    criteria,
    choices,
    mainColumns: mainColumnsOf(template, choices, criteria),
    setChoice,
    changeRatio,
    changeCombination,
    changeGap,
    gapMode: template?.id === 'gap' ? gapMode(template, choices.gap) : null,
    toggleCondition,
    toggleBreakdown,
    originOf,
    missing,
    setMissing,
    lowPrecision,
    setLowPrecision,
    request,
    calculate,
    running,
    runError,
    result,
    base,
    setBase,
    chart,
    setChart,
    showInterval,
    setShowInterval,
    showReference,
    setShowReference,
    sort,
    setSort,
  };
}
