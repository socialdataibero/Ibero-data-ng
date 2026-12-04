import { useRef } from 'react';
import { Icon } from '../../shared/icon/Icon';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { PortalCatalogSection } from '../portal-catalog-section/PortalCatalogSection';
import { usePortalTopics } from './usePortalTopics';
import './portal-topics.css';
import { publicErrorMessage } from '../../../core/api/http';

export default function PortalTopics() {
  const results = useRef<HTMLParagraphElement>(null);
  const {
    catalog,
    total,
    loading,
    error,
    sort,
    setSort,
    searchTopics,
    page,
    totalPages,
    pageNumbers,
    goTo,
  } = usePortalTopics();

  function handlePageChange(target: number) {
    if (target === page) return;
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    goTo(target);
  }

  return (
    <main id="main-content" className="c-portal-topics">
      <PageHeader
        title="Temas"
        intro="Los temas son las categorías en las que se han agrupado los datos para facilitar su consulta. Cada tema tiene una o más fuentes de datos asociadas. Busca por tema o por fuente de datos:"
        crumbs={[{ label: 'Inicio', href: '/' }, { label: 'Temas' }]}
      />

      <PortalCatalogSection
        items={catalog}
        total={total}
        sort={sort}
        onSortChange={setSort}
        onSearch={searchTopics}
        searchLabel="Buscar tema"
        countLabel="Temas"
        resultsRef={results}
        loading={loading}
        errorMessage={error ? publicErrorMessage(error, 'No se pudieron cargar los temas.') : undefined}
      />

      {!error && totalPages > 1 ? (
        <nav className="paginator container width-fixed" aria-label="Paginación">
          <button
            type="button"
            className="paginator__control"
            aria-label="Página anterior"
            disabled={page <= 1}
            onClick={() => handlePageChange(page - 1)}
          >
            <Icon name="chevron-left" size={16} />
          </button>

          <ul className="paginator__list">
            {pageNumbers.map((number) => (
              <li key={number}>
                <button
                  type="button"
                  className={`paginator__page${
                    number === page ? ' paginator__page--current' : ''
                  }`}
                  aria-label={`Página ${number}`}
                  aria-current={number === page ? 'page' : undefined}
                  onClick={() => handlePageChange(number)}
                >
                  {number}
                </button>
              </li>
            ))}
          </ul>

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
    </main>
  );
}
