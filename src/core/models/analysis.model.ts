import type { DatasetVisibility } from './dataset.model';

export type OpName = 'join' | 'group_by' | 'aggregate' | 'compute' | 'percentage' | 'filter' | 'sort' | 'limit';

export interface OpDef {
  kind: string;
  description: string;
  params: string[];
}

export type OpCatalog = Record<OpName, OpDef>;

export interface Step {
  op: OpName;
  params: Record<string, unknown>;
}

export interface PreviewResult {
  columns: string[];
  rows: Record<string, unknown>[];
  rowCount: number;
}

/** One page of a saved analysis result (SDI-142). */
export interface AnalysisDataPage extends PreviewResult {
  totalRows: number;
  offset: number;
  limit: number;
  truncated: boolean;
}

export type AnalysisStatus = 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED';

/** What the UI shows for each status; the API values stay in English. */
export const ANALYSIS_STATUS_LABEL: Record<AnalysisStatus, string> = {
  PENDING: 'Pendiente',
  RUNNING: 'En proceso',
  DONE: 'Listo',
  FAILED: 'Falló',
};

export type AnalysisOrigin = 'IBERO' | 'VISTRACE' | 'TEMPLATE';

/** Chip shown next to analyses that were not built step by step in Ibero Data (which needs no chip). */
export const ANALYSIS_ORIGIN_LABEL: Record<AnalysisOrigin, string | null> = {
  IBERO: null,
  VISTRACE: 'vistrace',
  TEMPLATE: 'plantilla',
};

export interface Analysis {
  id: string;
  /** Bumped on every save; sent back in If-Match so a stale save gets 409 stale_edit. */
  editVersion?: number;
  datasetId: string;
  sourceResourceId: string;
  title: string;
  slug: string;
  folder: string;
  description?: string | null;
  visibility: DatasetVisibility;
  recipe: Step[];
  origin: AnalysisOrigin;
  status: AnalysisStatus;
  errorMessage?: string | null;
  resultStorageKey?: string | null;
  resultRowCount?: number | null;
  resultColumns?: { name: string; type: string }[] | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}
