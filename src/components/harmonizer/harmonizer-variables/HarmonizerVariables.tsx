import { Fragment, useId, useRef, type FormEvent } from 'react';
import { Button } from 'sectei-library';
import { Link } from 'react-router-dom';
import { TableScroll } from '../../shared/table-scroll/TableScroll';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { ConfirmDialog } from '../../shared/confirm-dialog/ConfirmDialog';
import { StatusBadge } from '../../shared/status-badge/StatusBadge';
import { AlertBanner } from '../../shared/alert-banner/AlertBanner';
import { PopoverButton } from '../../shared/popover/Popover';
import { OverflowMenu, type OverflowMenuItem } from '../../shared/overflow-menu/OverflowMenu';
import { Filters } from '../../shared/filters/Filters';
import { FiltersBar } from '../../shared/filters/FiltersBar';
import { QuerySearch } from '../../shared/query-search/QuerySearch';
import { Paginator } from '../../shared/paginator/Paginator';
import { NARROW_QUERY, useMediaQuery } from '../../../core/hooks/useMediaQuery';
import { VARIABLE_SORT_OPTIONS, type VariableSort } from '../../../core/utils/variable-list';
import type {
  ComparisonStatus,
  SurveyCanonicalVariable,
} from '../../../core/models/harmonizer.model';
import { useHarmonizerVariables } from './useHarmonizerVariables';
import { HarmonizerVariablesSkeleton } from './HarmonizerVariablesSkeleton';
import '../../shared/cards-section/cards-section.css';
import './harmonizer-variables.css';

const SEARCH_ID = 'search-variables';
const formatCount = (n: number) => n.toLocaleString('es-MX');
const editionsLabel = (n: number) => `${formatCount(n)} ${n === 1 ? 'edición' : 'ediciones'}`;

const NAME_RULES =
  'De 2 a 64 caracteres; empieza con una letra; solo letras sin acento, números y guion bajo (_), sin espacios. No distingue mayúsculas: edad y EDAD son la misma variable.';

