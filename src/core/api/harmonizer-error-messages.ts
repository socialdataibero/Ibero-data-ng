import { CONCEPT_LABEL, type Concept } from '../models/harmonizer.model';
import { param, type ApiErrorBody } from './api-error-body';

const VALUE_TYPE_LABEL: Record<string, string> = {
  text: 'texto',
  integer: 'números enteros',
  decimal: 'números',
};

// Mirrors CANONICAL_NAME_MIN/MAX in the server's canonical-name.ts.
const CANONICAL_NAME_PROBLEM: Record<string, string> = {
  length: 'debe tener entre 2 y 64 caracteres',
  start: 'debe empezar con una letra sin acento',
  chars: 'solo puede tener letras sin acento, números y guion bajo (_), sin espacios',
};

const DBF_PROBLEM: Record<string, (body: ApiErrorBody) => string> = {
  too_short: () => 'es demasiado corto para tener encabezado',
  bad_header_size: () => 'el encabezado no tiene un tamaño válido',
  bad_field_list: () => 'la lista de columnas del encabezado no termina donde debería',
  no_columns: () => 'no tiene columnas',
  fields_exceed_record: () => 'los anchos de las columnas no caben en el largo del registro',
  truncated: (b) =>
    `está incompleto: el encabezado anuncia ${param(b, 'expectedRecords')} registros y el archivo solo trae ${param(b, 'actualRecords')}`,
};

/** What the upload form says when the source design or unit is missing (`source_info_required`). */
export const SOURCE_INFO_MISSING = {
  design: 'Falta el diseño de la fuente (censal o muestral).',
  unit: 'Falta la unidad de análisis (persona, vivienda u hogar).',
} as const;

const ROLE_TEXT: Record<string, string> = {
  weight: 'factor de expansión',
  stratum: 'estrato',
  psu: 'UPM',
  certainty: 'enumeración completa',
};

// Mirrors VARIABLE_ROLES in the server's variables/variable-role.ts.
const ANALYSIS_ROLE_TEXT: Record<string, string> = {
  category: 'categorías',
  ordinal: 'categorías ordenadas',
  dichotomous: 'sí o no',
  geographic: 'lugar',
  socioeconomic_stratum: 'estrato socioeconómico',
  key: 'llave',
  identifier: 'identificador',
  measure: 'cantidad',
};

const ANALYSIS_FIELD_TEXT: Record<string, string> = {
  role: 'el rol',
  universe: 'a quién se le preguntó',
  positiveValue: 'el valor que cuenta como «sí»',
  concept: 'el concepto',
  geoLevel: 'el nivel territorial',
  unit: 'la unidad',
  disaggregation: 'el uso para partir resultados',
  'disaggregation.cuts': 'los grupos',
  'disaggregation.maxLevel': 'el nivel más detallado',
  universeRule: '«Se pregunta a partir de»',
  'universeRule.variable': 'la variable de «Se pregunta a partir de»',
  'universeRule.min': 'el valor mínimo de «Se pregunta a partir de»',
  indicatorRule: '«La cifra cuenta a partir de»',
  'indicatorRule.variable': 'la variable de «La cifra cuenta a partir de»',
  'indicatorRule.min': 'el valor mínimo de «La cifra cuenta a partir de»',
};

