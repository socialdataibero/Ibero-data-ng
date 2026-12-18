import { useEffect, useRef } from 'react';
import { Button } from 'sectei-library';
import { PortalDatasetHeader } from '../portal-dataset-header/PortalDatasetHeader';
import { PortalChartsHeader } from '../../shared/portal/portal-charts-header/PortalChartsHeader';
import { PortalModal } from '../../shared/portal/portal-modal/PortalModal';
import { PortalChartsViewSkeleton } from './PortalChartsViewSkeleton';
import { usePortalChartsView } from './usePortalChartsView';
import { publicErrorMessage } from '../../../core/api/http';
import { portalCatalogService } from '../../../core/services/portal-catalog.service';
import './portal-charts-view.css';

export default function PortalChartsView() {
  const {
    loading,
    error,
    pkg,
    table,
    title,
    isAnalysis,
    organization,
    tabs,
    steps,
    longDate,
    mapTabs,
    labelColumn,
    modalOpen,
    setModalOpen,
    modalTab,
    setModalTab,
    modalTabs,
    openModal,
    openingVistrace,
    vistraceError,
    goToVistrace,
  } = usePortalChartsView();
  const vistraceErrorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const notice = vistraceErrorRef.current;
    if (vistraceError && notice && document.activeElement === document.body) {
      notice.focus({ preventScroll: true });
      notice.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [vistraceError]);

  if (loading) {
    return <PortalChartsViewSkeleton />;
  }

  if (error || !pkg) {
    return (
      <main id="main-content">
        <section className="container width-fixed" style={{ paddingBlock: '3rem' }}>
          <p role="alert" className="text-color-secondary">
            {error
              ? publicErrorMessage(error, 'No se pudieron cargar los datos. Intenta de nuevo más tarde.')
              : 'No se encontró el conjunto solicitado en el catálogo.'}
          </p>
        </section>
      </main>
    );
  }

  return (
    <main id="main-content">
      <PortalDatasetHeader
        title={title}
        label={isAnalysis ? 'Análisis' : 'Datos'}
        source={organization.title || organization.name || 'Portal de datos'}
        institution={organization.title || organization.name || ''}
        lastUpdated={longDate(pkg.metadata_modified)}
        breadcrumbs={[
          { label: 'Inicio', href: '/' },
          { label: 'Datos', href: '/data' },
          { label: title },
        ]}
      />

      <section className="container width-fixed" style={{ paddingBlock: '2rem' }}>
        {tabs.length > 0 ? (
          <PortalChartsHeader
            /* The page title is already the h1 right above: this heading names the section instead. */
            title={isAnalysis ? 'Resultados del análisis' : 'Gráficas de los datos'}
            titleHighlight={isAnalysis ? 'Resultados ' : 'Gráficas '}
            tabs={mapTabs(tabs)}
            onAction={() => {
              openModal('table');
            }}
          />
        ) : (
          <p className="text-color-secondary">
            Este recurso no tiene columnas que se puedan graficar automáticamente. Tiene {table?.total ?? 0} registros — puedes
            revisarlos en la tabla de datos.
          </p>
        )}

        <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '1rem' }}>
          {steps.length > 0 ? (
            <button
              type="button"
              className="hyperlink portal-charts-view__recipe-action"
              onClick={() => openModal('recipe')}
            >
              Ver cómo se hizo este análisis
            </button>
          ) : null}
          <Button type="button" variant="secondary" onClick={goToVistrace} disabled={openingVistrace}>
            {openingVistrace ? 'Abriendo…' : 'Abrir en vistrace'}
          </Button>
          {/* A plain link: the browser saves the result as it arrives, with no session. */}
          <Button
            variant="secondary"
            icon="pictogram-file-download"
            className="portal-charts-view__download"
            href={portalCatalogService.resultUrl(pkg.name)}
          >
            Descargar resultado
          </Button>
        </div>
        {vistraceError ? (
          <p ref={vistraceErrorRef} role="alert" tabIndex={-1} className="portal-charts-view__handoff-error">
            {vistraceError}
          </p>
        ) : null}

        <p className="text-color-secondary text-size-2" style={{ marginTop: '1rem' }}>
          {table?.total ?? 0} registros · {(table?.columns ?? []).length} columnas ·{' '}
          {table?.source === 'duckdb' ? 'DuckDB sobre Parquet' : 'DataStore'} ·{' '}
          {(table?.columns ?? []).map((c) => labelColumn(c.id)).join(', ')}
        </p>
      </section>

      <PortalModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        tabs={modalTabs}
        activeId={modalTab}
        onTabChange={(tabId) => setModalTab(tabId)}
      />
    </main>
  );
}