export function HarmonizerVariables() {
  const sortId = useId();
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const narrow = useMediaQuery(NARROW_QUERY);
  const view = useHarmonizerVariables();
  const {
    canEdit,
    editingId,
    readOnlyMessage,
    data,
    loading,
    loadError,
    crumbs,
    listHref,
    surveyId,
    warningCount,
    hasCatalog,
    downloadCatalog,
    downloadingCatalog,
    catalogError,
    deleteError,
    pendingDelete,
    removingId,
    cancelRemove,
    confirmRemove,
    filters,
    filtering,
    onSearch,
    setSort,
    clearFilters,
    showWarnings,
    filtersOpen,
    openFilters,
    closeFilters,
    filterSections,
    activeFilterIds,
    draftFilterIds,
    setDraftFilterIds,
    applyFilters,
    removeFilter,
    clearPanelFilters,
    results,
    pageItems,
    page,
    totalPages,
    goTo,
  } = view;

  if (loading) return <HarmonizerVariablesSkeleton />;

  const total = data?.items.length ?? 0;

  const toResults = () => {
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };

  const handlePageChange = (target: number) => {
    if (target === page) return;
    toResults();
    goTo(target);
  };

  return (
    <div className="c-harmonizer-variables">
      <PageHeader
        title="Variables canónicas"
        intro={
          data ? (
            <>
              Variables de «{data.survey.name}». Su nombre es la columna en la vista armonizada y en
              los exportados.{' '}
              <PopoverButton
                label="Cómo funciona"
                wide
                className="c-harmonizer-variables__how"
                content={
                  <>
                    <p>
                      <strong>Códigos entre ediciones</strong> compara los valores de cada variable
                      entre las ediciones que la usan, con las etiquetas de sus diccionarios. Avisa
                      cuando un mismo código significa cosas distintas, cuando una misma categoría
                      tiene otro código o cuando un código solo aparece en algunos años.
                    </p>
                    <p>
                      En <strong>Revisar</strong> ves el detalle, recodificas a códigos comunes, la
                      marcas como revisada o describes su uso en análisis (qué tipo de variable es y
                      a quién se le preguntó).
                    </p>
                    <p>Solo se pueden eliminar las variables que no mapea ninguna edición.</p>
                  </>
                }
              >
                <span className="pictogram-info" aria-hidden="true" />
                Cómo funciona
              </PopoverButton>
            </>
          ) : undefined
        }
        crumbs={crumbs}
        action={
          <div
            className="c-harmonizer-variables__header-actions"
            role="group"
            aria-label="Acciones"
          >
            {hasCatalog ? (
              <Button
                type="button"
                variant="secondary"
                icon="pictogram-file-download"
                onClick={downloadCatalog}
                disabled={downloadingCatalog}
              >
                {downloadingCatalog ? 'Descargando…' : 'Catálogo de categorías (CSV)'}
              </Button>
            ) : null}
            <Button type="button" variant="secondary" icon="pictogram-arrow-left" href={listHref}>
              Encuestas
            </Button>
          </div>
        }
      />

      <div className="container width-fixed c-harmonizer-variables__body">
        {readOnlyMessage ? <p role="status">{readOnlyMessage}</p> : null}
        {loadError ? (
          <p className="c-harmonizer-variables__error" role="alert">
            {loadError}
          </p>
        ) : data ? (
          <>
            {warningCount > 0 ? (
              <AlertBanner
                actions={
                  <Button
                    type="button"
                    variant="secondary"
                    size="small"
                    onClick={() => {
                      showWarnings();
                      toResults();
                    }}
                  >
                    Ver las {formatCount(warningCount)}
                  </Button>
                }
              >
                <strong>{formatCount(warningCount)}</strong>{' '}
                {warningCount === 1
                  ? 'variable tiene códigos distintos entre ediciones sin revisar'
                  : 'variables tienen códigos distintos entre ediciones sin revisar'}
              </AlertBanner>
            ) : null}

            {catalogError ? (
              <p className="c-harmonizer-variables__error" role="alert">
                {catalogError}
              </p>
            ) : null}
            {deleteError ? (
              <p className="c-harmonizer-variables__error" role="alert">
                {deleteError}
              </p>
            ) : null}

            <section className="c-harmonizer-variables__section" aria-labelledby="variables-title">
              <h2
                id="variables-title"
                ref={resultsHeading}
                tabIndex={-1}
                className="cards-section__subtitle c-harmonizer-variables__title"
              >
                Variables
                <span className="cards-section__count">{formatCount(total)}</span>
              </h2>

              {total === 0 ? (
                <p className="text-color-secondary m-0">
                  Esta encuesta todavía no tiene variables canónicas. Se crean al mapear una
                  edición.
                </p>
              ) : (
                <>
                  <div className="cards-section__tools">
                    <div className="cards-section__search">
                      <QuerySearch
                        id={SEARCH_ID}
                        value={filters.q}
                        onSearch={onSearch}
                        placeholder="Busca por nombre de variable, por ejemplo «EDAD»"
                      />
                    </div>
                    <div className="cards-section__bar">
                      <div className="cards-section__actions">
                        <FiltersBar
                          sections={filterSections}
                          active={activeFilterIds}
                          onOpen={openFilters}
                          onRemove={removeFilter}
                          onClear={clearPanelFilters}
                        />
                      </div>
                      <div className="cards-section__sort">
                        <label htmlFor={sortId}>Ordenar por</label>
                        <select
                          id={sortId}
                          name="sort"
                          value={filters.sort}
                          onChange={(e) => setSort(e.target.value as VariableSort)}
                        >
                          {VARIABLE_SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {filtering ? (
                    <p className="c-harmonizer-variables__results" aria-live="polite">
                      <strong>{formatCount(results.length)}</strong> de {formatCount(total)}{' '}
                      variables
                    </p>
                  ) : null}

                  {results.length === 0 ? (
                    <p className="text-color-secondary m-0">
                      No hay variables que coincidan con la búsqueda o los filtros.{' '}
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
                  ) : narrow ? (
                    <ul className="c-harmonizer-variables__list">
                      {pageItems.map((variable) => (
                        <li key={variable.id} className="c-harmonizer-variables__item">
                          <div className="c-harmonizer-variables__item-line">
                            <VariableName variable={variable} view={view} />
                            <ComparisonCell variable={variable} withRecoded={false} />
                          </div>
                          <p className="c-harmonizer-variables__item-meta">
                            <TypeText variable={variable} view={view} />
                            <UseText variable={variable} view={view} />
                            {variable.categories.length > 0 ? (
                              <span className="c-harmonizer-variables__note">Recodificada</span>
                            ) : null}
                          </p>
                          <div className="c-harmonizer-variables__item-line">
                            <EditionsMenu variable={variable} canEdit={canEdit} />
                            <RowActions variable={variable} view={view} surveyId={surveyId} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <TableScroll label="Variables canónicas">
                      <table className="table-condensed c-harmonizer-variables__table">
                        <thead>
                          <tr>
                            <th scope="col">Nombre</th>
                            <th scope="col">Tipo</th>
                            <th scope="col">Uso en análisis</th>
                            <th scope="col">Mapeada en</th>
                            <th scope="col">
                              <span className="c-harmonizer-variables__th">
                                Códigos entre ediciones
                                <PopoverButton
                                  label="Qué es Códigos entre ediciones"
                                  tooltip="Compara los códigos de la variable entre sus ediciones"
                                  content={
                                    <p>
                                      Compara los códigos de la variable entre las ediciones que la
                                      usan, con las etiquetas de sus diccionarios. Si difieren,
                                      entra a Revisar.
                                    </p>
                                  }
                                >
                                  <span className="pictogram-info" aria-hidden="true" />
                                </PopoverButton>
                              </span>
                            </th>
                            <th scope="col" className="c-harmonizer-variables__actions-cell">
                              Acciones
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageItems.map((variable) => (
                            <Fragment key={variable.id}>
                              <tr>
                                <td>
                                  <VariableName variable={variable} view={view} editable={false} />
                                </td>
                                <td>
                                  <TypeText variable={variable} view={view} />
                                </td>
                                <td>
                                  <UseText variable={variable} view={view} />
                                </td>
                                <td>
                                  <EditionsMenu variable={variable} canEdit={canEdit} />
                                </td>
                                <td>
                                  <ComparisonCell variable={variable} />
                                </td>
                                <td className="c-harmonizer-variables__actions-cell">
                                  <RowActions variable={variable} view={view} surveyId={surveyId} />
                                </td>
                              </tr>
                              {canEdit && editingId === variable.id ? (
                                <tr className="c-harmonizer-variables__rename-row">
                                  <td colSpan={6}>
                                    <RenameForm variable={variable} view={view} />
                                  </td>
                                </tr>
                              ) : null}
                            </Fragment>
                          ))}
                        </tbody>
                      </table>
                    </TableScroll>
                  )}

                  <Paginator page={page} totalPages={totalPages} onChange={handlePageChange} />
                </>
              )}
            </section>
          </>
        ) : null}
      </div>

      <Filters
        open={filtersOpen}
        onClose={closeFilters}
        title="Filtros"
        sections={filterSections}
        values={draftFilterIds}
        onChange={setDraftFilterIds}
        onApply={applyFilters}
        onClear={clearPanelFilters}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Borrar variable"
        message={
          pendingDelete ? (
            <>
              ¿Borrar la variable "{pendingDelete.name}"? Ninguna edición la usa. Esto no se puede
              deshacer.
            </>
          ) : null
        }
        confirmLabel="Borrar"
        danger
        confirming={removingId === pendingDelete?.id}
        onConfirm={() => void confirmRemove()}
        onCancel={cancelRemove}
      />
    </div>
  );
}

type View = ReturnType<typeof useHarmonizerVariables>;
interface RowProps {
  variable: SurveyCanonicalVariable;
  view: View;
}

/** Nombre (o el formulario de Renombrar), con la descripción cortada a una línea. */
/** Renombrar: las reglas del nombre van como ayuda del campo. */
function RenameForm({ variable, view }: RowProps) {
  const { editName, setEditName, editError, renaming, submitRename, cancelRename } = view;
  return (
    <form
      className="c-harmonizer-variables__rename"
      onSubmit={(e: FormEvent) => submitRename(e)}
      noValidate
    >
      <label className="c-harmonizer-variables__rename-label" htmlFor="variable-rename">
        Nuevo nombre para {variable.name}
      </label>
      <input
        id="variable-rename"
        type="text"
        value={editName}
        onChange={(e) => setEditName(e.target.value)}
        maxLength={64}
        autoFocus
        aria-invalid={!!editError}
        aria-describedby={
          editError ? 'variable-rename-error variable-rename-help' : 'variable-rename-help'
        }
      />
      <p id="variable-rename-help" className="c-harmonizer-variables__rename-help">
        {NAME_RULES} Cambia el nombre en todas las ediciones; los archivos ya descargados conservan
        el anterior.
      </p>
      {editError ? (
        <p id="variable-rename-error" className="c-harmonizer-variables__error" role="alert">
          {editError}
        </p>
      ) : null}
      <div className="c-harmonizer-variables__rename-actions">
        <Button type="submit" variant="primary" size="small" disabled={renaming}>
          {renaming ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="small"
          onClick={cancelRename}
          disabled={renaming}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}

/** Nombre con la descripción cortada a una línea; `editable`: el formulario de Renombrar va aquí. */
function VariableName({ variable, view, editable = true }: RowProps & { editable?: boolean }) {
  if (editable && view.canEdit && view.editingId === variable.id) {
    return <RenameForm variable={variable} view={view} />;
  }
  return (
    <div className="c-harmonizer-variables__name">
      <span className="c-harmonizer-variables__name-line">
        <code className="c-harmonizer-variables__truncate" title={variable.name}>
          {variable.name}
        </code>
        {variable.nameValid ? null : (
          <PopoverButton
            label={`${variable.name}: nombre fuera de reglas`}
            tooltip="Nombre fuera de reglas"
            className="c-harmonizer-variables__alert-icon"
            content={
              <p>
                Se creó antes de las reglas del nombre. Sigue funcionando, pero conviene
                renombrarla.
              </p>
            }
          >
            <span className="pictogram-alert" aria-hidden="true" />
          </PopoverButton>
        )}
      </span>
      {variable.description ? (
        <span
          className="c-harmonizer-variables__note c-harmonizer-variables__truncate"
          title={variable.description}
        >
          {variable.description}
        </span>
      ) : null}
    </div>
  );
}

function TypeText({ variable, view }: RowProps) {
  return (
    <span className="c-harmonizer-variables__secondary">
      {variable.dataType ? view.valueTypeLabel[variable.dataType] : 'Sin confirmar'}
    </span>
  );
}

function UseText({ variable, view }: RowProps) {
  const text = variable.analysis.role
    ? view.variableRoleLabel[variable.analysis.role]
    : variable.sampleRole
      ? `${view.sourceRoleLabel[variable.sampleRole]} (en el mapeo)`
      : 'Sin describir';
  const suggested =
    !variable.analysis.role && !variable.sampleRole && variable.suggestedRole
      ? `Sugerido: ${view.variableRoleLabel[variable.suggestedRole].toLowerCase()}`
      : null;
  return (
    <span className="c-harmonizer-variables__stack">
      <span
        className="c-harmonizer-variables__secondary c-harmonizer-variables__truncate"
        title={text}
      >
        {text}
      </span>
      {suggested ? (
        <span
          className="c-harmonizer-variables__note c-harmonizer-variables__truncate"
          title={suggested}
        >
          {suggested}
        </span>
      ) : null}
    </span>
  );
}

/** «N ediciones ▾»: el menú de «⋯» con un enlace por edición. */
function EditionsMenu({
  variable,
  canEdit,
}: {
  variable: SurveyCanonicalVariable;
  canEdit: boolean;
}) {
  const n = variable.usages.length;
  if (n === 0) return <span className="c-harmonizer-variables__secondary">Ninguna edición</span>;
  const items: OverflowMenuItem[] = variable.usages.map((usage) => ({
    id: usage.datasetId,
    label: usage.datasetName,
    title: usage.datasetName,
    to: `/harmonizer/datasets/${usage.datasetId}/${canEdit ? 'mapping' : 'harmonized'}`,
  }));
  return (
    <OverflowMenu
      label={`Ediciones que mapean ${variable.name}`}
      heading={`Mapeada en ${editionsLabel(n)}`}
      trigger={editionsLabel(n)}
      size="small"
      scroll
      items={items}
    />
  );
}

/** `withRecoded={false}`: en la fila apilada, «Recodificada» va en la línea de tipo y uso. */
function ComparisonCell({
  variable,
  withRecoded = true,
}: {
  variable: SurveyCanonicalVariable;
  withRecoded?: boolean;
}) {
  return (
    <span className="c-harmonizer-variables__stack c-harmonizer-variables__codes">
      <ComparisonBadge
        status={variable.comparison.status}
        issueCount={variable.comparison.issueCount}
      />
      {withRecoded && variable.categories.length > 0 ? (
        <span className="c-harmonizer-variables__note">Recodificada</span>
      ) : null}
    </span>
  );
}

/** «Revisar» (como «Mapear» en Encuestas) y «⋯» con Renombrar y Eliminar. */
function RowActions({ variable, view, surveyId }: RowProps & { surveyId: string }) {
  const { canEdit, editingId, removingId, startRename, requestRemove } = view;
  const inUse = variable.usages.length;
  return (
    <span className="c-harmonizer-variables__row-actions">
      <Link
        to={`/harmonizer/surveys/${surveyId}/variables/${variable.id}`}
        className="button button-secondary button-small"
        aria-label={`Revisar ${variable.name}: comparar sus códigos y describir su uso en análisis`}
      >
        Revisar
      </Link>
      {canEdit ? (
        <OverflowMenu
          label={`Más acciones de ${variable.name}`}
          items={[
            {
              id: 'rename',
              label: 'Renombrar',
              disabled: editingId === variable.id,
              onSelect: () => startRename(variable),
            },
            {
              id: 'delete',
              label: 'Eliminar',
              danger: true,
              disabled: inUse > 0 || removingId === variable.id,
              help:
                inUse > 0
                  ? `La ${inUse === 1 ? 'mapea 1 edición' : `mapean ${formatCount(inUse)} ediciones`}: quítala del mapeo para poder eliminarla.`
                  : undefined,
              onSelect: () => requestRemove(variable),
            },
          ]}
        />
      ) : null}
    </span>
  );
}

function ComparisonBadge({ status, issueCount }: { status: ComparisonStatus; issueCount: number }) {
  switch (status) {
    case 'warning':
      return (
        <StatusBadge variant="warning">
          Revisar: {formatCount(issueCount)} {issueCount === 1 ? 'diferencia' : 'diferencias'}
        </StatusBadge>
      );
    case 'reviewed':
      return <StatusBadge variant="success">Revisada</StatusBadge>;
    case 'ok':
      return <StatusBadge variant="success">Coinciden</StatusBadge>;
    default:
      return <span className="c-harmonizer-variables__secondary">Una sola edición</span>;
  }
}