/** `variable_analysis_invalid`: which field and what is wrong with it (variable-role.ts). */
function variableAnalysisInvalid(b: ApiErrorBody): string {
  const field = param(b, 'field');
  const group = /^disaggregation\.cuts\[(\d+)\]$/.exec(field);
  const name = group ? `el grupo ${Number(group[1]) + 1}` : (ANALYSIS_FIELD_TEXT[field] ?? field);
  const rule = /^(universeRule|indicatorRule)\.(variable|min)$/.exec(field);
  if (rule?.[2] === 'variable') {
    const ruleName = ANALYSIS_FIELD_TEXT[rule[1]];
    switch (param(b, 'problem')) {
      case 'self':
        return `El universo de una variable no puede depender de ella misma: elige otra en ${ruleName}.`;
      case 'unknown':
        return `La variable de ${ruleName} no es de esta encuesta.`;
      case 'not_a_number':
        return `La variable de ${ruleName} debe tener su tipo confirmado como número (Entero o Decimal) en el mapeo.`;
    }
  }
  if (rule?.[2] === 'min' && param(b, 'problem') === 'not_a_number') {
    return `El valor mínimo de ${ANALYSIS_FIELD_TEXT[rule[1]]} debe ser un número.`;
  }
  switch (param(b, 'problem')) {
    case 'required':
      return `Falta ${name}.`;
    case 'not_for_role':
      return `Con este rol no se indica ${name}.`;
    case 'role_required':
      return `Elige un rol antes de indicar ${name}.`;
    case 'unknown':
      return `El valor de ${name} no es válido.`;
    case 'label_required':
      return `Falta la etiqueta de ${name}.`;
    case 'bounds':
      return `En ${name}, el final es menor que el inicio.`;
    case 'overlap':
      return `${name.charAt(0).toUpperCase()}${name.slice(1)} se encima con el anterior o está fuera de orden.`;
    case 'open_not_last':
      return 'Solo el último grupo puede quedar abierto («y más»).';
    case 'not_a_number':
      return `Los límites de ${name} deben ser números.`;
    default:
      return b.message ?? 'El uso en análisis no es válido.';
  }
}

function sourceInfoRequired(b: ApiErrorBody): string {
  const missing = Array.isArray(b.params?.missing) ? (b.params.missing as string[]) : [];
  if (missing.includes('design') && missing.includes('unit'))
    return 'Faltan el diseño de la fuente (censal o muestral) y la unidad de análisis (persona, vivienda u hogar).';
  return missing.includes('unit') ? SOURCE_INFO_MISSING.unit : SOURCE_INFO_MISSING.design;
}

const EXPORT_TO_CSV = 'Exporta la tabla a CSV desde el programa que la creó y súbela de nuevo.';

function quoteList(values: unknown): string {
  return Array.isArray(values) ? values.map((v) => `"${String(v)}"`).join(', ') : '';
}

function csvInvalid(b: ApiErrorBody): string {
  const line = param(b, 'line');
  switch (param(b, 'problem')) {
    case 'quote_not_closed':
      return `Hay un dato que abre comillas (") y nunca las cierra, a partir de la línea ${line}. Un dato que empieza con comillas debe terminar con comillas; las comillas dentro de él se escriben dobles ("").`;
    case 'inconsistent_columns':
      return `La fila de la línea ${line} tiene ${param(b, 'rowColumns')} columnas y el encabezado tiene ${param(b, 'headerColumns')}. Revisa esa fila: puede faltar o sobrar una coma, un dato con comas debe ir entre comillas, o puede haber una comilla sin cerrar en la fila.`;
    default:
      return `No se pudo leer el archivo como CSV${line ? ` cerca de la línea ${line}` : ''}. Revisa que esté separado por comas y que cada dato entre comillas abra y cierre sus comillas.`;
  }
}

function nameInvalid(b: ApiErrorBody): string {
  const problem = CANONICAL_NAME_PROBLEM[param(b, 'problem')] ?? 'no cumple las reglas';
  const prefix = b.params?.column ? `Columna «${param(b, 'column')}»: el nombre` : 'El nombre';
  return `${prefix} «${param(b, 'name')}» no es válido, ${problem}.`;
}

