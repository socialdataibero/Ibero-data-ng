import { useId, useRef } from 'react';
import { Button } from 'sectei-library';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { Paginator } from '../../shared/paginator/Paginator';
import { SurveyModule } from '../../shared/survey-module/SurveyModule';
import { ConfirmDialog } from '../../shared/confirm-dialog/ConfirmDialog';
import { Filters } from '../../shared/filters/Filters';
import { FiltersBar } from '../../shared/filters/FiltersBar';
import { QuerySearch } from '../../shared/query-search/QuerySearch';
import { SURVEY_SORT_OPTIONS, type SurveySort } from '../../../core/utils/survey-list';
import { COMPACT_QUERY, useMediaQuery } from '../../../core/hooks/useMediaQuery';
import { CRUMBS, useHarmonizerHome } from './useHarmonizerHome';
import { HarmonizerHomeListSkeleton } from './HarmonizerHomeSkeleton';
import { SurveySavedNotice } from './SurveySavedNotice';
import '../../shared/cards-section/cards-section.css';
import './harmonizer-home.css';

const SEARCH_ID = 'search-surveys';

export function HarmonizerHome() {
  const sortId = useId();
  const panelSortId = useId();
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const compact = useMediaQuery(COMPACT_QUERY);
  const {
    surveys,
    isSurveyEditable,
    canCreate,
    accessError,
    total,
    unfilteredTotal,
    page,
    totalPages,
    goTo,
    filters,
    filtering,
    onSearch,
    setSort,
    clearFilters,
    filtersOpen,
    openFilters,
    closeFilters,
    filterSections,
    activeFilterCount,
    activeFilterIds,
    removeFilter,
    draftFilterIds,
    setDraftFilterIds,
    applyFilters,
    clearPanelFilters,
    matchedEditionIds,
    isExpanded,
    toggleExpanded,
    allExpanded,
    setAllExpanded,
    showsAllEditions,
    setShowAllEditions,
    loading,
    hasLoaded,
    loadError,
    pendingDelete,
    removingId,
    deleteError,
    requestRemoveSurvey,
    cancelRemoveSurvey,
    confirmRemoveSurvey,
    pendingDatasetDelete,
    removingDatasetId,
    requestRemoveDataset,
    cancelRemoveDataset,
    confirmRemoveDataset,
    downloadingDatasetId,
    downloadError,
    downloadOriginal,
  } = useHarmonizerHome();

  function handlePageChange(target: number) {
    if (target === page) return;
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
    goTo(target);
  }

  return (
    <div className="c-harmonizer-home">
      <PageHeader
        title="Armonizador de encuestas"
        crumbs={CRUMBS}
        action={
          canCreate ? (
            <div className="c-harmonizer-home__header-actions" role="group" aria-label="Acciones">
              <Button
                type="button"
                variant="secondary"
                icon="pictogram-add"
                href="/harmonizer/new-survey"
              >
                Nueva encuesta
              </Button>
              <Button
                type="button"
                variant="primary"
                icon="pictogram-file-upload"
                href="/harmonizer/upload"
              >
                Subir archivo
              </Button>
            </div>
          ) : undefined
        }
      />

      <section
        className="container width-fixed cards-section__body"
        aria-labelledby="surveys-title"
      >
        <SurveySavedNotice />
        <h2
          id="surveys-title"
          className="cards-section__subtitle m-t-0"
          ref={resultsHeading}
          tabIndex={-1}
        >
          Encuestas
          {hasLoaded && !loadError ? (
            <span className="cards-section__count" aria-live="polite">
              {filtering ? `${total} de ${unfilteredTotal}` : total}
            </span>
          ) : null}
        </h2>

        {!hasLoaded || unfilteredTotal > 0 || filtering ? (
          <div className="cards-section__tools">
            <div className="c-harmonizer-home__search-row">
              <div className="cards-section__search">
                <QuerySearch
                  id={SEARCH_ID}
                  value={filters.q}
                  onSearch={onSearch}
                  placeholder='Busca por encuesta, edición o año, por ejemplo "Censo"…'
                />
              </div>
              {/* En el celular, filtros, orden y «Desplegar todas» van juntos en el panel. */}
              {compact ? (
                <Button
                  type="button"
                  variant="secondary"
                  icon="pictogram-filter"
                  iconOnly={activeFilterCount === 0}
                  className="c-harmonizer-home__options"
                  aria-label={`Filtros y orden${activeFilterCount > 0 ? `: ${activeFilterCount} ${activeFilterCount === 1 ? 'filtro activo' : 'filtros activos'}` : ''}`}
                  onClick={openFilters}
                >
                  {activeFilterCount > 0 ? String(activeFilterCount) : null}
                </Button>
              ) : null}
            </div>

            {compact && activeFilterCount > 0 ? (
              <FiltersBar
                sections={filterSections}
                active={activeFilterIds}
                onOpen={openFilters}
                onRemove={removeFilter}
                onClear={clearPanelFilters}
                hideButton
              />
            ) : null}

            {compact ? null : (
              <div className="cards-section__bar">
                <div className="cards-section__actions">
                  <FiltersBar
                    sections={filterSections}
                    active={activeFilterIds}
                    onOpen={openFilters}
                    onRemove={removeFilter}
                    onClear={clearPanelFilters}
                    buttonClassName="c-harmonizer-home__toolbar-button"
                  />
                  {hasLoaded && surveys.length > 0 ? (
                    <Button
                      type="button"
                      variant="secondary"
                      icon={
                        allExpanded ? 'pictogram-angle-double-up' : 'pictogram-angle-double-down'
                      }
                      className="c-harmonizer-home__toolbar-button"
                      onClick={() => setAllExpanded(!allExpanded)}
                    >
                      {allExpanded ? 'Plegar todas' : 'Desplegar todas'}
                    </Button>
                  ) : null}
                </div>

                <div className="cards-section__sort">
                  <label htmlFor={sortId}>Ordenar por</label>
                  <select
                    id={sortId}
                    name="sort"
                    value={filters.sort}
                    onChange={(e) => setSort(e.target.value as SurveySort)}
                  >
                    {SURVEY_SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {accessError ? (
          <p className="c-harmonizer-home__error" role="alert">
            {accessError}
          </p>
        ) : null}

        {deleteError ? (
          <p className="c-harmonizer-home__error" role="alert">
            {deleteError}
          </p>
        ) : null}

        {downloadError ? (
          <p className="c-harmonizer-home__error" role="alert">
            {downloadError}
          </p>
        ) : null}

        {loadError ? (
          <p className="c-harmonizer-home__empty-text" role="alert">
            {loadError}
          </p>
        ) : !hasLoaded ? (
          <HarmonizerHomeListSkeleton />
        ) : surveys.length === 0 && filtering ? (
          <p className="text-color-secondary m-0" aria-busy={loading}>
            No hay encuestas que coincidan con la búsqueda o los filtros.{' '}
            <button
              type="button"
              className="hyperlink"
              onClick={() => {
                document.getElementById(SEARCH_ID)?.focus();
                clearFilters();
              }}
            >
              Quitar búsqueda y filtros
            </button>
          </p>
        ) : surveys.length === 0 ? (
          <div className="c-harmonizer-home__empty">
            <div className="c-harmonizer-home__empty-icon" aria-hidden="true">
              <span className="pictogram-layers" />
            </div>
            <p className="c-harmonizer-home__empty-title">Todavía no hay encuestas</p>
            <p className="c-harmonizer-home__empty-text">
              {canCreate
                ? 'Crea una encuesta o sube un archivo CSV o DBF para empezar a armonizar variables entre ediciones.'
                : 'Aquí verás las encuestas de tus organizaciones. Para crear una necesitas el rol de Administrador o Editor en alguna; pídeselo a quien la administra.'}
            </p>
            {canCreate ? (
              <div className="c-harmonizer-home__header-actions">
                <Button type="button" variant="secondary" href="/harmonizer/new-survey">
                  Nueva encuesta
                </Button>
                <Button type="button" variant="primary" href="/harmonizer/upload">
                  Subir archivo
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className={`c-harmonizer-home__list${loading ? ' c-harmonizer-home__list--loading' : ''}`}
            aria-busy={loading}
          >
            {surveys.map((survey) => (
              <SurveyModule
                key={survey.id}
                survey={survey}
                canEdit={isSurveyEditable(survey)}
                organizationName={survey.organization?.name}
                matchedEditionIds={matchedEditionIds(survey)}
                expanded={isExpanded(survey)}
                onToggle={() => toggleExpanded(survey)}
                showAllEditions={showsAllEditions(survey)}
                onShowAllEditions={(showAll) => setShowAllEditions(survey, showAll)}
                onDelete={requestRemoveSurvey}
                deleting={removingId === survey.id}
                onDeleteDataset={requestRemoveDataset}
                deletingDatasetId={removingDatasetId}
                onDownloadOriginal={(dataset) => void downloadOriginal(dataset)}
                downloadingDatasetId={downloadingDatasetId}
              />
            ))}
          </div>
        )}

        <Paginator page={page} totalPages={totalPages} onChange={handlePageChange} />
      </section>

      <Filters
        open={filtersOpen}
        onClose={closeFilters}
        title={compact ? 'Filtros y orden' : 'Filtros'}
        sections={filterSections}
        values={draftFilterIds}
        onChange={setDraftFilterIds}
        onApply={applyFilters}
        onClear={clearPanelFilters}
      >
        {compact ? (
          <>
            <div className="filters__section">
              <label htmlFor={panelSortId} className="filters__section-title">
                Ordenar por
              </label>
              <select
                id={panelSortId}
                name="sort"
                className="c-harmonizer-home__panel-sort"
                value={filters.sort}
                onChange={(e) => setSort(e.target.value as SurveySort)}
              >
                {SURVEY_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            {hasLoaded && surveys.length > 0 ? (
              <div className="filters__section">
                <p className="filters__section-title">Encuestas</p>
                <Button
                  type="button"
                  variant="secondary"
                  icon={allExpanded ? 'pictogram-angle-double-up' : 'pictogram-angle-double-down'}
                  className="c-harmonizer-home__panel-expand"
                  onClick={() => {
                    setAllExpanded(!allExpanded);
                    closeFilters();
                  }}
                >
                  {allExpanded ? 'Plegar todas' : 'Desplegar todas'}
                </Button>
              </div>
            ) : null}
          </>
        ) : null}
      </Filters>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Borrar encuesta"
        message={
          pendingDelete ? (
            <>
              ¿Borrar la encuesta "{pendingDelete.name}"? Se borran también sus ediciones, mapeos y
              variables canónicas. Esto no se puede deshacer.
            </>
          ) : null
        }
        confirmLabel="Borrar"
        danger
        confirming={removingId === pendingDelete?.id}
        onConfirm={() => void confirmRemoveSurvey()}
        onCancel={cancelRemoveSurvey}
      />

      <ConfirmDialog
        open={pendingDatasetDelete !== null}
        title="Borrar edición"
        message={
          pendingDatasetDelete ? (
            <>
              ¿Borrar la edición "{pendingDatasetDelete.dataset.name}" de la encuesta "
              {pendingDatasetDelete.survey.name}"? Se borran su archivo y su mapeo; las demás
              ediciones y las variables canónicas se conservan. Después puedes volver a subirla con
              el mismo nombre. Esto no se puede deshacer.
            </>
          ) : null
        }
        confirmLabel="Borrar"
        danger
        confirming={removingDatasetId === pendingDatasetDelete?.dataset.id}
        onConfirm={() => void confirmRemoveDataset()}
        onCancel={cancelRemoveDataset}
      />
    </div>
  );
}
