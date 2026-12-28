import { Fragment, type ReactNode } from 'react';
import { Button } from 'sectei-library';
import { ConfirmDialog } from '../../shared/confirm-dialog/ConfirmDialog';
import { InfoPopover } from '../../shared/info-popover/InfoPopover';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { StatusBadge } from '../../shared/status-badge/StatusBadge';
import { SurveyNotFound } from '../../shared/survey-not-found/SurveyNotFound';
import { TableScroll } from '../../shared/table-scroll/TableScroll';
import { COMPACT_QUERY, useMediaQuery } from '../../../core/hooks/useMediaQuery';
import {
  SOURCE_ROLE_LABEL,
  UPLOAD_ENCODING_LABEL,
  type CodebookCategory,
  type ColumnValues,
  type SourceRole,
  type ValueType,
} from '../../../core/models/harmonizer.model';
import { HarmonizerMappingContentSkeleton } from './HarmonizerMappingSkeleton';
import { MappingSettings } from './MappingSettings';
import { MappingToolbar } from './MappingToolbar';
import { useHarmonizerMapping } from './useHarmonizerMapping';
import './harmonizer-mapping.css';

export function HarmonizerMapping() {
  const mapping = useHarmonizerMapping();
  const {
    canEdit,
    readOnlyMessage,
    dataset,
    renamedColumns,
    uploadSource,
    canonicalVariables,
    rows,
    loading,
    loadError,
    surveyNotFound,
    saving,
    saveError,
    rowErrors,
    formRef,
    mappedCount,
    pendingHref,
    leavingToHarmonized,
    viewHarmonized,
    backToHarmonizer,
    cancelLeave,
    leaveWithoutSaving,
    setChoice,
    setNewName,
    setMissingCodes,
    setDataType,
    setRole,
    setCertaintyCodes,
    setInsufficientCodes,
    isSample,
    typeHint,
    typeStatus,
    valueTypeLabel,
    codebook,
    visibleRows,
    save,
    crumbs,
    newOption,
    canonicalPrefix,
    suggestionLabel,
  } = mapping;
  // En pantallas angostas la barra fija solo lleva el avance y «Guardar mapeo».
  const compact = useMediaQuery(COMPACT_QUERY);
  const harmonizedButton = (
    <Button type="button" variant="secondary" icon="pictogram-arrow-right" onClick={viewHarmonized}>
      Ver armonizado
    </Button>
  );
  // El servidor nombra `columna_N` los encabezados vacíos y agrega sufijo a los repetidos.
  const unnamedColumns = renamedColumns.filter((r) => r.original.trim() === '');
  const repeatedColumns = renamedColumns.filter((r) => r.original.trim() !== '');

  const tableColumns = isSample ? 6 : 5;

  if (surveyNotFound) return <SurveyNotFound edition />;

  return (
    <div className="c-harmonizer-mapping">
      <PageHeader
        title="Mapeo de columnas"
        intro={
          dataset ? (
            <>
              <strong>{dataset.name}</strong> ({dataset.year}), encuesta{' '}
              <strong>{dataset.surveyName}</strong>. {dataset.rowCount.toLocaleString('es-MX')}{' '}
              {dataset.rowCount === 1 ? 'fila' : 'filas'}.
            </>
          ) : (
            'Asocia cada columna del archivo a una variable canónica.'
          )
        }
        crumbs={crumbs}
        action={
          <Button
            type="button"
            variant="secondary"
            icon="pictogram-arrow-left"
            onClick={backToHarmonizer}
          >
            Armonizador
          </Button>
        }
      />

      <div className="container width-fixed c-harmonizer-mapping__body">
        {readOnlyMessage ? <p role="status">{readOnlyMessage}</p> : null}
        {loadError ? <p className="c-harmonizer-mapping__error">{loadError}</p> : null}

        {loading && !loadError ? <HarmonizerMappingContentSkeleton /> : null}

        {!loading && !loadError ? (
          <>
            {canEdit ? (
              <p className="c-harmonizer-mapping__intro">
                Elige a qué variable corresponde cada columna.{' '}
                <InfoPopover label="Cómo funciona">
                  <ul>
                    <li>
                      Para cada columna elige la variable canónica a la que corresponde, crea una
                      nueva o déjala sin mapear.
                    </li>
                    <li>
                      Con «Mapear varias» asignas muchas a la vez: por nombre, desde otra edición o
                      con un CSV.
                    </li>
                    <li>Nada se guarda hasta pulsar «Guardar mapeo».</li>
                  </ul>
                </InfoPopover>
              </p>
            ) : (
              <p className="c-harmonizer-mapping__intro">
                A qué variable corresponde cada columna.
              </p>
            )}

            {uploadSource?.format === 'dbf' ? (
              <div className="c-harmonizer-mapping__notice" role="status">
                <p>
                  El archivo DBF se leyó con la codificación{' '}
                  <strong>{UPLOAD_ENCODING_LABEL[uploadSource.encoding]}</strong>
                  {uploadSource.encodingSource === 'user'
                    ? ', la que elegiste al subirlo.'
                    : uploadSource.encodingSource === 'header'
                      ? ', la que indica el propio archivo.'
                      : ', deducida del texto del archivo.'}{' '}
                  Si en los nombres o valores ves letras raras en lugar de acentos o ñ, elimina esta
                  edición y súbela de nuevo eligiendo otra codificación.
                </p>
                {uploadSource.deletedRecords > 0 ? (
                  <p>
                    Se omitieron {uploadSource.deletedRecords.toLocaleString('es-MX')} registros
                    marcados como borrados en el DBF.
                  </p>
                ) : null}
              </div>
            ) : null}

            {renamedColumns.length > 0 ? (
              <div className="c-harmonizer-mapping__notice" role="status">
                {unnamedColumns.length > 0 ? (
                  <>
                    <p>
                      El archivo tenía columnas sin nombre en el encabezado. Se les puso el nombre{' '}
                      <code>columna_N</code>, donde N es su posición en el archivo:
                    </p>
                    <ul>
                      {unnamedColumns.map((r) => (
                        <li key={r.position}>
                          Columna {r.position}: (sin nombre) → <code>{r.renamed}</code>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                {repeatedColumns.length > 0 ? (
                  <>
                    <p>
                      El archivo tenía columnas con el mismo nombre. Para conservarlas todas, se
                      renombraron así:
                    </p>
                    <ul>
                      {repeatedColumns.map((r) => (
                        <li key={r.position}>
                          Columna {r.position}: <code>{r.original}</code> → <code>{r.renamed}</code>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <p>
                  Revisa a qué variable corresponde cada una antes de mapearlas; los nombres
                  renombrados no existen en el archivo original.
                </p>
              </div>
            ) : null}

            <MappingSettings mapping={mapping} />
            <MappingToolbar mapping={mapping} />

            <form ref={formRef} onSubmit={save} noValidate>
              <TableScroll label="Mapeo de columnas">
                <table className="table-condensed">
                  <thead>
                    <tr>
                      <th scope="col">Columna del archivo</th>
                      <th scope="col">Variable canónica</th>
                      <HelpHeader title="Tipo" help="Qué tipo elegir">
                        <p>Cómo se guarda la variable en el Parquet y en un conjunto de datos.</p>
                        <ul>
                          <li>
                            <strong>Entero o Decimal:</strong> permiten sumar, promediar,
                            multiplicar por el factor de expansión y filtrar con «mayor que».
                          </li>
                          <li>
                            <strong>Texto:</strong> conserva el valor tal cual, útil para claves
                            como <code>01</code>.
                          </li>
                        </ul>
                        <p>
                          «Sugerido» viene de los valores de esta edición. Al guardar queda
                          confirmado para la variable en todas las ediciones. Si algún valor no es
                          número, el guardado te lo indica.
                        </p>
                      </HelpHeader>
                      <HelpHeader title="No especificado" help="Qué códigos van aquí">
                        <p>
                          Los códigos que en esta edición significan «no especificado», separados
                          por comas (por ejemplo, <code>9, 99</code>).
                        </p>
                        <p>
                          En la vista armonizada y en las descargas, esos valores y las celdas
                          vacías salen como valor faltante (nulo en Parquet). El cero y cualquier
                          otro valor se conservan.
                        </p>
                      </HelpHeader>
                      {isSample ? (
                        <HelpHeader title="Rol muestral" help="Qué roles marcar">
                          <p>Esta fuente es muestral. Marca la columna de:</p>
                          <ul>
                            <li>
                              <strong>Factor de expansión:</strong> obligatorio.
                            </li>
                            <li>
                              <strong>Estrato y UPM</strong> (unidad primaria de muestreo): si
                              existen.
                            </li>
                          </ul>
                          <p>Cada rol va en una sola columna mapeada.</p>
                        </HelpHeader>
                      ) : null}
                      <HelpHeader title="Sugerencia" help="De dónde vienen las sugerencias">
                        <ul>
                          <li>
                            <strong>Histórico:</strong> la misma columna, mapeada en otra edición de
                            esta encuesta.
                          </li>
                          <li>
                            <strong>Por nombre:</strong> una variable que se llama parecido.
                          </li>
                          <li>
                            <strong>Por descripción:</strong> con diccionario, una columna que
                            cambió de nombre entre años, como <code>PARENT</code> y{' '}
                            <code>PARENTESCO</code>.
                          </li>
                        </ul>
                      </HelpHeader>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.length === 0 ? (
                      <tr>
                        <td colSpan={tableColumns} className="text-color-secondary">
                          Ninguna columna coincide con el filtro.
                        </td>
                      </tr>
                    ) : null}
                    {visibleRows.map(({ row, index }, position) => {
                      const section = row.column.codebook?.section ?? null;
                      const previousSection =
                        position > 0
                          ? (visibleRows[position - 1].row.column.codebook?.section ?? null)
                          : null;
                      const startsSection =
                        codebook !== null &&
                        section !== null &&
                        (position === 0 || section !== previousSection);
                      return (
                        <Fragment key={row.column.name}>
                          {startsSection ? (
                            <tr className="c-harmonizer-mapping__section">
                              <th scope="colgroup" colSpan={tableColumns}>
                                {section}
                              </th>
                            </tr>
                          ) : null}
                          <tr>
                            <td>
                              <code className="c-harmonizer-mapping__code">{row.column.name}</code>
                              {row.column.codebook?.label ? (
                                <p
                                  className="c-harmonizer-mapping__label"
                                  title={row.column.codebook.question ?? undefined}
                                >
                                  {row.column.codebook.label}
                                </p>
                              ) : null}
                              <ColumnValuesSummary
                                values={row.column.values}
                                categories={row.column.codebook?.categories ?? []}
                              />
                            </td>
                            <td>
                              <div className="c-harmonizer-mapping__field">
                                <label
                                  className="a11y-sr-only"
                                  htmlFor={`choice-${row.column.name}`}
                                >
                                  Variable canónica para {row.column.name}
                                </label>
                                <select
                                  disabled={!canEdit}
                                  id={`choice-${row.column.name}`}
                                  value={row.choice}
                                  onChange={(e) => setChoice(index, e.target.value)}
                                  name={`choice-${row.column.name}`}
                                >
                                  <option value="">— sin mapear —</option>
                                  {canonicalVariables.map((cv) => (
                                    <option key={cv.id} value={`${canonicalPrefix}${cv.id}`}>
                                      {cv.name}
                                    </option>
                                  ))}
                                  <option value={newOption}>Crear nueva…</option>
                                </select>
                                {row.choice === newOption ? (
                                  <>
                                    <label
                                      className="a11y-sr-only"
                                      htmlFor={`new-${row.column.name}`}
                                    >
                                      Nombre canónico nuevo para {row.column.name}
                                    </label>
                                    <input
                                      disabled={!canEdit}
                                      id={`new-${row.column.name}`}
                                      type="text"
                                      value={row.newName}
                                      onChange={(e) => setNewName(index, e.target.value)}
                                      name={`new-${row.column.name}`}
                                      placeholder="nombre canónico (ej. edad)"
                                      aria-invalid={rowErrors.has(index)}
                                      aria-describedby={
                                        rowErrors.has(index)
                                          ? `new-${row.column.name}-error`
                                          : undefined
                                      }
                                    />
                                    {rowErrors.has(index) ? (
                                      <p
                                        id={`new-${row.column.name}-error`}
                                        className="c-harmonizer-mapping__error"
                                        role="alert"
                                      >
                                        {rowErrors.get(index)}
                                      </p>
                                    ) : (
                                      <p className="form-help">
                                        Letras sin acento, números y _; empieza con letra.
                                      </p>
                                    )}
                                  </>
                                ) : null}
                              </div>
                            </td>
                            <td>
                              <div className="c-harmonizer-mapping__field c-harmonizer-mapping__field--type">
                                <label className="a11y-sr-only" htmlFor={`type-${row.column.name}`}>
                                  Tipo de {row.column.name}
                                </label>
                                <select
                                  id={`type-${row.column.name}`}
                                  value={row.dataType}
                                  onChange={(e) => setDataType(index, e.target.value as ValueType)}
                                  name={`type-${row.column.name}`}
                                  disabled={!canEdit || row.choice === ''}
                                  aria-describedby={
                                    row.choice === '' ? undefined : `type-${row.column.name}-hint`
                                  }
                                >
                                  {(Object.keys(valueTypeLabel) as ValueType[]).map((type) => (
                                    <option key={type} value={type}>
                                      {valueTypeLabel[type]}
                                    </option>
                                  ))}
                                </select>
                                {row.choice !== '' ? (
                                  <p
                                    id={`type-${row.column.name}-hint`}
                                    className={`form-help c-harmonizer-mapping__type-hint c-harmonizer-mapping__type-hint--${typeStatus(row)}`}
                                  >
                                    {typeHint(row)}
                                  </p>
                                ) : null}
                              </div>
                            </td>
                            <td>
                              <label
                                className="a11y-sr-only"
                                htmlFor={`missing-${row.column.name}`}
                              >
                                Códigos de no especificado para {row.column.name}
                              </label>
                              <input
                                id={`missing-${row.column.name}`}
                                type="text"
                                value={row.missingCodes}
                                onChange={(e) => setMissingCodes(index, e.target.value)}
                                name={`missing-${row.column.name}`}
                                placeholder="ej. 9, 99"
                                disabled={!canEdit || row.choice === ''}
                                aria-describedby={
                                  row.column.codebook?.missingCodes.length
                                    ? `missing-${row.column.name}-hint`
                                    : undefined
                                }
                              />
                              {row.column.codebook?.missingCodes.length ? (
                                <p
                                  id={`missing-${row.column.name}-hint`}
                                  className="form-help c-harmonizer-mapping__type-hint"
                                >
                                  Diccionario: {row.column.codebook.missingCodes.join(', ')}
                                </p>
                              ) : null}
                            </td>
                            {isSample ? (
                              <td>
                                <div className="c-harmonizer-mapping__field c-harmonizer-mapping__field--role">
                                  <label
                                    className="a11y-sr-only"
                                    htmlFor={`role-${row.column.name}`}
                                  >
                                    Rol muestral de {row.column.name}
                                  </label>
                                  <select
                                    id={`role-${row.column.name}`}
                                    value={row.role}
                                    onChange={(e) =>
                                      setRole(index, e.target.value as SourceRole | '')
                                    }
                                    name={`role-${row.column.name}`}
                                    disabled={!canEdit || row.choice === ''}
                                  >
                                    <option value="">Ninguno</option>
                                    {(Object.keys(SOURCE_ROLE_LABEL) as SourceRole[]).map(
                                      (role) => (
                                        <option key={role} value={role}>
                                          {SOURCE_ROLE_LABEL[role]}
                                        </option>
                                      ),
                                    )}
                                  </select>
                                  {row.role === 'certainty' ? (
                                    <>
                                      <label
                                        className="form-label"
                                        htmlFor={`certainty-${row.column.name}`}
                                      >
                                        Códigos de enumeración completa
                                      </label>
                                      <input
                                        id={`certainty-${row.column.name}`}
                                        type="text"
                                        value={row.certaintyCodes}
                                        onChange={(e) => setCertaintyCodes(index, e.target.value)}
                                        name={`certainty-${row.column.name}`}
                                        placeholder="ej. 1"
                                        disabled={!canEdit}
                                        aria-describedby={`certainty-${row.column.name}-hint`}
                                      />
                                      <p
                                        id={`certainty-${row.column.name}-hint`}
                                        className="form-help c-harmonizer-mapping__type-hint"
                                      >
                                        Como vienen en el archivo. Los estratos con estos códigos, o
                                        con todos sus factores en 1, no tienen error de muestreo.
                                      </p>
                                      <label
                                        className="form-label"
                                        htmlFor={`insufficient-${row.column.name}`}
                                      >
                                        Códigos de muestra insuficiente (opcional)
                                      </label>
                                      <input
                                        id={`insufficient-${row.column.name}`}
                                        type="text"
                                        value={row.insufficientCodes}
                                        onChange={(e) => setInsufficientCodes(index, e.target.value)}
                                        name={`insufficient-${row.column.name}`}
                                        placeholder="ej. 3"
                                        disabled={!canEdit}
                                        aria-describedby={`insufficient-${row.column.name}-hint`}
                                      />
                                      <p
                                        id={`insufficient-${row.column.name}-hint`}
                                        className="form-help c-harmonizer-mapping__type-hint"
                                      >
                                        Lugares que la fuente declara sin muestra suficiente. Sus
                                        cifras dicen «sin información» si nadie respondió la pregunta.
                                      </p>
                                    </>
                                  ) : null}
                                </div>
                              </td>
                            ) : null}
                            <td>
                              {row.column.suggestionSource ? (
                                <StatusBadge
                                  variant={
                                    row.column.suggestionSource === 'history'
                                      ? 'success'
                                      : 'neutral'
                                  }
                                >
                                  {suggestionLabel[row.column.suggestionSource]}:{' '}
                                  {row.column.suggested}
                                </StatusBadge>
                              ) : row.column.selectedCanonicalId ? (
                                <span className="text-color-secondary">guardado</span>
                              ) : null}
                            </td>
                          </tr>
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </TableScroll>

              <div className="c-harmonizer-mapping__save-bar">
                {saveError ? (
                  <p className="c-harmonizer-mapping__error" role="alert">
                    {saveError}
                  </p>
                ) : null}
                <p className="c-harmonizer-mapping__progress" aria-live="polite">
                  <strong>
                    {mappedCount.toLocaleString('es-MX')} de {rows.length.toLocaleString('es-MX')}
                  </strong>{' '}
                  columnas mapeadas
                </p>
                <div className="c-harmonizer-mapping__save-actions">
                  {compact ? null : harmonizedButton}
                  <Button type="submit" variant="primary" disabled={!canEdit || saving}>
                    {saving ? 'Guardando…' : 'Guardar mapeo'}
                  </Button>
                </div>
              </div>
            </form>
            {compact ? harmonizedButton : null}
          </>
        ) : null}
      </div>

      <ConfirmDialog
        open={pendingHref !== null}
        title="Cambios sin guardar"
        message={
          <>
            Hay asignaciones que no se han guardado, incluidas las sugerencias precargadas y los
            tipos sin confirmar.
            {leavingToHarmonized ? ' La vista armonizada solo muestra el mapeo guardado.' : ''} Si
            continúas sin guardar, estos cambios se pierden. Para conservarlos, pulsa «Guardar
            mapeo».
          </>
        }
        cancelLabel="Seguir editando"
        confirmLabel={leavingToHarmonized ? 'Ver sin guardar' : 'Salir sin guardar'}
        danger
        onConfirm={leaveWithoutSaving}
        onCancel={cancelLeave}
      />
    </div>
  );
}

/** Encabezado de columna con su explicación en un «ⓘ». */
function HelpHeader({
  title,
  help,
  children,
}: {
  title: string;
  help: string;
  children: ReactNode;
}) {
  return (
    <th scope="col">
      <span className="c-harmonizer-mapping__th">
        {title}
        <InfoPopover ariaLabel={help} tooltip={help} title={help} size="wide">
          {children}
        </InfoPopover>
      </span>
    </th>
  );
}

const MAX_VALUE_LENGTH = 40;

/** Etiqueta de un valor según el diccionario, comparando códigos numéricos sin ceros a la izquierda. */
function valueLabel(categories: CodebookCategory[], value: string): string | null {
  const key = (v: string) => (/^\d+$/.test(v) ? v.replace(/^0+(?=\d)/, '') : v);
  return (
    categories.find(
      (c) =>
        (c.kind === 'value' || c.kind === 'missing') && c.code !== '' && key(c.code) === key(value),
    )?.label ?? null
  );
}

function ColumnValuesSummary({
  values,
  categories,
}: {
  values: ColumnValues;
  categories: CodebookCategory[];
}) {
  const { top, distinct, distinctCapped, empty } = values;
  const meta = [
    distinctCapped
      ? `más de ${distinct.toLocaleString('es-MX')} valores distintos`
      : `${distinct.toLocaleString('es-MX')} ${distinct === 1 ? 'valor distinto' : 'valores distintos'}`,
    empty > 0 ? `${empty.toLocaleString('es-MX')} ${empty === 1 ? 'vacía' : 'vacías'}` : null,
  ].filter(Boolean);

  if (top.length === 0) {
    return (
      <p className="form-help c-harmonizer-mapping__values-meta">
        Sin valores: todas las celdas están vacías.
      </p>
    );
  }

  return (
    <>
      <ul className="c-harmonizer-mapping__values" aria-label="Valores más frecuentes">
        {top.map(({ value, count }) => {
          const cut = value.length > MAX_VALUE_LENGTH;
          const label = valueLabel(categories, value);
          return (
            <li key={value}>
              <code title={cut ? value : undefined}>
                {cut ? `${value.slice(0, MAX_VALUE_LENGTH)}…` : value}
              </code>
              {label ? <span className="c-harmonizer-mapping__value-label"> {label}</span> : null}{' '}
              <span className="text-color-secondary">({count.toLocaleString('es-MX')})</span>
            </li>
          );
        })}
        {distinctCapped || distinct > top.length ? (
          <li aria-hidden="true" className="text-color-secondary">
            …
          </li>
        ) : null}
      </ul>
      <p className="form-help c-harmonizer-mapping__values-meta">{meta.join(', ')}</p>
    </>
  );
}
