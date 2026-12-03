import { TableScroll } from '../../shared/table-scroll/TableScroll';
import { Button } from 'sectei-library';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { StatusBadge } from '../../shared/status-badge/StatusBadge';
import { Paginator } from '../../shared/paginator/Paginator';
import { HarmonizerViewContentSkeleton } from './HarmonizerViewSkeleton';
import { PAGE_SIZES, SURVEY_ORIGIN_COLUMNS, useHarmonizerView } from './useHarmonizerView';
import './harmonizer-view.css';

const formatCount = (n: number) => n.toLocaleString('es-MX');

function originClass(index: number, originCount: number): string | undefined {
  if (index >= originCount) return undefined;
  return index === originCount - 1
    ? 'c-harmonizer-view__origin c-harmonizer-view__origin-end'
    : 'c-harmonizer-view__origin';
}

export function HarmonizerView() {
  const {
    canEdit,
    datasetId,
    surveyId,
    datasetView,
    surveyView,
    loading,
    refreshing,
    loadError,
    downloading,
    downloadError,
    headers,
    originCount,
    rows,
    notSpecified,
    total,
    firstRow,
    lastRow,
    page,
    totalPages,
    goToPage,
    pageSize,
    setPageSize,
    title,
    isSelected,
    toggleVariable,
    download,
    attachOpen,
    attachQuery,
    setAttachQuery,
    attachResults,
    attachSearching,
    attachTarget,
    attaching,
    attachError,
    attachedTo,
    openAttach,
    closeAttach,
    selectAttachTarget,
    confirmAttach,
    crumbs,
    listHref,
  } = useHarmonizerView();

  const selectedCount = surveyView?.selectedCount ?? datasetView?.selectedCount ?? 0;
  const availableCount =
    surveyView?.availableVariables.length ?? datasetView?.availableVariables.length ?? 0;

  const intro =
    !loadError && datasetView ? (
      <>
        Edición <strong>{title}</strong> · encuesta{' '}
        <strong>{datasetView.dataset.surveyName}</strong>
      </>
    ) : !loadError && surveyView ? (
      <>
        Encuesta <strong>{title}</strong>
      </>
    ) : (
      'Vista armonizada de ediciones o de toda la encuesta.'
    );

  return (
    <div className="c-harmonizer-view">
      <PageHeader
        title="Vista armonizada"
        intro={intro}
        crumbs={crumbs}
        action={
          <div className="c-harmonizer-view__header-actions" role="group" aria-label="Descargas">
            {canEdit && datasetView && datasetId ? (
              <Button
                type="button"
                variant="secondary"
                href={`/harmonizer/datasets/${datasetId}/mapping`}
              >
                Editar mapeo
              </Button>
            ) : null}
            <Button
              type="button"
              variant="primary"
              icon="pictogram-arrow-right"
              onClick={openAttach}
              disabled={headers.length === 0}
            >
              Usar en un conjunto de datos
            </Button>
            <Button
              type="button"
              variant="secondary"
              icon="pictogram-file-download"
              onClick={() => download('csv')}
              disabled={downloading !== null}
            >
              {downloading === 'csv' ? 'Preparando…' : 'CSV'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              icon="pictogram-file-download"
              onClick={() => download('parquet')}
              disabled={downloading !== null || headers.length === 0}
            >
              {downloading === 'parquet' ? 'Preparando…' : 'Parquet'}
            </Button>
            <Button
              type="button"
              variant="bare-secondary"
              icon="pictogram-arrow-left"
              href={listHref}
            >
              Armonizador
            </Button>
          </div>
        }
      />

      <div className="container width-fixed c-harmonizer-view__body">
        {loadError ? <p className="c-harmonizer-view__error">{loadError}</p> : null}

        {loading && !loadError ? <HarmonizerViewContentSkeleton /> : null}

        {!loading && !loadError ? (
          <>
            <div className="c-harmonizer-view__summary">
              {datasetView ? (
                <StatusBadge variant="neutral">
                  Columnas mapeadas: {selectedCount} de {datasetView.dataset.columnCount}
                </StatusBadge>
              ) : (
                <StatusBadge variant="neutral">
                  Variables canónicas: {selectedCount}
                  {availableCount > 0 ? ` de ${availableCount}` : ''}
                </StatusBadge>
              )}
              <StatusBadge variant="neutral">Filas: {formatCount(total)}</StatusBadge>
            </div>

            {/* H-18: la vista solo muestra columnas mapeadas; aclarar que las demás no se pierden. */}
            {canEdit && datasetView && datasetView.dataset.columnCount > selectedCount ? (
              <p className="text-color-secondary">
                {datasetView.dataset.columnCount - selectedCount === 1
                  ? 'La columna sin mapear no aparece en esta vista ni en las descargas, pero se conserva: '
                  : `Las ${datasetView.dataset.columnCount - selectedCount} columnas sin mapear no aparecen en esta vista ni en las descargas, pero se conservan: `}
                <Link to={`/harmonizer/datasets/${datasetView.dataset.id}/mapping`} className="hyperlink">
                  asígnalas en el mapeo
                </Link>{' '}
                para incluirlas.
              </p>
            ) : null}

            {/* SDI-50: al juntar años, avisar de variables cuyos códigos difieren entre ediciones. */}
            {surveyView && surveyView.codeWarnings.length > 0 ? (
              <div className="c-harmonizer-view__warning" role="status">
                <p>
                  {surveyView.codeWarnings.length === 1
                    ? 'Una variable de esta vista tiene códigos distintos entre ediciones:'
                    : `${surveyView.codeWarnings.length} variables de esta vista tienen códigos distintos entre ediciones:`}{' '}
                  {surveyView.codeWarnings.map((w, i) => (
                    <span key={w.id}>
                      {i > 0 ? ', ' : ''}
                      <Link to={`/harmonizer/surveys/${surveyId}/variables/${w.id}`} className="hyperlink">
                        {w.name}
                      </Link>{' '}
                      ({w.issueCount} {w.issueCount === 1 ? 'diferencia' : 'diferencias'})
                    </span>
                  ))}
                  .
                </p>
                <p>
                  Contar o filtrar por un código puede mezclar categorías distintas de cada año.
                  Revísalas: recodifícalas a códigos comunes o márcalas como revisadas si la diferencia
                  es correcta.
                </p>
              </div>
            ) : null}

            {downloadError ? <p className="c-harmonizer-view__error">{downloadError}</p> : null}

            {attachedTo ? (
              <p className="c-harmonizer-view__success">
                Se adjuntó como recurso de{' '}
                <Link to={`/organizations/${attachedTo.organizationId}/datasets/${attachedTo.id}`}>
                  {attachedTo.title}
                </Link>
                .
              </p>
            ) : null}

            {attachOpen ? (
              <section className="c-harmonizer-view__panel" aria-labelledby="attach-title">
                <header className="c-harmonizer-view__panel-heading">
                  <h2 id="attach-title" className="c-harmonizer-view__panel-title">
                    Usar en un conjunto de datos
                  </h2>
                </header>
                <div className="c-harmonizer-view__panel-body">
                  <p className="text-color-secondary">
                    Se adjuntará este armonizado (Parquet) como un nuevo recurso del conjunto de
                    datos que elijas.
                  </p>
                  <p className="text-color-secondary">
                    El recurso guarda una copia de los datos de la fuente tal como están ahora:
                    ediciones, diseño, unidad de análisis, lugar que cubre, roles muestrales y, por
                    variable, su uso en análisis, a quién se le preguntó, sus categorías y sus
                    códigos de «No especificado». Si después cambias el armonizador, el recurso
                    conserva lo que se copió y avisa que está desactualizado.
                  </p>
                  <label htmlFor="attach-search">Buscar conjunto de datos</label>
                  <input
                    id="attach-search"
                    type="text"
                    value={attachQuery}
                    onChange={(e) => setAttachQuery(e.target.value)}
                    placeholder="Título del conjunto de datos u organización…"
                  />
                  {attachSearching ? (
                    <p className="text-color-secondary" aria-live="polite">
                      Buscando…
                    </p>
                  ) : (
                    <ul className="c-harmonizer-view__attach-results">
                      {attachResults.length === 0 ? (
                        <li className="text-color-secondary">Sin resultados.</li>
                      ) : (
                        attachResults.map((d) => (
                          <li key={d.id}>
                            <button
                              type="button"
                              className={
                                attachTarget?.id === d.id
                                  ? 'c-harmonizer-view__attach-option is-selected'
                                  : 'c-harmonizer-view__attach-option'
                              }
                              aria-pressed={attachTarget?.id === d.id}
                              onClick={() => selectAttachTarget(d)}
                            >
                              {d.title}{' '}
                              <span className="text-color-secondary">— {d.organization?.name}</span>
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  )}

                  {attachError ? (
                    <p className="c-harmonizer-view__error" role="alert">
                      {attachError}
                    </p>
                  ) : null}

                  <div className="c-harmonizer-view__attach-actions">
                    <Button type="button" variant="secondary" onClick={closeAttach}>
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      disabled={!attachTarget || attaching}
                      onClick={confirmAttach}
                    >
                      {attaching ? 'Adjuntando…' : 'Adjuntar a este conjunto de datos'}
                    </Button>
                  </div>
                </div>
              </section>
            ) : null}

            {surveyView ? (
              <section className="c-harmonizer-view__panel" aria-labelledby="filter-title">
                <header className="c-harmonizer-view__panel-heading">
                  <h2 id="filter-title" className="c-harmonizer-view__panel-title">
                    Filtrar variables
                  </h2>
                </header>
                <div className="c-harmonizer-view__panel-body">
                  {surveyView.availableVariables.length === 0 ? (
                    <p className="c-harmonizer-view__empty">
                      Ninguna edición de esta encuesta tiene columnas mapeadas todavía.
                    </p>
                  ) : (
                    <ul className="checkboxes-nested c-harmonizer-view__checks">
                      {surveyView.availableVariables.map((variable) => {
                        const id = `var-${variable}`;
                        return (
                          <li key={variable}>
                            <input
                              id={id}
                              type="checkbox"
                              checked={isSelected(variable)}
                              onChange={() => toggleVariable(variable)}
                            />
                            <label htmlFor={id}>{variable}</label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            ) : null}

            {headers.length === 0 ? (
              <p className="c-harmonizer-view__empty">
                No hay columnas mapeadas.
                {canEdit && datasetId ? (
                  <>
                    {' '}
                    <Link to={`/harmonizer/datasets/${datasetId}/mapping`} className="hyperlink">
                      Mapea las columnas
                    </Link>{' '}
                    para verlas aquí.
                  </>
                ) : null}
              </p>
            ) : (
              <>
                {originCount > 0 ? (
                  <p className="c-harmonizer-view__note">
                    Cada fila se identifica por <strong>Edición + Fila</strong>. Los identificadores
                    del archivo (por ejemplo{' '}
                    <code className="c-harmonizer-view__code">id_persona</code>) pueden repetirse
                    entre ediciones: para unir estos datos con otra fuente, usa también la columna
                    Edición.
                  </p>
                ) : null}
                {notSpecified.some((cols) => cols.length > 0) ? (
                  <p className="c-harmonizer-view__note">
                    <span className="c-harmonizer-view__not-specified">En gris</span>: código de «No
                    especificado» (se preguntó y no respondió); las variables de códigos lo
                    conservan. <span className="text-color-secondary">—</span>: celda vacía (no
                    aplica) o, en cantidades, no especificado.
                  </p>
                ) : null}
                <div className="c-harmonizer-view__page-bar">
                  <p className="c-harmonizer-view__range" aria-live="polite">
                    {total === 0
                      ? 'Sin filas.'
                      : `Filas ${formatCount(firstRow)}–${formatCount(lastRow)} de ${formatCount(total)}`}
                    {refreshing ? ' · Cargando…' : ''}
                  </p>
                  <div className="c-harmonizer-view__page-size">
                    <label htmlFor="page-size">Filas por página</label>
                    <select
                      id="page-size"
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                    >
                      {PAGE_SIZES.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <TableScroll
                  label="Vista armonizada"
                  className={refreshing ? 'c-harmonizer-view__table--refreshing' : ''}
                  aria-busy={refreshing}
                >
                  <table className="table-condensed">
                    <thead>
                      {originCount > 0 ? (
                        <tr className="c-harmonizer-view__groups">
                          <th
                            scope="colgroup"
                            colSpan={originCount}
                            className="c-harmonizer-view__origin c-harmonizer-view__origin-end"
                          >
                            Origen
                          </th>
                          <th scope="colgroup" colSpan={headers.length - originCount}>
                            Variables armonizadas
                          </th>
                        </tr>
                      ) : null}
                      <tr>
                        {headers.map((header, i) => (
                          <th
                            key={header}
                            scope="col"
                            title={
                              i < originCount ? SURVEY_ORIGIN_COLUMNS[header]?.title : undefined
                            }
                            className={originClass(i, originCount)}
                          >
                            {i < originCount
                              ? (SURVEY_ORIGIN_COLUMNS[header]?.label ?? header)
                              : header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {headers.map((header, i) => (
                            <td key={header} className={originClass(i, originCount)}>
                              {row[header] === null || row[header] === undefined ? (
                                <span className="text-color-secondary" title="Valor faltante">
                                  —
                                </span>
                              ) : notSpecified[rowIndex]?.includes(header) ? (
                                <span className="c-harmonizer-view__not-specified" title="No especificado">
                                  {row[header]}
                                </span>
                              ) : (
                                row[header]
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
                <Paginator page={page} totalPages={totalPages} onChange={goToPage} />
              </>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
