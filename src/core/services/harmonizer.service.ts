import { http, downloadBlob, downloadPrepared, triggerDownload } from '../api/http';
import type {
  HarmonizerSurvey,
  HarmonizerSurveyDetails,
  HarmonizerDataset,
  MappingInfo,
  MappingChoice,
  DatasetHarmonizedView,
  SurveyHarmonizedView,
  ExportFormat,
  RenamedColumn,
  UploadEncoding,
  UploadSource,
  CanonicalVariable,
  SurveyCanonicalVariables,
  ViewPage,
  CodebookList,
  CodebookSummary,
  CodebookDetail,
  DatasetCodebook,
  SavedMapping,
  VariableComparison,
  SaveRecodingPayload,
  SourceDesign,
  AnalysisUnit,
  Coverage,
  VariableAnalysis,
  HarmonizerSurveyOrganizationOption,
} from '../models/harmonizer.model';
import type { SurveySort, SurveyStatus } from '../utils/survey-list';
import { appendApiSelection, type ViewSelection } from '../utils/variable-selection';

export interface UploadDatasetPayload {
  name: string;
  year: number;
  surveyId: string;
  newSurvey?: string;
  organizationId?: string;
  /** Solo para DBF. */
  encoding?: UploadEncoding;
  design: SourceDesign;
  unit: AnalysisUnit;
}

export interface UpdateSurveyPayload {
  name?: string;
  description?: string;
  /** Vacío lo quita. */
  shortName?: string;
  /** Solo el administrador del sistema, y solo si la encuesta no tiene organización. */
  organizationId?: string;
}

export interface ListSurveysParams {
  limit?: number;
  offset?: number;
  q?: string;
  /** Ids de organización; `none` = las encuestas sin organización. Vacío = todas. */
  organizationIds?: string[];
  /** Vacío = todos los estados. */
  statuses?: SurveyStatus[];
  sort?: SurveySort;
}

export interface ListSurveysResult {
  total: number;
  items: HarmonizerSurvey[];
  /** Todas las dueñas de las encuestas legibles, sin importar los filtros. */
  organizations: HarmonizerSurveyOrganizationOption[];
}

function selectionQuery(selection: ViewSelection): string {
  const params = new URLSearchParams();
  appendApiSelection(params, selection);
  const query = params.toString();
  return query ? `?${query}` : '';
}

function pageQuery(selection: ViewSelection, { limit, offset }: ViewPage): string {
  const params = new URLSearchParams();
  appendApiSelection(params, selection);
  params.set('limit', String(limit));
  params.set('offset', String(offset));
  return `?${params.toString()}`;
}

