import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  portalCatalogService,
  type CatalogPackage,
  type CatalogSort,
  type PublicDataset,
} from '../../../core/services/portal-catalog.service';
import { usePortalRequest } from '../../../core/hooks/usePortalRequest';
import cardMotif1 from '../../../assets/card-motif-1.png';
import cardMotif2 from '../../../assets/card-motif-2.png';
import cardMotif3 from '../../../assets/card-motif-3.png';
import type { PortalDataResultItem } from '../portal-data-results-section/PortalDataResultsSection';
import type { PortalSortOption } from '../portal-search-header/usePortalSearchHeader';

const IMAGES = [cardMotif1, cardMotif2, cardMotif3];
const PAGE_SIZE = 10;

const SORT_OPTIONS: PortalSortOption[] = [
  { value: 'relevancia', label: 'Relevancia' },
  { value: 'az', label: 'De la A a la Z' },
  { value: 'za', label: 'De la Z a la A' },
];

const SORT_TO_BACKEND: Record<string, CatalogSort> = {
  relevancia: 'recent',
  az: 'title-asc',
  za: 'title-desc',
};

function yearOf(pkg: CatalogPackage): number | null {
  const date = pkg.metadata_modified ?? pkg.metadata_created;
  const year = date ? new Date(date).getFullYear() : null;
  return Number.isFinite(year) ? year : null;
}

/** What `/data` lists: public analyses (the default, as before) or public datasets (`?type=datasets`). */
export type PortalDataType = 'analyses' | 'datasets';

function lastUpdatedOf(packages: { metadata_modified?: string }[]): string {
  const dates = packages
    .map((p) => p.metadata_modified)
    .filter(Boolean)
    .sort();
  const last = dates.at(-1);
  if (!last) return '';
  return new Date(last).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function packageToCard(pkg: CatalogPackage, index: number): PortalDataResultItem {
  const organization = pkg.organization ?? { id: '', name: '' };
  const isAnalysis = pkg.type === 'analysis';

  return {
    id: pkg.id,
    imageSrc: IMAGES[index % IMAGES.length],
    imageAlt: '',
    title: pkg.title || pkg.name,
    label: isAnalysis ? 'Análisis' : 'Datos',
    source: organization.title || organization.name || 'Sin organización',
    year: yearOf(pkg) ?? undefined,
    institutions: pkg.notes ? pkg.notes.slice(0, 60) : undefined,
    href: `/data/view?id=${encodeURIComponent(pkg.name)}`,
  };
}

function datasetToCard(dataset: PublicDataset, index: number): PortalDataResultItem {
  const files = dataset.num_resources === 1 ? '1 archivo' : `${dataset.num_resources} archivos`;
  return {
    id: dataset.id,
    imageSrc: IMAGES[index % IMAGES.length],
    imageAlt: '',
    title: dataset.title || dataset.name,
    label: 'Conjunto de datos',
    source: dataset.organization.title || dataset.organization.name,
    year: dataset.year ?? new Date(dataset.metadata_modified).getFullYear(),
    institutions: dataset.notes ? `${files} · ${dataset.notes.slice(0, 60)}` : files,
    href: `/data/datasets/${encodeURIComponent(dataset.name)}`,
  };
}

interface Results {
  total: number;
  items: PortalDataResultItem[];
  /** Organization of the first result, to name the `org` filter. */
  firstOrganization: string | null;
  lastUpdated: string;
}

export function usePortalData() {
  const [searchParams, setSearchParams] = useSearchParams();
  const orgFilter = searchParams.get('org') ?? '';
  const type: PortalDataType = searchParams.get('type') === 'datasets' ? 'datasets' : 'analyses';
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [retryCount, setRetryCount] = useState(0);
  const [sort, setSort] = useState('relevancia');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, orgFilter, sort, type]);

  const { data, loading, error } = usePortalRequest<Results>(
    async ({ signal }) => {
      const params = {
        q: query,
        org: orgFilter,
        sort: SORT_TO_BACKEND[sort],
        rows: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      };
      if (type === 'datasets') {
        const { total, items } = await portalCatalogService.searchDatasets(params, signal);
        return {
          total,
          items: items.map(datasetToCard),
          firstOrganization: items[0]
            ? items[0].organization.title || items[0].organization.name
            : null,
          lastUpdated: lastUpdatedOf(items),
        };
      }
      const { total, packages } = await portalCatalogService.searchPackages(params, signal);
      const organization = packages[0]?.organization;
      return {
        total,
        items: packages.map(packageToCard),
        firstOrganization: organization ? (organization.title ?? organization.name) : null,
        lastUpdated: lastUpdatedOf(packages),
      };
    },
    [query, orgFilter, sort, page, type, retryCount],
  );

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items = useMemo(() => data?.items ?? [], [data]);

  const orgFilterLabel = orgFilter ? (data?.firstOrganization ?? orgFilter) : null;

  const setType = (next: PortalDataType) => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (next === 'datasets') params.set('type', 'datasets');
      else params.delete('type');
      return params;
    });
  };

  const clearOrgFilter = () => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      params.delete('org');
      return params;
    });
  };

  const goTo = (target: number) => setPage(Math.min(Math.max(1, target), totalPages));

  function searchData(nextQuery: string) {
    if (error && nextQuery === query) {
      setRetryCount((count) => count + 1);
    }
    setQuery(nextQuery);
  }

  return {
    query,
    searchData,
    sort,
    setSort,
    loading,
    error,
    items,
    total,
    page,
    totalPages,
    goTo,
    sortOptions: SORT_OPTIONS,
    type,
    setType,
    lastUpdated: data?.lastUpdated ?? '',
    orgFilter: orgFilter || null,
    orgFilterLabel,
    clearOrgFilter,
  };
}
