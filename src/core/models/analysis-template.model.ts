/**
 * Analysis templates (demo), mirror of the server's analysis-templates module
 * (`template-catalog.ts` and `template-run.ts`; README "Analysis templates (demo)").
 */

export type TemplateId = 'distribution' | 'proportion' | 'weighted_mean' | 'ratio' | 'combinations' | 'gap';
export type InputName = 'variable' | 'conditions' | 'numerator' | 'denominator' | 'measure' | 'compare' | 'group' | 'breakdowns';
export type CriterionId = 'lengua' | 'autoadscripcion' | 'habla_y_se_considera';
export type Multiplier = 100 | 1000;
export type MissingChoice = 'exclude' | 'include';
/** Figures of low precision: shown with a mark, or left empty with their reason. */
export type LowPrecisionChoice = 'mark' | 'omit';
export type VariableRole =
  | 'category'
  | 'ordinal'
  | 'dichotomous'
  | 'geographic'
  | 'measure'
  | 'weight'
  | 'stratum'
  | 'psu'
  | 'certainty'
  | 'identifier'
  | 'label'
  | 'temporal'
  | 'free_text';

export interface InputOption {
  column: string;
  label: string;
  role: VariableRole;
  categoryCount: number | null;
  hasMissingCodes: boolean;
  universe: string | null;
  /** The column it is read from (groups of a measure); absent in older servers. */
  origin?: string;
  /** Only in a yes/no variable: the code of its «sí» and how to say it. */
  yes?: { code: string; label: string };
}

/** Whole numbers, both ends included; `null` is no limit. */
export type ConditionRange = [number | null, number | null];

/** A yes/no variable by its name, or a variable with some of its values or, in a measure, ranges. */
export type ConditionInput =
  | string
  | { variable: string; valores?: string[]; rangos?: ConditionRange[]; etiqueta?: string };

/** A variable a condition can be written with (`categories` is empty in a measure). */
export interface ConditionVariable {
  column: string;
  label: string;
  role: VariableRole;
  universe: string | null;
  unit: string | null;
  hasMissingCodes: boolean;
  categories: { code: string; label: string }[];
}

export interface TemplateInput {
  name: InputName;
  label: string;
  help: string;
  roles: VariableRole[];
  optional: boolean;
  multiple?: { min: number; max: number };
  maxCategories?: number;
  options: InputOption[];
  /** Variables only other editions of the file have; absent in older servers. */
  notInEdition?: Pick<InputOption, 'column' | 'label'>[];
  /** Only in the inputs that take conditions, and in the two groups of a gap. */
  variables?: ConditionVariable[];
}

export interface TemplateListing {
  id: TemplateId;
  version: number;
  contract: string;
  name: string;
  description: string;
  compatible: boolean;
  reason: { code: string; message: string } | null;
  inputs: TemplateInput[];
  missing: { input: 'variable' | 'conditions' | 'numerator'; options: MissingChoice[]; default: MissingChoice } | null;
  /** Only in a ratio: those with a name this edition can compute. */
  presets?: RatioPreset[];
  /** Only in the combinations: the sets of conditions with a name this edition can compute. */
  combinations?: CombinationPreset[];
  /** Only in a gap: those with a name this edition can compute. */
  gaps?: GapPreset[];
}

/** Two groups between themselves, or each category of the group against the total. */
export type GapMode = 'pair' | 'reference';

/** Two categories of a variable, or who meets a criterion (`si`) and who does not (`no`). */
export interface GapComparison {
  variable?: string;
  criterion?: CriterionId;
  a?: string;
  b?: string;
}

export interface GapPreset {
  id: string;
  name: string;
  definition: string;
  mode: GapMode;
  conditions: ConditionInput[];
  measure: string | null;
  compare: GapComparison | null;
  criterion: CriterionId | null;
  /** Every variable of the file it uses. */
  columns: string[];
}

export interface CombinationPreset {
  id: string;
  name: string;
  definition: string;
  conditions: ConditionInput[];
  /** The population it is about; it takes no other. */
  criterion: CriterionId | null;
}

export interface RatioPreset {
  id: string;
  name: string;
  definition: string;
  numerator: ConditionInput[];
  denominator: ConditionInput[];
  takesCriterion: boolean;
  /** The one it starts with. */
  criterion: CriterionId | null;
}

