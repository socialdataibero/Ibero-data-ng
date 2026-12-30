import type { ApiErrorBody } from '../api/api-error-body';

export interface HarmonizerDatasetSummary {
  id: string;
  name: string;
  year: number;
  rowCount: number;
  mappedColumns: number;
  totalColumns: number;
}

export interface HarmonizerSurveyDetails {
  id: string;
  name: string;
  description: string | null;
  /** Nombre corto de la fuente para las notas de un análisis («Censo 2000»); `null` = sin dar. */
  shortName: string | null;
  organizationId: string | null;
}

export interface HarmonizerSurvey extends HarmonizerSurveyDetails {
  datasets: HarmonizerDatasetSummary[];
  /** Dueña con su nombre; solo la trae el listado (`null` = sin organización). */
  organization?: { id: string; name: string } | null;
}

/** Organización con encuestas que el usuario puede leer, para el filtro; `id: null` = sin organización. */
export interface HarmonizerSurveyOrganizationOption {
  id: string | null;
  name: string | null;
  surveys: number;
}

export interface HarmonizerDataset {
  id: string;
  /** Sent back in If-Match when saving; the API answers 409 stale_edit if someone saved since. */
  editVersion?: number;
  name: string;
  year: number;
  surveyId: string;
  surveyName: string;
  rowCount: number;
  /** Columnas del archivo, mapeadas o no. */
  columnCount: number;
  /** `null` en ediciones subidas antes de pedir el diseño y la unidad. */
  design: SourceDesign | null;
  unit: AnalysisUnit | null;
  /** Lugar que cubre la edición, para la fila del total de un análisis; `null` = sin dar. */
  coverage: Coverage | null;
}

/** Nivel territorial (en el servidor, `GEO_LEVELS` de variables/variable-role.ts). */
export type GeoLevel = 'country' | 'state' | 'municipality' | 'locality' | 'ageb' | 'block';

export const GEO_LEVEL_LABEL: Record<GeoLevel, string> = {
  country: 'País',
  state: 'Entidad',
  municipality: 'Municipio',
  locality: 'Localidad',
  ageb: 'AGEB',
  block: 'Manzana',
};

export const GEO_LEVELS = Object.keys(GEO_LEVEL_LABEL) as GeoLevel[];

/** Lugar que cubre una edición completa: nivel, clave y nombre. */
export interface Coverage {
  level: GeoLevel;
  code: string;
  label: string;
}

/** Cómo se levantó la fuente: censo (toda la población) o muestra (cada registro representa a varios). */
export type SourceDesign = 'census' | 'sample';

export const SOURCE_DESIGN_LABEL: Record<SourceDesign, string> = {
  census: 'Censal',
  sample: 'Muestral',
};

/** Qué representa cada registro de la fuente. */
export type AnalysisUnit = 'person' | 'dwelling' | 'household';

export const ANALYSIS_UNIT_LABEL: Record<AnalysisUnit, string> = {
  person: 'Persona',
  dwelling: 'Vivienda',
  household: 'Hogar',
};

/**
 * Rol de una columna en el diseño muestral. `certainty` es la columna que dice qué estratos se
 * enumeraron completos (sus códigos van en `certaintyCodes`) y cuáles
 * lugares no tienen muestra suficiente (`insufficientCodes`).
 */
export type SourceRole = 'weight' | 'stratum' | 'psu' | 'certainty';

export const SOURCE_ROLE_LABEL: Record<SourceRole, string> = {
  weight: 'Factor de expansión',
  stratum: 'Estrato',
  psu: 'UPM',
  certainty: 'Enumeración completa',
};

/**
 * Encabezado que el servidor renombró al subirlo: repetido (`EDAD.1`) o vacío
 * (`original` es `""` y recibe `columna_N`).
 */
export interface RenamedColumn {
  /** Posición de la columna en el archivo, empezando en 1. */
  position: number;
  original: string;
  renamed: string;
}