function nameTaken(b: ApiErrorBody): string {
  const column = param(b, 'column');
  if (b.params?.otherColumn) {
    return `Columna «${column}»: la columna «${param(b, 'otherColumn')}» ya crea la variable «${param(b, 'existing')}» y los nombres no distinguen mayúsculas. Usa el mismo nombre o uno distinto.`;
  }
  if (column) {
    return `Columna «${column}»: ya existe la variable «${param(b, 'existing')}» y los nombres no distinguen mayúsculas. Elígela en la lista en lugar de crear «${param(b, 'name')}».`;
  }
  return `Ya existe la variable «${param(b, 'existing')}» en esta encuesta (los nombres no distinguen mayúsculas).`;
}

function variableInUse(b: ApiErrorBody): string {
  const usages = Array.isArray(b.params?.usages) ? (b.params.usages as { edition: string; column: string }[]) : [];
  const where = usages.map((u) => `«${u.edition}» (columna «${u.column}»)`).join(', ');
  return `La variable «${param(b, 'name')}» está mapeada en ${where}. Quita esos mapeos antes de borrarla.`;
}

function valueTypeMismatch(b: ApiErrorBody): string {
  const type = VALUE_TYPE_LABEL[param(b, 'expectedType')] ?? param(b, 'expectedType');
  const values = quoteList(b.params?.values);
  switch (param(b, 'source')) {
    case 'other_edition':
      return `La variable "${param(b, 'variable')}" también se usa en la edición "${param(b, 'edition')}" (columna "${param(b, 'column')}"), que tiene valores que no son ${type}: ${values}. Márcalos como No especificado en esa edición o elige el tipo Texto.`;
    case 'recoding':
      return `La variable "${param(b, 'variable')}" está confirmada como ${type}, pero con esta recodificación la edición "${param(b, 'edition')}" (columna "${param(b, 'column')}") tendría valores que no lo son: ${values}. Recodifícalos a números o cambia el tipo de la variable a Texto en el mapeo.`;
    case 'confirmed_type':
      return `El tipo confirmado de la variable "${param(b, 'variable')}" pide ${type}, pero tiene valores que no lo son: ${values}. Revisa su mapeo o cambia su tipo a Texto.`;
    default:
      return `La columna "${param(b, 'column')}" tiene valores que no son ${type}: ${values}. Márcalos como No especificado o elige el tipo Texto.`;
  }
}

function dbfNotUtf8(b: ApiErrorBody): string {
  const where = b.params?.record
    ? `registro ${param(b, 'record')}, columna «${param(b, 'column')}»`
    : `nombre de la columna ${param(b, 'columnIndex')}`;
  return `El archivo no está en UTF-8 (${where}). Elige otra codificación al subirlo, por ejemplo «Detectar automáticamente».`;
}

function dbfFieldUnsupported(b: ApiErrorBody): string {
  const column = param(b, 'column');
  const type = param(b, 'type');
  return b.params?.memo
    ? `La columna «${column}» es de tipo memo (${type}): su contenido está en un archivo aparte (.dbt o .fpt) que no se sube junto con el .dbf. ${EXPORT_TO_CSV}`
    : `La columna «${column}» es de tipo «${type}», que el armonizador no sabe leer. Solo se leen columnas de texto (C), número (N, F), fecha (D) y lógico (L). ${EXPORT_TO_CSV}`;
}

const CODEBOOK_PROBLEM: Record<string, (b: ApiErrorBody) => string> = {
  unreadable: () => 'no se pudo leer el archivo',
  no_dictionary: () =>
    'ninguna hoja tiene la columna «Mnemónico» del descriptor del INEGI. Si no es un descriptor del INEGI, usa la plantilla CSV',
  missing_variable_column: () => 'el CSV no tiene la columna «variable». Descarga la plantilla y úsala como base',
  bad_type: (b) =>
    `en la línea ${param(b, 'line')} el tipo «${param(b, 'value')}» no es válido; usa texto, entero o decimal`,
  empty: () => 'el archivo no tiene variables',
};