/** A definition of indigenous population the edition can compute. */
export interface Criterion {
  id: CriterionId;
  label: string;
  sources: string[];
  universe: string | null;
}

/** An edition of the resource's source (its metadata `editions`). */
export interface TemplateEdition {
  id: string;
  name: string | null;
  year: number | null;
}

export interface TemplateCatalog {
  resourceId: string;
  source: { title: string; design: 'census' | 'sample'; unitPlural: string } | null;
  /** Editions of the file; with several, the analysis is about one (`edition` of the request). */
  editions: TemplateEdition[];
  criteria: Criterion[];
  templates: TemplateListing[];
}

export interface VariableQuality {
  column: string;
  valid: number;
  unspecified: number | null;
  notApplicable: number | null;
}

export interface TemplateRequest {
  resourceId: string;
  templateId: TemplateId;
  variable?: string;
  conditions?: ConditionInput[];
  breakdowns?: string[];
  measure?: string;
  group?: string | null;
  missing?: MissingChoice;
  lowPrecision?: LowPrecisionChoice;
  /** Only in a gap. */
  mode?: GapMode;
  compare?: GapComparison;
  /** A ratio, some combinations or a gap: with a name, or the conditions written here. */
  preset?: string;
  numerator?: ConditionInput[];
  denominator?: ConditionInput[];
  ratioName?: string;
  criterion?: CriterionId;
  multiplier?: Multiplier;
  /** Needed when the resource has several editions (`template_edition_required`). */
  edition?: string | null;
}

export type Precision =
  | 'alta'
  | 'moderada'
  | 'baja'
  // Not a precision, and never shown as 0:
  | 'no definida'
  | 'sin dato'
  | 'sin información'
  | 'sin error de muestreo'
  | 'diseño no declarado';

/** The figure of one of the two groups of a gap: a share from 0 to 1 or a mean. */
export interface GapFigure {
  nombre: string;
  num: number | null;
  den: number | null;
  ee: number | null;
  casos: number;
  cifra: number | null;
  cv: number | null;
  li: number | null;
  ls: number | null;
  precision: Precision;
  motivo: string;
}

/** A row of a gap: A − B and A ÷ B, with their 90% intervals. It has no level of precision. */
export interface GapRow {
  a: GapFigure;
  b: GapFigure;
  diferencia: number | null;
  ee_diferencia: number | null;
  li_diferencia: number | null;
  ls_diferencia: number | null;
  /** The interval includes 0: one group cannot be said to be over the other. */
  cabe_en_margen: boolean | null;
  cociente: number | null;
  ee_log_cociente: number | null;
  li_cociente: number | null;
  ls_cociente: number | null;
  estado: '' | 'omitida' | Exclude<Precision, 'alta' | 'moderada' | 'baja'>;
  motivo: string;
}

/** One row of the result table (column names of the proposal, section 3.6). */
export interface ResultRow {
  fuente: string;
  edicion: number | null;
  indicador: string;
  criterio: string | null;
  nivel: string;
  cve: string;
  nombre: string;
  grupo_codigo: string | null;
  grupo: string | null;
  /** Only in the combinations: `derivada` is a row that sums several, never part of the 100%. */
  fila?: 'combinación' | 'derivada' | null;
  corte_codigo: string | null;
  corte: string | null;
  desagregaciones: Record<string, string | null>;
  /** `null` in a figure «sin información»; `num`, also when it is omitted for its low precision. */
  num: number | null;
  den: number | null;
  den_total: number | null;
  ee: number | null;
  ee_total: number | null;
  /** Standard error of `num`, in the units counted; `null` in a mean. */
  ee_num: number | null;
  /** Records behind `den`, `den_total` and `num`. */
  casos: number | null;
  casos_total: number | null;
  casos_num: number | null;
  /** The figure: a share from 0 to 1, a mean or a ratio per 100 or 1000. `null`: see `precision` and `motivo`. */
  proporcion: number | null;
  promedio: number | null;
  razon: number | null;
  /** Coefficient of variation, 90% interval, precision and its reason, computed by the server. */
  cv: number | null;
  li: number | null;
  ls: number | null;
  precision: Precision | null;
  motivo: string | null;
  proporcion_total: number | null;
  cv_total: number | null;
  li_total: number | null;
  ls_total: number | null;
  precision_total: Precision | null;
  motivo_total: string | null;
  /** The same of the count `num`; `null` in a mean. */
  cv_num: number | null;
  li_num: number | null;
  ls_num: number | null;
  precision_num: Precision | null;
  motivo_num: string | null;
  /** Only in a gap, where every figure is here and the columns above are `null`. */
  brecha?: GapRow | null;
  es_total: boolean;
}

