import { useLayoutEffect, useRef, useState } from 'react';
import { PublishConfirmDialog } from '../../shared/publish-confirm/PublishConfirmDialog';
import { TableScroll } from '../../shared/table-scroll/TableScroll';
import { Button } from 'sectei-library';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { SurveyNotFound } from '../../shared/survey-not-found/SurveyNotFound';
import { Paginator } from '../../shared/paginator/Paginator';
import { OverflowMenu } from '../../shared/overflow-menu/OverflowMenu';
import { InfoPopover } from '../../shared/info-popover/InfoPopover';
import { PopoverButton } from '../../shared/popover/Popover';
import { AlertBanner } from '../../shared/alert-banner/AlertBanner';
import { isLastVisible } from '../../../core/utils/variable-selection';
import { HarmonizerViewContentSkeleton } from './HarmonizerViewSkeleton';
import { PAGE_SIZES, SURVEY_ORIGIN_COLUMNS, useHarmonizerView } from './useHarmonizerView';
import { VariablePicker, differencesLabel } from './VariablePicker';
import './harmonizer-view.css';

const formatCount = (n: number) => n.toLocaleString('es-MX');

/**
 * Las columnas de origen (Edición, Año, Fila) quedan fijas a la izquierda al desplazar la
 * tabla: cada una se corre lo que miden las anteriores. En pantallas angostas solo Edición
 * (`--secondary` deja de ser fija en el CSS).
 */
