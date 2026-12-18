import { useParams } from 'react-router-dom';
import { usePortalRequest } from '../../../core/hooks/usePortalRequest';
import { isNotFound } from '../../../core/api/http';
import {
  portalCatalogService,
  type PublicDatasetDetail,
} from '../../../core/services/portal-catalog.service';
import { PERIOD_TYPE_OPTIONS, SURVEY_OPTIONS } from '../../../core/models/dataset.model';
import { sizeInMegabytes } from '../../../core/utils/file-size';

export interface DatasetFileRow {
  id: string;
  name: string;
  /** Format, size and columns, as one line. */
  detail: string;
  url: string;
}

export interface DatasetInfoRow {
  label: string;
  value: string;
  href?: string;
  /** The link leaves the portal. */
  external?: boolean;
}

function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function fileRows(dataset: PublicDatasetDetail): DatasetFileRow[] {
  return dataset.resources.map((file) => {
    const columns = file.columns?.length;
    const parts = [
      file.name !== file.filename ? file.filename : null,
      file.format.toUpperCase(),
      sizeInMegabytes(file.size),
      columns ? `${columns} ${columns === 1 ? 'columna' : 'columnas'}` : null,
    ];
    return {
      id: file.id,
      name: file.name,
      detail: parts.filter(Boolean).join(' · '),
      url: portalCatalogService.datasetFileUrl(dataset.name, file.id),
    };
  });
}

function infoRows(dataset: PublicDatasetDetail): DatasetInfoRow[] {
  const organization = dataset.organization.title || dataset.organization.name;
  const rows: (DatasetInfoRow | null)[] = [
    {
      label: 'Organización',
      value: organization,
      href: `/data?type=datasets&org=${encodeURIComponent(dataset.organization.name)}`,
    },
    dataset.source_org
      ? {
          label: 'Fuente',
          value: dataset.source_org,
          href: dataset.source_url ?? undefined,
          external: Boolean(dataset.source_url),
        }
      : dataset.source_url
        ? { label: 'Fuente', value: dataset.source_url, href: dataset.source_url, external: true }
        : null,
    dataset.year ? { label: 'Año', value: String(dataset.year) } : null,
    dataset.survey
      ? {
          label: 'Encuesta',
          value: SURVEY_OPTIONS.find((o) => o.value === dataset.survey)?.label ?? dataset.survey,
        }
      : null,
    dataset.period_type
      ? {
          label: 'Periodicidad',
          value:
            PERIOD_TYPE_OPTIONS.find((o) => o.value === dataset.period_type)?.label ??
            dataset.period_type,
        }
      : null,
    dataset.tags.length > 0 ? { label: 'Etiquetas', value: dataset.tags.join(', ') } : null,
    dataset.license_id ? { label: 'Licencia', value: dataset.license_id } : null,
    { label: 'Versión', value: String(dataset.revision) },
    dataset.revision_of
      ? {
          label: 'Versión anterior',
          value: dataset.revision_of.title,
          href: `/data/datasets/${encodeURIComponent(dataset.revision_of.name)}`,
        }
      : null,
    dataset.changelog ? { label: 'Cambios en esta versión', value: dataset.changelog } : null,
    { label: 'Publicado', value: longDate(dataset.metadata_created) },
  ];
  return rows.filter((row): row is DatasetInfoRow => row !== null);
}

/** A public dataset in the portal (`/data/datasets/:slug`): its files to download and its analyses. */
export function usePortalDatasetView() {
  const { slug = '' } = useParams();
  const { data, loading, error } = usePortalRequest(
    ({ signal }) => portalCatalogService.viewDataset(slug, signal),
    [slug],
  );

  return {
    loading,
    dataset: data,
    // A private dataset answers 404 like one that does not exist: the page cannot tell them apart.
    notFound: isNotFound(error),
    error: isNotFound(error) ? null : error,
    organization: data ? data.organization.title || data.organization.name : '',
    lastUpdated: data ? longDate(data.metadata_modified) : '',
    files: data ? fileRows(data) : [],
    info: data ? infoRows(data) : [],
    analyses: (data?.analyses ?? []).map((analysis) => ({
      ...analysis,
      href: `/data/view?id=${encodeURIComponent(analysis.name)}`,
    })),
    newerVersion: data?.superseded_by
      ? {
          title: data.superseded_by.title,
          href: `/data/datasets/${encodeURIComponent(data.superseded_by.name)}`,
        }
      : null,
  };
}