/** Codificación de un DBF al subirlo; `auto` la detecta el servidor. */
export type UploadEncoding = 'auto' | 'windows-1252' | 'cp850' | 'cp437' | 'utf-8';

export const UPLOAD_ENCODING_LABEL: Record<UploadEncoding, string> = {
  auto: 'Detectar automáticamente',
  'windows-1252': 'Windows-1252 / Latin-1 (Windows)',
  cp850: 'CP850 (MS-DOS, Europa occidental)',
  cp437: 'CP437 (MS-DOS, Estados Unidos)',
  'utf-8': 'UTF-8',
};

/** Cómo leyó el servidor el archivo subido. Solo llega en la respuesta de la subida. */
export type UploadSource =
  | { format: 'csv' }
  | {
      format: 'dbf';
      encoding: Exclude<UploadEncoding, 'auto'>;
      /** Elegida al subir, indicada en el encabezado del DBF o deducida del texto. */
      encodingSource: 'user' | 'header' | 'content';
      /** Registros marcados como borrados en el DBF, que no se cargaron. */
      deletedRecords: number;
    };

/** Estado de una subida por tus y de su importación en el servidor (`GET /harmonizer/imports/:id`). */
export type HarmonizerImportStatus = 'UPLOADING' | 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

/** Lo que hace el servidor mientras importa: revisa la codificación, lee las filas o guarda. */
export type HarmonizerImportPhase = 'checking' | 'reading' | 'saving';

export interface HarmonizerImport {
  id: string;
  status: HarmonizerImportStatus;
  phase: HarmonizerImportPhase | null;
  rowsRead: number;
  fileName: string;
  fileSize: number;
  /** Lo mismo que respondía la subida directa. Solo con `COMPLETED`. */
  result: {
    datasetId: string;
    dataset: HarmonizerDataset;
    renamedColumns: RenamedColumn[];
    source: UploadSource;
  } | null;
  /** El mismo cuerpo de error que respondía la subida directa. Solo con `FAILED`. */
  error: (ApiErrorBody & { statusCode: number }) | null;
}

/** Estado de navegación de la subida a la pantalla de mapeo. */
export interface MappingRouteState {
  renamedColumns?: RenamedColumn[];
  source?: UploadSource;
}

/** Tipo de una variable en el Parquet exportado. El CSV siempre es texto. */
export type ValueType = 'text' | 'integer' | 'decimal';

export const VALUE_TYPE_LABEL: Record<ValueType, string> = {
  text: 'Texto',
  integer: 'Entero',
  decimal: 'Decimal',
};

/** Qué se puede hacer con una variable en un análisis (servidor: variables/variable-role.ts). */
export type VariableRole =
  | 'category'
  | 'ordinal'
  | 'dichotomous'
  | 'geographic'
  | 'label'
  | 'temporal'
  | 'measure'
  | 'socioeconomic_stratum'
  | 'key'
  | 'identifier'
  | 'free_text';

export const VARIABLE_ROLE_LABEL: Record<VariableRole, string> = {
  category: 'Categorías (sin orden)',
  ordinal: 'Categorías ordenadas',
  dichotomous: 'Sí o no',
  geographic: 'Lugar (clave territorial)',
  label: 'Nombre que acompaña a una clave',
  temporal: 'Año o periodo',
  measure: 'Cantidad',
  socioeconomic_stratum: 'Estrato socioeconómico',
  key: 'Llave para unir tablas',
  identifier: 'Identificador de registro',
  free_text: 'Texto libre',
};

export const VARIABLE_ROLES = Object.keys(VARIABLE_ROLE_LABEL) as VariableRole[];

/** Roles cuyos valores son códigos: su tipo es texto o sin confirmar. */
export const CODED_ROLES: VariableRole[] = [
  'category',
  'ordinal',
  'dichotomous',
  'geographic',
  'socioeconomic_stratum',
  'key',
  'identifier',
];

