import { downloadPrepared, http } from '../api/http';
import type { QueryResult, Resource, SourceStatus } from '../models/resource.model';

const base = (organizationId: string, datasetId: string) =>
  `/organizations/${organizationId}/datasets/${datasetId}/resources`;

export const resourcesService = {
  list: (organizationId: string, datasetId: string) =>
    http.get<Resource[]>(base(organizationId, datasetId)),

  upload: (organizationId: string, datasetId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return http.post<Resource>(base(organizationId, datasetId), formData);
  },

  /**
   * Saves a harmonized view of the survey harmonizer as a resource: the server writes the
   * Parquet straight to storage (README "From the harmonizer"), so it never goes through the
   * browser or the upload's 500 MB limit.
   */
  attachHarmonized: (
    organizationId: string,
    datasetId: string,
    source: (
      { editionId: string } | { surveyId: string; variables?: string[]; hidden?: string[] }
    ) & {
      title?: string;
    },
  ) => http.post<Resource>(`${base(organizationId, datasetId)}/from-harmonizer`, source),

  /**
   * Downloads the file (members): the server gives a link valid once, and the browser saves the
   * file as it arrives, without holding it in memory. Ends when the download starts.
   */
  download: (organizationId: string, datasetId: string, resourceId: string) =>
    downloadPrepared(`${base(organizationId, datasetId)}/${resourceId}`),

  /** Changes the title it is shown by; blank takes it away and leaves the filename. */
  updateTitle: (organizationId: string, datasetId: string, resourceId: string, title: string) =>
    http.patch<Resource>(`${base(organizationId, datasetId)}/${resourceId}`, { title }),

  /** Whether the harmonizer changed after the resource was saved from it. */
  sourceStatus: (organizationId: string, datasetId: string, resourceId: string) =>
    http.get<SourceStatus>(`${base(organizationId, datasetId)}/${resourceId}/source-status`),

  runQuery: (organizationId: string, datasetId: string, resourceId: string, sql: string) =>
    http.post<QueryResult>(`${base(organizationId, datasetId)}/${resourceId}/query`, { sql }),

  vistraceHandoff: (organizationId: string, datasetId: string, resourceId: string) =>
    http.get<{ url: string }>(`${base(organizationId, datasetId)}/${resourceId}/vistrace-handoff`),
};
