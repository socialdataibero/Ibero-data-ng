import { http } from '../api/http';
import { environment } from '../../environments/environment';
import type { TableColumn, TableData } from '../utils/portal-charts';

export interface CatalogOrganization {
  id: string;
  name: string;
  title?: string;
  description?: string | null;
}

export interface CatalogResource {
  id: string;
  parquet_schema?: unknown;
  [key: string]: unknown;
}

export interface CatalogPackage {
  id: string;
  name: string;
  title?: string;
  type?: string;
  notes?: string;
  metadata_modified?: string;
  metadata_created?: string;
  organization?: CatalogOrganization;
  resources?: CatalogResource[];
  recipe?: unknown;
  [key: string]: unknown;
}

export interface SearchPackagesResult {
  total: number;
  packages: CatalogPackage[];
}

export type CatalogSort = 'recent' | 'title-asc' | 'title-desc';

/** A public dataset (`GET /public/datasets`), in the same CKAN naming as the analyses. */
export interface PublicDataset {
  id: string;
  /** The slug. */
  name: string;
  title: string;
  notes: string | null;
  type: 'dataset';
  organization: CatalogOrganization;
  tags: string[];
  year: number | null;
  survey: string | null;
  period_type: string | null;
  source_org: string | null;
  source_url: string | null;
  license_id: string | null;
  revision: number;
  num_resources: number;
  metadata_created: string;
  metadata_modified: string;
}

export interface PublicDatasetLink {
  name: string;
  title: string;
  revision: number;
}

export interface PublicDatasetFile {
  id: string;
  name: string;
  filename: string;
  format: string;
  size: number;
  columns: { name: string; type: string }[] | null;
  created: string;
}

/** `GET /public/datasets/:slug`: only what is public (no owner, no private analyses or revisions). */
export interface PublicDatasetDetail extends PublicDataset {
  changelog: string | null;
  revision_of: PublicDatasetLink | null;
  superseded_by: PublicDatasetLink | null;
  resources: PublicDatasetFile[];
  analyses: { name: string; title: string }[];
}

export interface ListCatalogOrganizationsResult {
  total: number;
  items: CatalogOrganization[];
}

export const portalCatalogService = {
  searchPackages: async (
    {
      q = '',
      org = '',
      sort,
      rows = 24,
      offset = 0,
    }: { q?: string; org?: string; sort?: CatalogSort; rows?: number; offset?: number } = {},
    signal?: AbortSignal,
  ): Promise<SearchPackagesResult> => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (org) params.set('org', org);
    if (sort) params.set('sort', sort);
    params.set('limit', String(rows));
    params.set('offset', String(offset));
    const result = await http.get<{ total?: number; items?: CatalogPackage[] }>(
      `/public/catalog?${params.toString()}`,
      signal,
    );
    return { total: result.total ?? 0, packages: result.items ?? [] };
  },

  viewPackage: async (name: string, signal?: AbortSignal): Promise<CatalogPackage> => {
    const r = await http.get<{ pkg: CatalogPackage; resources?: CatalogResource[]; recipe?: unknown }>(
      `/public/catalog/${encodeURIComponent(name)}`,
      signal,
    );
    return { ...r.pkg, resources: r.resources ?? [], recipe: r.recipe ?? null };
  },

  listOrganizations: (
    {
      q = '',
      sort,
      rows = 100,
      offset = 0,
    }: { q?: string; sort?: 'name-asc' | 'name-desc'; rows?: number; offset?: number } = {},
    signal?: AbortSignal,
  ): Promise<ListCatalogOrganizationsResult> => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (sort) params.set('sort', sort);
    params.set('limit', String(rows));
    params.set('offset', String(offset));
    return http.get<ListCatalogOrganizationsResult>(`/public/organizations?${params.toString()}`, signal);
  },

  organizationCounts: (signal?: AbortSignal) =>
    http.get<Record<string, { sources: number; charts: number }>>('/public/organizations/count', signal),

  readTable: async (
    resource: CatalogResource | null | undefined,
    { limit = 500 }: { limit?: number } = {},
    signal?: AbortSignal,
  ): Promise<TableData> => {
    if (!resource?.id) throw new Error('readTable: resource has no id');
    const schema = Array.isArray(resource.parquet_schema) ? resource.parquet_schema : [];
    const types = Object.fromEntries(
      schema.map((c: { name: string; type: string }) => [c.name, c.type]),
    );

    const result = await http.get<{ columns?: string[]; rows?: Record<string, unknown>[] }>(
      `/public/catalog/${encodeURIComponent(resource.id)}/preview?limit=${limit}`,
      signal,
    );
    const columns: string[] = result.columns ?? [];
    const rows = result.rows ?? [];

    return {
      columns: columns.map((name): TableColumn => ({ id: name, type: types[name] ?? 'VARCHAR' })),
      rows,
      total: rows.length,
      source: 'duckdb',
    };
  },

  searchDatasets: (
    {
      q = '',
      org = '',
      sort,
      rows = 24,
      offset = 0,
    }: { q?: string; org?: string; sort?: CatalogSort; rows?: number; offset?: number } = {},
    signal?: AbortSignal,
  ): Promise<{ total: number; items: PublicDataset[] }> => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (org) params.set('org', org);
    if (sort) params.set('sort', sort);
    params.set('limit', String(rows));
    params.set('offset', String(offset));
    return http.get(`/public/datasets?${params.toString()}`, signal);
  },

  viewDataset: (name: string, signal?: AbortSignal) =>
    http.get<PublicDatasetDetail>(`/public/datasets/${encodeURIComponent(name)}`, signal),

  /**
   * Direct link to one file of a public dataset. It needs no session: a plain link lets the browser
   * save the file as it arrives, without holding it in memory.
   */
  datasetFileUrl: (datasetName: string, fileId: string) =>
    `${environment.apiUrl}/public/datasets/${encodeURIComponent(datasetName)}/resources/${encodeURIComponent(fileId)}/download`,

  /** Direct link to the whole result of a public analysis (no session, as `datasetFileUrl`). */
  resultUrl: (name: string) =>
    `${environment.apiUrl}/public/catalog/${encodeURIComponent(name)}/download`,

  openInVistrace: async (name: string, signal?: AbortSignal): Promise<string> => {
    const { url } = await http.get<{ url: string }>(
      `/public/catalog/${encodeURIComponent(name)}/vistrace-handoff`,
      signal,
    );
    return url;
  },
};

export function mainResource(pkg: CatalogPackage | null | undefined): CatalogResource | null {
  return pkg?.resources?.[0] ?? null;
}