export const harmonizerService = {
  listSurveysPaged: (
    { limit, offset, q, organizationIds, statuses, sort }: ListSurveysParams = {},
    signal?: AbortSignal,
  ) => {
    const qs = new URLSearchParams();
    if (limit !== undefined) qs.set('limit', String(limit));
    if (offset !== undefined) qs.set('offset', String(offset));
    if (q?.trim()) qs.set('q', q.trim());
    if (organizationIds?.length) qs.set('organizationId', organizationIds.join(','));
    if (statuses?.length) qs.set('status', statuses.join(','));
    if (sort) qs.set('sort', sort);
    const query = qs.toString();
    return http.get<ListSurveysResult>(`/harmonizer/surveys${query ? `?${query}` : ''}`, signal);
  },

  listSurveys: async (signal?: AbortSignal): Promise<HarmonizerSurvey[]> => {
    const { items } = await harmonizerService.listSurveysPaged({ limit: 200 }, signal);
    return items;
  },

  createSurvey: async (
    name: string,
    organizationId: string,
    description?: string,
    shortName?: string,
  ): Promise<HarmonizerSurvey> => {
    const created = await http.post<HarmonizerSurveyDetails>(
      '/harmonizer/surveys',
      { name, description, shortName, organizationId },
    );
    return { ...created, datasets: [] };
  },

  getSurvey: (surveyId: string, signal?: AbortSignal) =>
    http.get<HarmonizerSurveyDetails>(
      `/harmonizer/surveys/${surveyId}`,
      signal,
    ),

  updateSurvey: (surveyId: string, payload: UpdateSurveyPayload) =>
    http.patch<HarmonizerSurveyDetails>(
      `/harmonizer/surveys/${surveyId}`,
      payload,
    ),

  removeSurvey: (surveyId: string) => http.delete<void>(`/harmonizer/surveys/${surveyId}`),

  removeDataset: (datasetId: string) => http.delete<void>(`/harmonizer/datasets/${datasetId}`),

  updateDataset: (
    datasetId: string,
    changes: { design?: SourceDesign; unit?: AnalysisUnit; coverage?: Coverage | null },
  ) =>
    http.patch<HarmonizerDataset>(`/harmonizer/datasets/${datasetId}`, changes),

  listVariables: (surveyId: string, signal?: AbortSignal) =>
    http.get<SurveyCanonicalVariables>(`/harmonizer/surveys/${surveyId}/variables`, signal),

  saveVariableAnalysis: (
    surveyId: string,
    variableId: string,
    analysis: VariableAnalysis,
    editVersion?: number,
  ) =>
    http.put<{ id: string; name: string; analysis: VariableAnalysis; editVersion: number }>(
      `/harmonizer/surveys/${surveyId}/variables/${variableId}/analysis`,
      analysis,
      editVersion,
    ),

  renameVariable: (surveyId: string, variableId: string, name: string) =>
    http.patch<CanonicalVariable>(`/harmonizer/surveys/${surveyId}/variables/${variableId}`, {
      name,
    }),

  removeVariable: (surveyId: string, variableId: string) =>
    http.delete<void>(`/harmonizer/surveys/${surveyId}/variables/${variableId}`),

  uploadDataset: (payload: UploadDatasetPayload, file: File) => {
    const form = new FormData();
    form.append('name', payload.name);
    form.append('year', String(payload.year));
    form.append('surveyId', payload.surveyId);
    if (payload.newSurvey) form.append('newSurvey', payload.newSurvey);
    if (payload.organizationId) form.append('organizationId', payload.organizationId);
    if (payload.encoding) form.append('encoding', payload.encoding);
    form.append('design', payload.design);
    form.append('unit', payload.unit);
    form.append('file', file);
    return http.post<{
      datasetId: string;
      dataset: HarmonizerDataset;
      renamedColumns: RenamedColumn[];
      source: UploadSource;
    }>('/harmonizer/upload', form);
  },

  listCodebooks: (surveyId: string, signal?: AbortSignal) =>
    http.get<CodebookList>(`/harmonizer/surveys/${surveyId}/codebooks`, signal),

  getCodebook: (codebookId: string, signal?: AbortSignal) =>
    http.get<CodebookDetail>(`/harmonizer/codebooks/${codebookId}`, signal),

  createCodebook: (surveyId: string, name: string, file: File) => {
    const form = new FormData();
    form.append('name', name);
    form.append('file', file);
    return http.post<CodebookSummary>(`/harmonizer/surveys/${surveyId}/codebooks`, form);
  },

  removeCodebook: (codebookId: string) => http.delete<void>(`/harmonizer/codebooks/${codebookId}`),

  /** Asocia un diccionario a la edición (`null` lo quita). Sin `table`, el servidor elige la tabla. */
  setDatasetCodebook: (datasetId: string, codebookId: string | null, table?: string) =>
    http.put<DatasetCodebook>(`/harmonizer/datasets/${datasetId}/codebook`, { codebookId, table }),

  getSavedMapping: (datasetId: string, signal?: AbortSignal) =>
    http.get<SavedMapping>(`/harmonizer/datasets/${datasetId}/mapping/saved`, signal),

  getVariableComparison: (surveyId: string, variableId: string, signal?: AbortSignal) =>
    http.get<VariableComparison>(
      `/harmonizer/surveys/${surveyId}/variables/${variableId}/comparison`,
      signal,
    ),

  reviewVariable: (surveyId: string, variableId: string) =>
    http.post<VariableComparison>(`/harmonizer/surveys/${surveyId}/variables/${variableId}/review`, {}),

  clearVariableReview: (surveyId: string, variableId: string) =>
    http.delete<void>(`/harmonizer/surveys/${surveyId}/variables/${variableId}/review`),

  saveRecoding: (surveyId: string, variableId: string, payload: SaveRecodingPayload) =>
    http.put<VariableComparison>(
      `/harmonizer/surveys/${surveyId}/variables/${variableId}/recoding`,
      payload,
    ),

  /** Catálogo de categorías de las variables de la encuesta (CSV: variable, descripción, código, etiqueta). */
  downloadCatalog: async (surveyId: string): Promise<void> => {
    const { blob, filename } = await downloadBlob(`/harmonizer/surveys/${surveyId}/catalog.csv`);
    triggerDownload(blob, filename ?? 'catalogo.csv');
  },

  getMapping: (datasetId: string, signal?: AbortSignal) =>
    http.get<MappingInfo>(`/harmonizer/datasets/${datasetId}/mapping`, signal),

  saveMapping: (datasetId: string, columns: MappingChoice[], editVersion?: number) =>
    http.put<{ ok: true; datasetId: string; editVersion: number }>(
      `/harmonizer/datasets/${datasetId}/mapping`,
      { columns },
      editVersion,
    ),

  getDatasetHarmonized: (datasetId: string, page: ViewPage, signal?: AbortSignal) =>
    http.get<DatasetHarmonizedView>(
      `/harmonizer/datasets/${datasetId}/harmonized${pageQuery(null, page)}`,
      signal,
    ),

  /** Una página de la vista por encuesta; `selection`, las variables que entran (o las que no). */
  getSurveyHarmonized: (
    surveyId: string,
    selection: ViewSelection,
    page: ViewPage,
    signal?: AbortSignal,
  ) =>
    http.get<SurveyHarmonizedView>(
      `/harmonizer/surveys/${surveyId}/harmonized${pageQuery(selection, page)}`,
      signal,
    ),

  /**
   * Downloads go through `downloadPrepared`: the promise ends when the server has prepared the
   * file and the browser has started saving it (the census takes ~20 s to prepare).
   */
  downloadDatasetExport: async (datasetId: string, fmt: ExportFormat): Promise<void> => {
    await downloadPrepared(`/harmonizer/datasets/${datasetId}/harmonized.${fmt}`);
  },

  /** The uploaded CSV: the kept original, or rebuilt from what the server stored. */
  downloadDatasetOriginal: async (datasetId: string): Promise<void> => {
    await downloadPrepared(`/harmonizer/datasets/${datasetId}/original.csv`);
  },

  downloadSurveyExport: async (
    surveyId: string,
    fmt: ExportFormat,
    selection: ViewSelection = null,
  ): Promise<void> => {
    await downloadPrepared(
      `/harmonizer/surveys/${surveyId}/harmonized.${fmt}`,
      selectionQuery(selection),
    );
  },
};
