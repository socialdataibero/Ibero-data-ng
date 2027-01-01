import { param, type ApiErrorBody } from './api-error-body';

const VALUE_TYPE_NAMES: Record<string, string> = {
  integer: 'un número entero',
  number: 'un número',
  date: 'una fecha (AAAA-MM-DD)',
  timestamp: 'una fecha y hora',
  boolean: 'verdadero o falso',
};

const STEP_FIELD_MISSING: Record<string, string> = {
  filter_column_required: 'Falta elegir la columna en el paso «Filtrar filas».',
  filter_operator_required: 'Falta elegir el operador en el paso «Filtrar filas».',
  aggregate_column_required: 'Falta elegir la columna en el paso «Calcular».',
  aggregate_function_required: 'Falta elegir la función en el paso «Calcular».',
  aggregate_result_name_required: 'Falta el nombre del resultado en el paso «Calcular».',
  compute_left_required: 'Falta la columna A en el paso «Crear columna».',
  compute_right_required: 'Falta la columna B (o el número) en el paso «Crear columna».',
  compute_result_name_required: 'Falta el nombre del resultado en el paso «Crear columna».',
  join_resource_required: 'Falta elegir el recurso en el paso «Cruzar con otro recurso».',
  join_alias_required: 'Falta el alias en el paso «Cruzar con otro recurso».',
  join_type_required: 'Falta elegir el tipo de cruce en el paso «Cruzar con otro recurso».',
  join_on_left_required: 'Falta la columna de este recurso en el paso «Cruzar con otro recurso».',
  join_on_right_required: 'Falta la columna del otro recurso en el paso «Cruzar con otro recurso».',
  percentage_reference_required: 'Falta elegir la agregación de referencia en el paso «Convertir a porcentaje».',
  percentage_result_name_required: 'Falta el nombre del resultado en el paso «Convertir a porcentaje».',
  sort_column_required: 'Falta elegir la columna en el paso «Ordenar».',
  sort_direction_required: 'Falta elegir la dirección en el paso «Ordenar».',
  limit_rows_required: 'Falta el número de filas en el paso «Limitar filas».',
  limit_rows_invalid: 'El número de filas en «Limitar filas» debe ser mayor que 0.',
  group_by_columns_required: 'El paso «Agrupar por» necesita al menos una columna.',
};

const CODE_MESSAGES: Record<string, string> = {
  ...STEP_FIELD_MISSING,
  unknown_operation: 'El análisis tiene un paso que no se reconoce.',
  group_by_multiple: 'Usa un solo paso «Agrupar por» con todas las columnas que necesitas.',
  query_timeout: 'La consulta tardó demasiado y se detuvo. Prueba filtrando los datos o usando menos columnas.',
  server_busy: 'El servidor está atendiendo otras consultas. Inténtalo de nuevo en un momento.',
  operator_not_allowed: 'El operador elegido en «Filtrar filas» no está permitido.',
  aggregate_function_not_allowed: 'La función elegida en «Calcular» no está permitida.',
  count_distinct_requires_column: '«Contar distintos» necesita una columna.',
  join_type_not_allowed: 'El tipo de cruce elegido no está permitido.',
  duplicate_join_alias: 'Dos cruces usan el mismo alias, o el alias está reservado. Usa otro.',
  sort_direction_not_allowed: 'La dirección de orden elegida no está permitida.',
  percentage_reference_not_found: 'El porcentaje debe referirse a una agregación del análisis.',
  resource_not_found: 'El recurso ya no existe en este conjunto de datos.',
  public_analysis_not_found: 'Ese análisis no existe o ya no es público.',
  analysis_not_found: 'El análisis ya no existe.',
  analysis_slug_taken: 'Ese slug ya está en uso; prueba con otro.',
  analysis_result_not_ready: 'Este análisis todavía no tiene un resultado listo.',
  analysis_from_vistrace: 'Este análisis se hizo en vistrace; ábrelo ahí para editarlo.',
  analysis_not_from_vistrace: 'Este análisis se hizo con el constructor de pasos; guárdalo como un análisis nuevo.',
  vistrace_recipe_missing: 'Este análisis no tiene una receta de vistrace.',
  vistrace_recipe_invalid: 'La receta de vistrace no es válida.',
  invalid_parquet: 'El resultado de vistrace no es un archivo Parquet válido.',
  // Analysis templates (demo).
  template_not_found: 'La plantilla elegida no está disponible.',
  template_no_metadata:
    'Este recurso no trae del armonizador la descripción de sus variables (uso en análisis, etiquetas, no especificados). Vuelve a usarlo desde el armonizador con «Usar en un conjunto de datos».',
  template_edition_required: 'Este archivo junta varias ediciones: elige una para el análisis.',
  template_edition_unknown: 'La edición elegida no es de este archivo.',
  template_input_unavailable: 'Ninguna variable de este recurso sirve para esta plantilla.',
  template_input_required: 'Falta elegir una variable.',
  template_input_unknown: 'Esa variable no está en la edición elegida o no tiene uso en análisis.',
  template_too_many_cells:
    'Esta combinación produciría demasiadas celdas. Quita un cruce o elige un grupo con menos categorías.',
  template_too_many_breakdowns: 'Elige como máximo tres cruces.',
  template_breakdown_unavailable: 'Esa variable no se puede usar para cruzar.',
  template_factor_required: 'Esta fuente es una muestra y no tiene un factor de expansión declarado.',
  template_variable_in_two_roles:
    'Una misma variable no puede ser lo que se mide y también el grupo que parte el resultado.',
  template_preset_and_parts: 'Elige una opción ya armada o arma la tuya, no las dos cosas.',
  template_preset_unavailable: 'A esta edición le falta alguna variable de esa opción.',
  template_condition_or_measure: 'Una brecha compara una condición o una medida, no las dos.',
  template_compare_categories: 'Elige dos grupos distintos para comparar.',
  template_condition_not_yes: 'Las combinaciones cruzan el «sí» de cada pregunta, no otras respuestas.',
  template_criterion_unavailable: 'Esta edición no tiene las variables de esa definición de población indígena.',
  template_criterion_not_allowed: 'Esa opción ya tiene su propia población: no lleva otro criterio.',
  resource_file_missing: 'El archivo de este recurso ya no está en el almacenamiento.',
};

