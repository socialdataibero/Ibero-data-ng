import { useId, useRef } from 'react';
import { Icon } from '../../shared/icon/Icon';
import { PortalSearchHeader } from '../portal-search-header/PortalSearchHeader';
import { PortalDataResultsSection } from '../portal-data-results-section/PortalDataResultsSection';
import { PortalTabs } from '../../shared/portal/portal-tabs/PortalTabs';
import { usePortalData, type PortalDataType } from './usePortalData';
import { publicErrorMessage } from '../../../core/api/http';
import './portal-data.css';

export default function PortalData() {
  const searchId = useId();
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const {
    sort,
    setSort,
    searchData,
    loading,
    error,
    items,
    total,
    page,
    totalPages,
    goTo,
    sortOptions,
    lastUpdated,
    orgFilter,
    orgFilterLabel,
    clearOrgFilter,
    type,
    setType,
  } = usePortalData();
  const isDatasets = type === 'datasets';

  function handleClearOrgFilter() {
    const search = document.getElementById(searchId);
    search?.focus({ preventScroll: true });
    search?.scrollIntoView({ block: 'center' });
    clearOrgFilter();
  }

  function handlePageChange(target: number) {
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    goTo(target);
  }

  // The same results area serves both tabs: only the list it asks for changes.
  const results = (
    <>
      {error ? (
        <section className="container width-fixed" style={{ paddingBlock: '2rem' }}>
          <p role="alert" className="text-color-secondary">
            {publicErrorMessage(
              error,
              isDatasets
                ? 'No se pudieron consultar los conjuntos de datos.'
                : 'No se pudo consultar el catálogo.',
            )}{' '}
            Vuelve a enviar la búsqueda para reintentar.
          </p>
        </section>
      ) : (
        <>
          <PortalDataResultsSection
            headingRef={resultsHeading}
            total={total}
            lastUpdated={lastUpdated}
            items={items}
            loading={loading}
            countLabel={isDatasets ? 'Conjuntos de datos disponibles' : 'Análisis disponibles'}
          />

          {totalPages > 1 ? (
            <nav
              className="paginator container width-fixed"
              aria-label="Paginación"
              style={{ paddingBlock: '1rem 2rem' }}
            >
              <button
                type="button"
                className="paginator__control"
                aria-label="Página anterior"
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
              >
                <Icon name="chevron-left" size={16} />
              </button>

              <span className="paginator__page paginator__page--current" aria-current="page">
                {page}
              </span>
              <span className="text-color-secondary"> de {totalPages}</span>

              <button
                type="button"
                className="paginator__control"
                aria-label="Página siguiente"
                disabled={page >= totalPages}
                onClick={() => handlePageChange(page + 1)}
              >
                <Icon name="chevron-right" size={16} />
              </button>
            </nav>
          ) : null}
        </>
      )}
    </>
  );

  return (
    <main id="main-content" className="c-portal-data">
      <PortalSearchHeader
        title="Buscar datos"
        searchId={searchId}
        searchLabel={'Busca por tema "educación", "gasto"...'}
        sortOptions={sortOptions}
        sort={sort}
        onSortChange={setSort}
        onSearch={searchData}
        breadcrumbs={[
          { label: 'Inicio', href: '/' },
          {
            label: 'Datos',
            href: orgFilter ? (isDatasets ? '/data?type=datasets' : '/data') : undefined,
          },
          ...(orgFilter ? [{ label: orgFilterLabel ?? orgFilter }] : []),
        ]}
      />

      {orgFilter ? (
        <section className="container width-fixed" style={{ paddingBlock: '1rem 0' }}>
          <p className="text-color-secondary">
            Mostrando datos de <strong>{orgFilterLabel ?? orgFilter}</strong>.{' '}
            <button
              type="button"
              className="hyperlink c-portal-data__clear-org"
              onClick={handleClearOrgFilter}
            >
              Quitar filtro
            </button>
          </p>
        </section>
      ) : null}

      <div className="container width-fixed c-portal-data__tabs">
        <PortalTabs
          ariaLabel="Qué buscar"
          activeId={type}
          onChange={(id) => setType(id as PortalDataType)}
          items={[
            { id: 'analyses', label: 'Análisis', content: isDatasets ? null : results },
            { id: 'datasets', label: 'Conjuntos de datos', content: isDatasets ? results : null },
          ]}
        />
      </div>
    </main>
  );
}