function recodingInvalid(b: ApiErrorBody): string {
  switch (param(b, 'problem')) {
    case 'empty_code':
      return 'Cada categoría del catálogo necesita un código.';
    case 'duplicate_code':
      return `El código «${param(b, 'code')}» aparece dos veces en el catálogo.`;
    case 'duplicate_value':
      return `El valor «${param(b, 'value')}» de la edición «${param(b, 'edition')}» tiene dos recodificaciones.`;
    case 'target_not_in_catalog':
      return `Edición «${param(b, 'edition')}»: el valor «${param(b, 'value')}» va a «${param(b, 'target')}», que no es un código del catálogo. Agrégalo al catálogo o elige otro.`;
    case 'edition_not_mapped':
      return 'Una de las ediciones ya no mapea esta variable. Recarga la página.';
    default:
      return 'La recodificación no es válida.';
  }
}

function megabytes(b: ApiErrorBody, key: string): string {
  const bytes = Number(b.params?.[key] ?? 0);
  return bytes >= 1024 ** 3
    ? `${(bytes / 1024 ** 3).toLocaleString('es-MX', { maximumFractionDigits: 1 })} GB`
    : `${Math.round(bytes / 1024 ** 2).toLocaleString('es-MX')} MB`;
}

const MESSAGES: Record<string, (b: ApiErrorBody) => string> = {
  file_required: () => 'Falta el archivo.',
  dataset_name_taken: (b) =>
    `La encuesta «${param(b, 'survey')}» ya tiene una edición llamada «${param(b, 'name')}». Usa otro nombre.`,
  csv_not_utf8: (b) =>
    `El archivo no está en UTF-8 y sus acentos se perderían (el primer carácter que no se puede leer está en la línea ${param(b, 'line')}). Vuelve a guardarlo como «CSV UTF-8» y súbelo de nuevo.`,
  csv_invalid: csvInvalid,
  csv_empty: () => 'El archivo está vacío: no tiene encabezado ni datos. Revisa que sea el archivo correcto.',
  csv_no_rows: () => 'El archivo solo tiene encabezado y ninguna fila de datos. Sube un archivo con al menos una fila.',
  dbf_invalid: (b) =>
    `No se pudo leer el archivo como DBF: ${DBF_PROBLEM[param(b, 'problem')]?.(b) ?? 'no es válido'}. Revisa que sea una tabla dBase o FoxPro (.dbf) completa.`,
  dbf_field_unsupported: dbfFieldUnsupported,
  dbf_not_utf8: dbfNotUtf8,
  dbf_no_rows: () =>
    'El archivo DBF no tiene registros, o todos están marcados como borrados. Sube un archivo con al menos un registro.',
  survey_name_required: () => 'El nombre de la encuesta no puede quedar vacío.',
  new_survey_name_required: () => 'Escribe el nombre de la encuesta nueva.',
  survey_name_taken: (b) => `Ya existe una encuesta llamada «${param(b, 'name')}».`,
  survey_not_found: () => 'La encuesta no existe.',
  survey_not_editable: () => 'Necesitas el rol Administrador o Editor en la organización de esta encuesta para modificarla. Las encuestas sin organización solo pueden ser modificadas por el administrador del sistema.',
  survey_not_deletable: () =>
    'Necesitas el rol Administrador en la organización de esta encuesta para borrarla. Las encuestas sin organización solo puede borrarlas el administrador del sistema.',
  survey_view_role_required: () =>
    'Necesitas el rol Administrador o Editor en la organización de esta encuesta para usarla en un conjunto de datos.',
  survey_org_role_required: () => 'Necesitas el rol Administrador o Editor en la organización para crear encuestas.',
  survey_organization_sysadmin_only: () =>
    'Solo el administrador del sistema puede asignar la organización de una encuesta.',
  survey_organization_already_set: () =>
    'La encuesta ya pertenece a una organización y no se puede cambiar. Recarga la página para ver sus datos actuales.',
  survey_organization_required: () => 'Selecciona una organización para la nueva encuesta.',
  organization_not_found: () => 'La organización no existe.',
  harmonizer_dataset_not_found: () => 'La edición no existe.',
  harmonizer_dataset_file_missing: () =>
    'No se encontraron los datos guardados de esta edición. Vuelve a subir el archivo.',
  canonical_variable_not_found: (b) =>
    b.params?.id ? `La variable con id «${param(b, 'id')}» no pertenece a esta encuesta.` : 'La variable no existe en esta encuesta.',
  canonical_variable_name_invalid: nameInvalid,
  canonical_variable_name_taken: nameTaken,
  canonical_variable_in_use: variableInUse,
  canonical_variable_collision: (b) => {
    const groups = Array.isArray(b.params?.groups) ? (b.params.groups as string[][]) : [];
    return `Cada variable canónica solo puede venir de una columna por edición. Estas columnas comparten variable: ${groups
      .map((g) => g.join(', '))
      .join('; ')}. Asigna una variable distinta a cada una o deja alguna sin mapear.`;
  },
  value_type_mismatch: valueTypeMismatch,
  codebook_name_required: () => 'Escribe un nombre para el diccionario.',
  codebook_name_taken: (b) =>
    `La encuesta «${param(b, 'survey')}» ya tiene un diccionario llamado «${param(b, 'name')}». Usa otro nombre.`,
  codebook_format_unsupported: () =>
    'El diccionario debe ser un libro de Excel (.xls o .xlsx) o un archivo CSV (.csv).',
  codebook_invalid: (b) =>
    `No se pudo leer el diccionario: ${CODEBOOK_PROBLEM[param(b, 'problem')]?.(b) ?? 'no es válido'}.`,
  codebook_not_found: () => 'El diccionario no existe.',
  codebook_table_not_found: (b) =>
    `El diccionario no tiene la tabla «${param(b, 'table')}».`,
  codebook_no_match: (b) =>
    `Ninguna columna de la edición «${param(b, 'edition')}» aparece en el diccionario «${param(b, 'codebook')}»${b.params?.table ? ` (tabla «${param(b, 'table')}»)` : ''}. Revisa que sea el diccionario de este archivo.`,
  recoding_invalid: recodingInvalid,
  variable_has_no_differences: (b) =>
    `La variable «${param(b, 'name')}» no tiene diferencias de códigos entre ediciones que revisar.`,
  export_format_not_supported: (b) => `Formato de exportación no admitido: «${param(b, 'format')}». Usa «csv» o «parquet».`,
  upload_too_large: (b) =>
    `El archivo pesa ${megabytes(b, 'size')} y el máximo es ${megabytes(b, 'maxBytes')}. Si es un CSV, divídelo en archivos más pequeños.`,
  dbf_too_large: (b) =>
    `Los archivos DBF pueden pesar como máximo ${megabytes(b, 'maxBytes')} y este pesa ${megabytes(b, 'size')}. ${EXPORT_TO_CSV}`,
  gzip_invalid: () =>
    'El archivo termina en .gz pero no es un archivo gzip completo. Vuelve a comprimir el CSV o súbelo sin comprimir.',
  gzip_too_large: (b) =>
    `El CSV dentro del archivo .gz pesa más de ${megabytes(b, 'maxBytes')} al descomprimirlo, que es el máximo. Divídelo en archivos más pequeños.`,
  upload_length_required: () => 'No se pudo iniciar la subida: falta el tamaño del archivo. Recarga la página e inténtalo de nuevo.',
  upload_not_found: () => 'La subida ya no existe en el servidor. Vuelve a subir el archivo.',
  upload_finished: () => 'Esta subida ya terminó y se está procesando.',
  upload_cancelled: () => 'La subida se canceló.',
  upload_expired: () => 'La subida no terminó a tiempo y se borró. Vuelve a subir el archivo.',
  harmonizer_import_not_found: () => 'No se encontró el proceso de esta subida.',
  import_interrupted: () =>
    'El servidor se detuvo varias veces mientras procesaba este archivo y la subida se canceló. Puede que el archivo sea demasiado grande para la configuración de memoria del servidor; avisa al administrador.',
  harmonized_view_empty: () => 'No hay variables mapeadas para exportar como Parquet. Mapea al menos una columna.',
  source_info_required: sourceInfoRequired,
  sample_weight_required: () =>
    'Las fuentes muestrales requieren marcar una columna como factor de expansión.',
  source_role_repeated: (b) =>
    `Solo una columna puede ser ${ROLE_TEXT[param(b, 'role')] ?? param(b, 'role')}, y la tienen: ${quoteList(b.params?.columns)}.`,
  source_role_unmapped: (b) =>
    `La columna «${param(b, 'column')}» está marcada como ${ROLE_TEXT[param(b, 'role')] ?? param(b, 'role')}, pero no está mapeada a una variable. Mapéala o quítale el rol.`,
  certainty_codes_required: (b) =>
    `La columna «${param(b, 'column')}» está marcada como enumeración completa: escribe los códigos que indican un estrato enumerado completo (por ejemplo, 1).`,
  certainty_codes_repeated: (b) =>
    `En la columna «${param(b, 'column')}», el mismo código no puede indicar enumeración completa y muestra insuficiente: ${quoteList(b.params?.codes)}.`,
  source_role_not_allowed: (b) =>
    `Solo las fuentes muestrales llevan factor de expansión, estrato, UPM o enumeración completa. Quita el rol de la columna «${param(b, 'column')}» o cambia el diseño de la edición a muestral.`,
  variable_analysis_invalid: variableAnalysisInvalid,
  variable_role_type_mismatch: (b) =>
    param(b, 'role') === 'measure'
      ? `La variable «${param(b, 'variable')}» solo puede ser una cantidad si su tipo está confirmado como número (entero o decimal) en el mapeo.`
      : `La variable «${param(b, 'variable')}» tiene códigos como valores (${ANALYSIS_ROLE_TEXT[param(b, 'role')] ?? param(b, 'role')}), así que su tipo debe ser texto o quedar sin confirmar, no ${VALUE_TYPE_LABEL[param(b, 'dataType')] ?? param(b, 'dataType')}. Cambia primero el rol o el tipo.`,
  variable_concept_taken: (b) =>
    `En la edición «${param(b, 'edition')}», las variables «${param(b, 'variable')}» y «${param(b, 'other')}» tendrían el mismo concepto, «${CONCEPT_LABEL[param(b, 'concept') as Concept] ?? param(b, 'concept')}». Sólo una puede tenerlo: quítaselo a la otra en su «Uso en análisis».`,
  variable_positive_value_unknown: (b) => {
    const known = quoteList(b.params?.known);
    return `«${param(b, 'value')}» no es un código de la variable.${known ? ` Sus códigos son: ${known}.` : ''}`;
  },
  coverage_invalid: () => 'La clave y el nombre del lugar que cubre la edición no pueden quedar en blanco.',
  missing_code_conflict: (b) => {
    const edition = (key: string) => {
      const e = b.params?.[key] as { name?: string; year?: number } | undefined;
      return `«${e?.name ?? ''}» (${e?.year ?? ''})`;
    };
    return `El código «${param(b, 'code')}» de la variable «${param(b, 'variable')}» es «No especificado» en la edición ${edition('missingIn')}, pero es una respuesta válida en ${edition('validIn')}. El recurso guarda una sola lista de códigos por variable: recodifícalo en una de las dos ediciones antes de usar la encuesta en un conjunto de datos.`;
  },
};

/** Spanish text for a harmonizer error, or null when the code is not a harmonizer one. */
export function harmonizerErrorText(body: ApiErrorBody): string | null {
  return MESSAGES[body.code ?? '']?.(body) ?? null;
}