/** Roles por los que se puede partir un resultado. */
export const DISAGGREGABLE_ROLES: VariableRole[] = [
  'category',
  'ordinal',
  'dichotomous',
  'geographic',
  'socioeconomic_stratum',
  'measure',
  'temporal',
];

/** Un grupo de una cantidad: de `from` a `to`, incluidos; `to: null` = «y más». */
export interface AgeCut {
  from: number;
  to: number | null;
  label: string;
}

export interface Disaggregation {
  summable: boolean;
  cuts?: AgeCut[];
  notApplicableLabel?: string;
  maxLevel?: GeoLevel;
}

/**
 * Universo que se puede calcular: los registros cuyo valor de `variable` (otra variable de la
 * encuesta, numérica, como EDAD) es al menos `min`. Sin ese valor (edad no especificada) quedan fuera.
 */
export interface UniverseRule {
  variable: string;
  min: number;
}

/**
 * Qué mide una variable, para que las plantillas la encuentren aunque cada encuesta la llame
 * distinto. Es la lista cerrada del servidor (variable-role.ts).
 */
export const CONCEPT_LABEL = {
  habla_lengua_indigena: 'Habla lengua indígena',
  pertenencia_indigena: 'Se considera indígena',
  habla_espanol: 'Habla español',
  afrodescendiente: 'Se considera afrodescendiente',
  sexo: 'Sexo',
  edad: 'Edad',
  alfabetismo: 'Sabe leer y escribir',
  nivel_academico: 'Nivel de escolaridad',
  escolaridad_acumulada: 'Años de escolaridad',
} as const;
export type Concept = keyof typeof CONCEPT_LABEL;
export const CONCEPTS = Object.keys(CONCEPT_LABEL) as Concept[];

/** Uso en análisis de una variable canónica; todo `null` = sin describir. */
export interface VariableAnalysis {
  role: VariableRole | null;
  universe: string | null;
  /** Desde qué edad se hace la pregunta. */
  universeRule: UniverseRule | null;
  /** Universo del indicador, si es más estrecho que el de la pregunta; se cumplen los dos. */
  indicatorRule: UniverseRule | null;
  positiveValue: string | null;
  concept: Concept | null;
  geoLevel: GeoLevel | null;
  unit: string | null;
  disaggregation: Disaggregation | null;
}

export interface CanonicalVariable {
  id: string;
  name: string;
  /** Viene del diccionario de la edición que la creó, si tenía. */
  description?: string | null;
  /** Tipo confirmado al guardar un mapeo; `null` = sin confirmar. */
  dataType: ValueType | null;
}

/** Edición que mapea una variable canónica, y desde qué columna. */
export interface CanonicalVariableUsage {
  datasetId: string;
  datasetName: string;
  year: number;
  column: string;
}

/**
 * Códigos de una variable entre ediciones (SDI-50): `single` (una sola edición), `ok` (coinciden),
 * `warning` (hay diferencias sin revisar) o `reviewed` (alguien marcó «Revisada, es correcto»).
 */
export type ComparisonStatus = 'single' | 'ok' | 'warning' | 'reviewed';

export interface SurveyCanonicalVariable extends CanonicalVariable {
  /** `false` para nombres creados antes de las reglas: siguen funcionando, pero conviene renombrarlos. */
  nameValid: boolean;
  usages: CanonicalVariableUsage[];
  /** Catálogo de categorías al que se recodifican las ediciones; vacío si no tiene. */
  categories: CatalogCategory[];
  comparison: { status: ComparisonStatus; issueCount: number };
  analysis: VariableAnalysis;
  /** Rol muestral que le da el mapeo de una edición (factor, estrato, UPM); no necesita uso en análisis. */
  sampleRole: SourceRole | null;
  /** Rol que sugieren el diccionario, el catálogo o el tipo; el usuario lo confirma. */
  suggestedRole: VariableRole | null;
}

export interface SurveyCanonicalVariables {
  survey: { id: string; name: string };
  items: SurveyCanonicalVariable[];
}