export type Base = 'own' | 'total' | 'both';

export interface BreakdownDimension {
  column: string;
  label: string;
  categories: { code: string; label: string }[];
}

export interface TemplateResult {
  template: { id: TemplateId; version: number; contract: string; name: string };
  source: { title: string; design: 'census' | 'sample'; unitPlural: string };
  /** The edition the figures are about. */
  edition: TemplateEdition;
  inputs: {
    variable: string | null;
    conditions: ConditionInput[];
    breakdowns: string[];
    measure: string | null;
    group: string | null;
    missing: MissingChoice | null;
    lowPrecision: LowPrecisionChoice;
    ratio: {
      preset: string | null;
      numerator: ConditionInput[];
      denominator: ConditionInput[];
      criterion: CriterionId | null;
      multiplier: Multiplier;
    } | null;
    combination?: { preset: string | null; conditions: ConditionInput[]; criterion: CriterionId | null } | null;
    gap?: {
      preset: string | null;
      conditions: ConditionInput[];
      measure: string | null;
      mode: GapMode;
      compare: GapComparison | null;
      criterion: CriterionId | null;
    } | null;
  };
  dimensions: {
    breakdowns: BreakdownDimension[];
    group: { column: 'nombre' | 'grupo'; codeColumn: 'cve' | 'grupo_codigo'; label: string; role: VariableRole } | null;
    /** `conditions`: only in the combinations, one per digit of `corte_codigo` («101»). */
    series: {
      column: 'criterio' | 'corte';
      codeColumn: 'criterio' | 'corte_codigo';
      label: string;
      conditions?: string[];
    } | null;
  };
  value: {
    /** `gap`: a difference, in points of a proportion or in the unit of a mean (`of`). */
    kind: 'proportion' | 'mean' | 'ratio' | 'gap';
    of?: 'proportion' | 'mean';
    label: string;
    unit: string | null;
    /** A figure to compare with, instead of the total: as many men as women. */
    reference?: { value: number; label: string };
  };
  bases: { id: Base; label: string; note: string; description: string }[] | null;
  texts: {
    title: string;
    question: string;
    note: string;
    missing: string | null;
    /** The population, and what the figures say (in a ratio, any of them, with `{razon}` in its place). */
    subtitle?: string;
    reading?: string;
  };
  warnings: { code: string; message: string; base?: 'own' | 'total' }[];
  charts: {
    /** From one to three, the first to start with. */
    recommended: ChartType[];
    compatible: ChartType[];
    /** Only the charts that cannot show every base of a proportion. */
    views: Partial<Record<ChartType, Base[]>>;
    /** The breakdown with two categories that some charts compare side by side. */
    pair: { column: string; codes: string[] } | null;
    /** How the rows start: as in the catalog or from the largest figure. */
    order: 'catalog' | 'value';
  };
  rows: ResultRow[];
}

export type ChartType =
  | 'barras_horizontales'
  | 'barras_apiladas_100'
  | 'lollipop'
  | 'numero_destacado'
  | 'puntos_intervalo'
  | 'mancuernas'
  | 'diferencia_margen'
  | 'piramide'
  | 'combinaciones'
  | 'coropleta'
  | 'tabla';

export const CHART_LABEL: Record<ChartType, string> = {
  barras_horizontales: 'Barras ordenadas',
  barras_apiladas_100: 'Barras apiladas al 100%',
  lollipop: 'Paletas',
  numero_destacado: 'Cifra destacada',
  puntos_intervalo: 'Puntos con intervalo',
  mancuernas: 'Mancuernas',
  diferencia_margen: 'Diferencia con su margen de error',
  piramide: 'Pirámide de población',
  combinaciones: 'Combinaciones de condiciones',
  coropleta: 'Mapa por color',
  tabla: 'Tabla',
};