// Same labels as OP_LABELS in the analysis builder, for the steps that run row by row.
const ROW_STEP_LABELS: Record<string, string> = {
  group_by: 'Agrupar por',
  filter: 'Filtrar filas',
  aggregate: 'Calcular',
  compute: 'Crear columna',
};

const DUCKDB_REASON_MESSAGES: Record<string, string> = {
  incompatible_types: 'El análisis combina columnas o valores de tipos que no son compatibles. Revisa los filtros, cruces y operaciones.',
  syntax_error: 'La consulta SQL tiene un error de sintaxis.',
  unknown_table: 'La consulta usa una tabla o función que no existe. La tabla de datos se llama data.',
  out_of_memory: 'El análisis necesita más memoria de la disponible. Reduce los datos con filtros o una muestra más chica.',
  io_error: 'No se pudo leer o escribir el archivo de datos. Intenta de nuevo; si sigue fallando, avisa al equipo.',
  unknown: 'No se pudo procesar el análisis. Revisa los filtros y operaciones; si sigue fallando, avisa al equipo.',
};

function duckDbMessage(body: ApiErrorBody): string {
  const reason = body.reason;
  if (reason === 'invalid_value') {
    const expected = VALUE_TYPE_NAMES[param(body, 'expectedType')] ?? 'del tipo que guarda la columna';
    return `El valor «${param(body, 'value')}» no es ${expected}, que es lo que guarda la columna. Corrige el valor en el filtro u operación.`;
  }
  if (reason === 'unknown_column') {
    return `La columna «${param(body, 'column')}» no existe en los datos. Revisa los nombres de columna del análisis.`;
  }
  return DUCKDB_REASON_MESSAGES[reason ?? 'unknown'] ?? DUCKDB_REASON_MESSAGES.unknown;
}

/** Spanish text for an analysis error, or null when the code is not an analysis one. */
export function analysisErrorText(body: ApiErrorBody): string | null {
  if (body.code === 'aggregate_result_not_allowed') {
    const step = ROW_STEP_LABELS[param(body, 'op')] ?? param(body, 'op');
    return `«${param(body, 'column')}» es el resultado de «Calcular» y no se puede usar en «${step}». Elige una columna del archivo o una hecha con «Crear columna».`;
  }
  if (body.code === 'star_requires_count') {
    return `«* (todas las filas)» solo funciona con COUNT en «Calcular», no con ${param(body, 'func')}. Elige una columna.`;
  }
  if (body.code === 'sort_column_not_grouped') {
    return `No se puede ordenar por «${param(body, 'column')}»: cuando el análisis agrupa o calcula, solo se puede ordenar por una columna de «Agrupar por» o por un resultado de «Calcular» o «Convertir a porcentaje».`;
  }
  if (body.code === 'template_input_count') {
    return `Elige entre ${param(body, 'min')} y ${param(body, 'max')} condiciones.`;
  }
  if (body.code === 'template_condition_kind') {
    return param(body, 'expected') === 'rangos'
      ? `«${param(body, 'variable')}» es una medida: arma la condición con un rango.`
      : `«${param(body, 'variable')}» no es una medida: arma la condición con sus valores.`;
  }
  if (body.code === 'template_condition_value_unknown') {
    return `Uno de los valores elegidos no es una respuesta válida de «${param(body, 'variable')}».`;
  }
  if (body.code === 'template_input_role_mismatch') {
    return `«${param(body, 'variable')}» no se puede usar aquí: esta plantilla necesita otro tipo de variable.`;
  }
  if (body.code === 'template_universe_variable_missing') {
    return `El universo de «${param(body, 'variable')}» depende de «${param(body, 'universeVariable')}», que no está en este recurso. Vuelve a usar la vista armonizada en el conjunto de datos incluyendo esa variable.`;
  }
  if (body.code === 'template_too_many_categories') {
    return `«${param(body, 'variable')}» tiene ${param(body, 'categories')} categorías y aquí se admiten hasta ${param(body, 'max')}.`;
  }
  if (body.code === 'variable_metadata_invalid') {
    const path = param(body, 'path');
    const missing = /^the file has no column "(.*)"$/.exec(param(body, 'problem'));
    if (missing) return `El archivo no tiene la columna «${missing[1]}» que describe el JSON (en ${path}).`;
    return path
      ? `La descripción de las variables no tiene el formato esperado. Revisa ${path}.`
      : 'La descripción de las variables no tiene el formato esperado.';
  }
  if (body.code === 'unknown_columns') {
    return `Estas columnas no existen en los recursos: ${param(body, 'columns')}.`;
  }
  if (body.reason) return duckDbMessage(body);
  return CODE_MESSAGES[body.code ?? ''] ?? null;
}