export type SuggestionSource = 'history' | 'name' | 'description';

/** Tipo de categoría en un diccionario: código, «No especificado», «Blanco por pase», rango o catálogo externo. */
export type CategoryKind = 'value' | 'missing' | 'blank' | 'range' | 'catalog';

export interface CodebookCategory {
  code: string;
  label: string;
  kind: CategoryKind;
}

/** Lo que dice el diccionario de la edición sobre una columna. */
export interface ColumnCodebook {
  name: string;
  label: string | null;
  question: string | null;
  section: string | null;
  declaredType: ValueType | null;
  categories: CodebookCategory[];
  /** Códigos de «No especificado» del diccionario, escritos como en los datos. */
  missingCodes: string[];
  /** Tipo que sugieren el diccionario y los valores. */
  suggestedType: ValueType;
}

/** Resumen de los valores de una columna en su edición, tal como vienen en el archivo. */
export interface ColumnValues {
  /** Hasta 5, del más frecuente al menos frecuente. */
  top: { value: string; count: number }[];
  distinct: number;
  /** Hay más valores distintos que `distinct` (el servidor deja de contar en 1,000). */
  distinctCapped: boolean;
  /** Celdas vacías o solo con espacios. */
  empty: number;
}

export interface MappingColumn {
  name: string;
  selectedCanonicalId: string | null;
  suggested: string | null;
  suggestionSource: SuggestionSource | null;
  missingCodes: string[];
  /** Rol de diseño muestral guardado. */
  role: SourceRole | null;
  /** Con rol `certainty`: los códigos (como en el archivo) que marcan un estrato enumerado completo. */
  certaintyCodes: string[];
  /** Con rol `certainty`: los códigos de los lugares sin muestra suficiente. */
  insufficientCodes: string[];
  /** Tipo que sugieren los valores de esta edición. */
  inferredType: ValueType;
  values: ColumnValues;
  codebook: ColumnCodebook | null;
}

export interface MappingInfo {
  dataset: HarmonizerDataset;
  columns: MappingColumn[];
  canonicalVariables: CanonicalVariable[];
  /** Diccionario asociado a la edición. */
  codebook: { id: string; name: string; table: string | null; matchedColumns: number } | null;
  /** Diccionarios de la encuesta, para elegir uno. */
  codebooks: { id: string; name: string; tables: string[] }[];
  /** Las demás ediciones de la encuesta, para copiar su mapeo. */
  otherEditions: { id: string; name: string; year: number; mappedColumns: number }[];
}

/** Mapeo guardado de una edición, sin sus datos. */
export interface SavedMapping {
  dataset: HarmonizerDataset;
  columns: {
    column: string;
    canonicalId: string;
    canonicalName: string;
    missingCodes: string[];
    role: SourceRole | null;
    certaintyCodes: string[];
    insufficientCodes: string[];
  }[];
}

export interface CodebookSummary {
  id: string;
  surveyId: string;
  name: string;
  fileName: string;
  format: 'inegi' | 'csv';
  createdAt: string;
  tables: { name: string; variableCount: number }[];
  datasets: { id: string; name: string; year: number; table: string | null }[];
}

export interface CodebookVariable {
  name: string;
  label: string | null;
  question: string | null;
  section: string | null;
  declaredType: ValueType | null;
  validRange: string | null;
  length: number | null;
  categories: CodebookCategory[];
}

export interface CodebookDetail extends Omit<CodebookSummary, 'tables'> {
  tables: { name: string; variableCount: number; variables: CodebookVariable[] }[];
}

export interface CodebookList {
  survey: { id: string; name: string };
  items: CodebookSummary[];
}

/** Resultado de asociar un diccionario a una edición. */
export interface DatasetCodebook {
  codebook: {
    id: string;
    name: string;
    table: string;
    matchedColumns: number;
    unmatchedColumns: string[];
  } | null;
}

export interface CatalogCategory {
  code: string;
  label: string;
}