function originClass(index: number, originCount: number): string | undefined {
  if (index >= originCount) return undefined;
  return [
    'c-harmonizer-view__origin',
    'c-harmonizer-view__sticky',
    index > 0 ? 'c-harmonizer-view__sticky--secondary' : '',
    index === originCount - 1 ? 'c-harmonizer-view__origin-end' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Dónde empieza cada columna de origen: la suma de los anchos de las anteriores. */
function useStickyOffsets(count: number) {
  const cells = useRef<(HTMLTableCellElement | null)[]>([]);
  const [offsets, setOffsets] = useState<number[]>([]);
  useLayoutEffect(() => {
    if (count === 0) return undefined;
    const measure = () => {
      let left = 0;
      const next = cells.current.slice(0, count).map((cell) => {
        const at = left;
        left += cell?.getBoundingClientRect().width ?? 0;
        return at;
      });
      setOffsets((prev) => (prev.join() === next.join() ? prev : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const cell of cells.current.slice(0, count)) if (cell) observer.observe(cell);
    return () => observer.disconnect();
  });
  return { cells, offsets };
}

export function HarmonizerView() {
  const {
    publishDialog,
    canEdit,
    datasetId,
    surveyId,
    datasetView,
    surveyView,
    loading,
    refreshing,
    loadError,
    surveyNotFound,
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
    selection,
    download,
    attachOpen,
    attachQuery,
    setAttachQuery,
    attachResults,
    attachSearching,
    attachTarget,
    attachTitle,
    setAttachTitle,
    attachTitleExample,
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

  const sticky = useStickyOffsets(originCount);
  const stickyStyle = (index: number) =>
    index < originCount ? { left: sticky.offsets[index] ?? 0 } : undefined;
  const warnings = surveyView?.codeWarnings ?? [];
  const available = surveyView?.availableVariables ?? [];

  if (surveyNotFound) return <SurveyNotFound edition={!!datasetId} />;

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
            {/* Guardarla en otro lado pide poder editar la encuesta, no solo verla. */}
            {canEdit ? (
              <Button
                type="button"
                variant="primary"
                icon="pictogram-arrow-right"
                onClick={openAttach}
                disabled={headers.length === 0}
              >
                Usar en un conjunto de datos
              </Button>
            ) : null}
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
            {/* H-18: la vista solo muestra columnas mapeadas; aclarar que las demás no se pierden. */}
            {canEdit &&
            datasetView &&
            datasetView.dataset.columnCount > datasetView.selectedCount ? (
              <p className="text-color-secondary">
                {datasetView.dataset.columnCount - datasetView.selectedCount === 1
                  ? 'La columna sin mapear no aparece en esta vista ni en las descargas, pero se conserva: '
                  : `Las ${datasetView.dataset.columnCount - datasetView.selectedCount} columnas sin mapear no aparecen en esta vista ni en las descargas, pero se conservan: `}
                <Link
                  to={`/harmonizer/datasets/${datasetView.dataset.id}/mapping`}
                  className="hyperlink"
                >
                  asígnalas en el mapeo
                </Link>{' '}
                para incluirlas.
              </p>
            ) : null}

            {/* SDI-50: al juntar años, avisar de variables cuyos códigos difieren entre ediciones. */}
            {surveyView && warnings.length > 0 ? (
              <AlertBanner
                actions={
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="small"
                      aria-pressed={selection.diffOnly}
                      onClick={selection.diffOnly ? selection.clearDiff : selection.showDiffOnly}
                    >
                      {selection.diffOnly ? 'Ver todas' : 'Ver solo esas'}
                    </Button>
                    <Link
                      to={`/harmonizer/surveys/${surveyId}/variables?codes=warning`}
                      className="button button-secondary button-small"
                    >
                      Revisar
                    </Link>
                  </>
                }
              >
                <strong>{formatCount(warnings.length)}</strong>{' '}
                {warnings.length === 1
                  ? 'variable tiene códigos distintos entre ediciones'
                  : 'variables tienen códigos distintos entre ediciones'}{' '}
                <InfoPopover
                  ariaLabel="Por qué importan las diferencias de códigos"
                  tooltip="Por qué importa"
                >
                  <p>
                    Contar o filtrar por un código puede mezclar categorías distintas de cada año.
                    Revísalas: recodifícalas a códigos comunes o márcalas como revisadas si la
                    diferencia es correcta.
                  </p>
                </InfoPopover>
              </AlertBanner>
            ) : null}

            {downloadError ? <p className="c-harmonizer-view__error">{downloadError}</p> : null}

            {attachedTo ? (
              <p className="c-harmonizer-view__success">
                Se adjuntó {attachedTo.title ? `«${attachedTo.title}» ` : ''}como recurso de{' '}
                <Link
                  to={`/organizations/${attachedTo.dataset.organizationId}/datasets/${attachedTo.dataset.id}`}
                >
                  {attachedTo.dataset.title}
                </Link>
                .
              </p>
            ) : null}

            {canEdit && attachOpen ? (
              <section className="c-harmonizer-view__panel" aria-labelledby="attach-title">
                <header className="c-harmonizer-view__panel-heading">
                  <h2 id="attach-title" className="c-harmonizer-view__panel-title">
                    Usar en un conjunto de datos
                  </h2>
                  <InfoPopover label="Qué se guarda" title="Qué se guarda en el recurso">
                    <p>
                      El armonizado en formato Parquet y una copia de lo que hoy dice el
                      armonizador.
                    </p>
                    <p>
                      <strong>De la fuente:</strong>
                    </p>
                    <ul>
                      <li>ediciones, diseño y unidad de análisis</li>
                      <li>lugar que cubre</li>
                      <li>roles muestrales</li>
                    </ul>
                    <p>
                      <strong>De cada variable:</strong>
                    </p>
                    <ul>
                      <li>su uso en análisis</li>
                      <li>a quién se le preguntó</li>
                      <li>sus categorías y sus códigos de «No especificado»</li>
                    </ul>
                  </InfoPopover>
                </header>
                <div className="c-harmonizer-view__panel-body">
                  <p className="c-harmonizer-view__attach-intro text-color-secondary">
                    Se guardará como un recurso nuevo del conjunto de datos que elijas; solo aparecen
                    los que puedes editar. Es una copia: si después cambias el armonizador, el
                    recurso conserva los datos de hoy y mostrará un aviso en el conjunto de datos.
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
                        <li className="text-color-secondary">
                          Sin resultados entre los conjuntos de datos que puedes editar.
                        </li>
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
                              <span className="c-harmonizer-view__attach-option-title">
                                {d.title}
                              </span>
                              {d.organization ? (
                                <span className="c-harmonizer-view__attach-option-org">
                                  {d.organization.name}
                                </span>
                              ) : null}
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  )}

                  <label htmlFor="attach-name">Título del recurso (opcional)</label>
                  <input
                    id="attach-name"
                    type="text"
                    value={attachTitle}
                    onChange={(e) => setAttachTitle(e.target.value)}
                    maxLength={200}
                    placeholder={attachTitleExample}
                    aria-describedby="attach-name-help"
                  />
                  <p id="attach-name-help" className="form-help">
                    Sirve para distinguirlo de otros recursos de la misma fuente. Sin título, se
                    muestra el nombre del archivo.
                  </p>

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

            {surveyView && available.length === 0 ? (
              <p className="c-harmonizer-view__empty">
                Ninguna edición de esta encuesta tiene columnas mapeadas todavía.
              </p>
            ) : headers.length === 0 ? (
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
                {notSpecified.some((cols) => cols.length > 0) ? (
                  <p className="c-harmonizer-view__note">
                    <span className="c-harmonizer-view__not-specified">En gris</span>: código de «No
                    especificado» (se preguntó y no respondió); las variables de códigos lo
                    conservan. <span className="text-color-secondary">—</span>: celda vacía (no
                    aplica) o, en cantidades, no especificado.
                  </p>
                ) : null}
                <div className="c-harmonizer-view__page-bar">
                  <div className="c-harmonizer-view__bar-start">
                    <p className="c-harmonizer-view__range" aria-live="polite">
                      {total === 0
                        ? 'Sin filas.'
                        : `Filas ${formatCount(firstRow)}–${formatCount(lastRow)} de ${formatCount(total)}`}
                      {datasetView
                        ? ` · ${formatCount(datasetView.selectedCount)} de ${formatCount(datasetView.dataset.columnCount)} columnas mapeadas`
                        : ''}
                      {refreshing ? ' · Cargando…' : ''}
                    </p>
                    {selection.diffOnly ? (
                      <button
                        type="button"
                        className="chip c-harmonizer-view__chip"
                        aria-label="Quitar el filtro: solo variables con diferencias"
                        onClick={selection.clearDiff}
                      >
                        Solo con diferencias
                        <span className="pictogram-close" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                  <div className="c-harmonizer-view__bar-end">
                    {surveyView && available.length > 0 ? (
                      <VariablePicker
                        available={available}
                        hidden={selection.hidden}
                        visible={selection.visible}
                        diffCounts={selection.diffCounts}
                        diffOnly={selection.diffOnly}
                        onToggle={selection.toggle}
                        onReset={selection.reset}
                        onHideAll={selection.hideAll}
                        onClearDiff={selection.clearDiff}
                      />
                    ) : null}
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
                            className="c-harmonizer-view__origin c-harmonizer-view__origin-end c-harmonizer-view__sticky c-harmonizer-view__sticky--secondary"
                            style={{ left: 0 }}
                          >
                            Origen
                          </th>
                          <th scope="colgroup" colSpan={headers.length - originCount}>
                            Variables armonizadas
                          </th>
                        </tr>
                      ) : null}
                      <tr>
                        {headers.map((header, i) =>
                          i < originCount ? (
                            <th
                              key={header}
                              ref={(cell) => {
                                sticky.cells.current[i] = cell;
                              }}
                              scope="col"
                              title={
                                header === '_dataset'
                                  ? undefined
                                  : SURVEY_ORIGIN_COLUMNS[header]?.title
                              }
                              className={originClass(i, originCount)}
                              style={stickyStyle(i)}
                            >
                              <span className="c-harmonizer-view__th">
                                {SURVEY_ORIGIN_COLUMNS[header]?.label ?? header}
                                {header === '_dataset' ? (
                                  <InfoPopover
                                    ariaLabel="Cómo se identifica cada fila"
                                    tooltip="Cómo se identifica cada fila"
                                  >
                                    <p>
                                      Cada fila se identifica por <strong>Edición + Fila</strong>.
                                      Los identificadores del archivo (por ejemplo{' '}
                                      <code className="c-harmonizer-view__code">id_persona</code>)
                                      pueden repetirse entre ediciones: para unir estos datos con
                                      otra fuente, usa también la columna Edición.
                                    </p>
                                    <p>{SURVEY_ORIGIN_COLUMNS._dataset.title}</p>
                                  </InfoPopover>
                                ) : null}
                              </span>
                            </th>
                          ) : (
                            <th key={header} scope="col">
                              <span className="c-harmonizer-view__th">
                                {header}
                                {surveyView && selection.diffCounts.has(header) ? (
                                  <PopoverButton
                                    label={`${header}: ${differencesLabel(selection.diffCounts.get(header) ?? 0)} entre ediciones`}
                                    tooltip={`${differencesLabel(selection.diffCounts.get(header) ?? 0)} entre ediciones`}
                                    className="c-harmonizer-view__th-alert"
                                    content={
                                      <>
                                        <p>
                                          {differencesLabel(selection.diffCounts.get(header) ?? 0)}{' '}
                                          entre ediciones: un mismo código puede significar cosas
                                          distintas en cada año.
                                        </p>
                                        <p>
                                          <Link
                                            to={`/harmonizer/surveys/${surveyId}/variables/${selection.diffIds.get(header)}`}
                                            className="hyperlink"
                                          >
                                            Revisar {header}
                                          </Link>
                                        </p>
                                      </>
                                    }
                                  >
                                    <span className="pictogram-alert" aria-hidden="true" />
                                  </PopoverButton>
                                ) : null}
                                {surveyView ? (
                                  <OverflowMenu
                                    label={`Acciones de la columna ${header}`}
                                    variant="bare-secondary"
                                    size="small"
                                    className="c-harmonizer-view__th-menu"
                                    items={[
                                      {
                                        id: 'hide',
                                        label: 'Ocultar columna',
                                        help: isLastVisible(selection.visible, header)
                                          ? 'Al menos una variable debe quedar visible.'
                                          : undefined,
                                        disabled: isLastVisible(selection.visible, header),
                                        onSelect: () => selection.toggle(header),
                                      },
                                      ...(selection.diffIds.has(header)
                                        ? [
                                            {
                                              id: 'review',
                                              label: 'Revisar diferencias',
                                              help: `${differencesLabel(selection.diffCounts.get(header) ?? 0)} entre ediciones`,
                                              to: `/harmonizer/surveys/${surveyId}/variables/${selection.diffIds.get(header)}`,
                                            },
                                          ]
                                        : []),
                                    ]}
                                  />
                                ) : null}
                              </span>
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {headers.map((header, i) => (
                            <td
                              key={header}
                              className={originClass(i, originCount)}
                              style={stickyStyle(i)}
                            >
                              {row[header] === null || row[header] === undefined ? (
                                <span className="text-color-secondary" title="Valor faltante">
                                  —
                                </span>
                              ) : notSpecified[rowIndex]?.includes(header) ? (
                                <span
                                  className="c-harmonizer-view__not-specified"
                                  title="No especificado"
                                >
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

      <PublishConfirmDialog {...publishDialog} />
    </div>
  );
}