export interface ComparisonValue {
  /** Valor en el archivo. */
  value: string;
  /** Código en la vista armonizada (recodificado o el mismo valor). */
  code: string;
  label: string | null;
  /** Etiqueta del valor en el diccionario de su edición, antes de recodificar. */
  sourceLabel: string | null;
  count: number;
  missing: boolean;
  recoded: boolean;
}

export interface ComparisonEdition {
  datasetId: string;
  datasetName: string;
  year: number;
  column: string;
  codebookLabel: string | null;
  values: ComparisonValue[];
  distinctCapped: boolean;
  empty: number;
}

export type IssueKind = 'label_conflict' | 'code_conflict' | 'format' | 'only_in_some' | 'not_in_catalog';

export interface ComparisonIssue {
  kind: IssueKind;
  subject: string;
  editions: { datasetName: string; year: number; codes: string[]; label: string | null }[];
}

export interface VariableComparison {
  variable: {
    id: string;
    /** Sent back in If-Match when saving; the API answers 409 stale_edit if someone saved since. */
    editVersion?: number;
    name: string;
    description: string | null;
    dataType: ValueType | null;
    categories: CatalogCategory[];
    reviewedAt: string | null;
    reviewedBy: string | null;
    analysis: VariableAnalysis;
    suggestedRole: VariableRole | null;
    /** Códigos que puede tomar el valor «sí»: los del catálogo o, sin él, los vistos en los datos. */
    knownCodes: string[];
  };
  status: ComparisonStatus;
  categorical: boolean;
  editions: ComparisonEdition[];
  issues: ComparisonIssue[];
  suggestion: { categories: CatalogCategory[]; valueMaps: Record<string, Record<string, string>> };
}

export interface SaveRecodingPayload {
  categories: { code: string; label: string }[];
  editions: { datasetId: string; values: { from: string; to: string }[] }[];
}

export const NEW_OPTION = '__new__';
export const CANONICAL_PREFIX = 'cv:';

export interface MappingChoice {
  column: string;
  choice: string;
  newName?: string;
  newDescription?: string;
  dataType?: ValueType;
  missingCodes?: string[];
  role?: SourceRole | null;
  /** Solo con `role: 'certainty'` (y entonces obligatorio). */
  certaintyCodes?: string[];
  /** Solo con `role: 'certainty'`; opcional. */
  insufficientCodes?: string[];
}

/**
 * `null` es un valor faltante: celda vacía («no aplica») o, en medidas y variables sin rol, código
 * de no especificado. Las variables de códigos conservan su código (ver `notSpecified`).
 */
export type HarmonizedRow = Record<string, string | number | null>;

/** One page of a harmonized view (SDI-93). `offset` counts rows, starting at 0. */
export interface ViewPage {
  limit: number;
  offset: number;
}

export interface DatasetHarmonizedView extends ViewPage {
  dataset: HarmonizerDataset;
  headers: string[];
  rows: HarmonizedRow[];
  /**
   * Parallel to `rows`: the columns whose value in that row is a kept «No especificado» code
   * (variables of codes), to tell it from a valid answer.
   */
  notSpecified: string[][];
  /** Rows of the whole view; `rows` holds only the requested page. */
  total: number;
  availableVariables: string[];
  selectedCount: number;
}

export interface SurveyHarmonizedView extends ViewPage {
  survey: { id: string; name: string };
  headers: string[];
  rows: HarmonizedRow[];
  /**
   * Parallel to `rows`: the columns whose value in that row is a kept «No especificado» code
   * (variables of codes), to tell it from a valid answer.
   */
  notSpecified: string[][];
  /** Rows of the whole view; `rows` holds only the requested page. */
  total: number;
  availableVariables: string[];
  selected: string[];
  selectedCount: number;
  /** Variables de la vista con códigos distintos entre ediciones sin revisar (SDI-50). */
  codeWarnings: { id: string; name: string; issueCount: number }[];
}

export type ExportFormat = 'csv' | 'parquet';
