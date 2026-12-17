import { TableScroll } from '../../shared/table-scroll/TableScroll';
import { Button } from 'sectei-library';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { SurveyNotFound } from '../../shared/survey-not-found/SurveyNotFound';
import { ConfirmDialog } from '../../shared/confirm-dialog/ConfirmDialog';
import { EmptyState } from '../../shared/empty-state/EmptyState';
import { FileDropzone } from '../../shared/file-dropzone/FileDropzone';
import { InfoPopover } from '../../shared/info-popover/InfoPopover';
import { OverflowMenu } from '../../shared/overflow-menu/OverflowMenu';
import { HarmonizerCodebooksSkeleton } from './HarmonizerCodebooksSkeleton';
import { useHarmonizerCodebooks } from './useHarmonizerCodebooks';
import { VALUE_TYPE_LABEL, type CodebookCategory } from '../../../core/models/harmonizer.model';
import '../../shared/cards-section/cards-section.css';
import './harmonizer-codebooks.css';

const KIND_LABEL: Record<CodebookCategory['kind'], string> = {
  value: '',
  missing: 'no especificado',
  blank: 'blanco por pase',
  range: 'rango',
  catalog: 'catálogo externo',
};

function CategoryList({ categories }: { categories: CodebookCategory[] }) {
  if (categories.length === 0) return <span className="text-color-secondary">—</span>;
  return (
    <ul className="c-harmonizer-codebooks__categories">
      {categories.map((c, i) => (
        <li key={`${c.code}-${i}`}>
          {c.code ? <code>{c.code}</code> : null} {c.label}
          {KIND_LABEL[c.kind] ? (
            <span className="text-color-secondary"> ({KIND_LABEL[c.kind]})</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

const variablesLabel = (n: number) =>
  `${n.toLocaleString('es-MX')} ${n === 1 ? 'variable' : 'variables'}`;

export function HarmonizerCodebooks() {
  const {
    canEdit,
    readOnlyMessage,
    surveyId,
    data,
    loading,
    loadError,
    surveyNotFound,
    crumbs,
    listHref,
    name,
    setName,
    file,
    chooseFile,
    fieldErrors,
    uploading,
    uploadError,
    uploaded,
    submit,
    openId,
    detail,
    detailError,
    toggleDetail,
    pendingDelete,
    requestRemove,
    cancelRemove,
    confirmRemove,
    removingId,
    deleteError,
    downloadTemplate,
  } = useHarmonizerCodebooks();

  if (loading) return <HarmonizerCodebooksSkeleton />;
  if (surveyNotFound) return <SurveyNotFound />;

  return (
    <div className="c-harmonizer-codebooks">
      <PageHeader
        title="Diccionarios de variables"
        intro={
          data ? (
            <>
              {/* En el celular no hay ruta de navegación, que es donde está el nombre. */}
              <p className="hidden-desktop c-harmonizer-codebooks__survey">{data.survey.name}</p>
              Describen cada columna de un archivo y el significado de sus códigos.{' '}
              <InfoPopover label="Cómo funciona">
                <ul>
                  <li>
                    Un diccionario se sube una vez y sirve para todas las ediciones que tengan esas
                    columnas.
                  </li>
                  <li>
                    Después de subirlo, en el mapeo de cada edición eliges qué diccionario le
                    corresponde.
                  </li>
                  <li>
                    Borrar un diccionario deja sin diccionario a las ediciones que lo usan; sus
                    mapeos y recodificaciones no cambian.
                  </li>
                </ul>
                <p>
                  <Link
                    to={`/harmonizer/surveys/${surveyId}/variables`}
                    className="hyperlink popover__action"
                  >
                    Ver las variables de la encuesta
                  </Link>
                </p>
              </InfoPopover>
            </>
          ) : undefined
        }
        crumbs={crumbs}
        action={
          <>
            {data && canEdit ? (
              <Button
                type="button"
                variant="secondary"
                icon="pictogram-file-download"
                onClick={downloadTemplate}
              >
                Plantilla CSV
              </Button>
            ) : null}
            <Button type="button" variant="secondary" icon="pictogram-arrow-left" href={listHref}>
              Encuestas
            </Button>
          </>
        }
      />

      <div className="container width-fixed c-harmonizer-codebooks__body">
        {readOnlyMessage ? <p role="status">{readOnlyMessage}</p> : null}
        {loadError ? (
          <p className="c-harmonizer-codebooks__error" role="alert">
            {loadError}
          </p>
        ) : data ? (
          <>
            {canEdit ? (
              <section
                className="c-harmonizer-codebooks__panel"
                aria-labelledby="codebook-upload-title"
              >
                <h2 id="codebook-upload-title" className="c-harmonizer-codebooks__title">
                  Subir un diccionario
                </h2>
                <div className="text-color-secondary">
                  Descriptor del INEGI o plantilla CSV de la plataforma.{' '}
                  <InfoPopover label="Qué formatos acepta" size="large">
                    <p>
                      <strong>Descriptor del INEGI</strong>
                    </p>
                    <p>
                      El .xls o .xlsx tal como se descarga, con una hoja por tabla (VIVIENDAS,
                      PERSONAS…).
                    </p>
                    <p>
                      <strong>Plantilla CSV</strong>
                    </p>
                    <p>
                      Para otras encuestas o descriptores que solo existen en PDF. Una fila por
                      variable o por categoría:
                    </p>
                    <dl className="c-harmonizer-codebooks__columns">
                      <dt>
                        <code>tipo</code>
                      </dt>
                      <dd>
                        Texto, entero o decimal. Va en la primera fila de cada variable, junto con
                        su descripción.
                      </dd>
                      <dt>
                        <code>codigo</code> y <code>etiqueta</code>
                      </dt>
                      <dd>Cada fila con ellos agrega una categoría.</dd>
                      <dt>
                        <code>faltante</code>
                      </dt>
                      <dd>Con «sí», marca la categoría como «No especificado».</dd>
                      <dt>
                        <code>tabla</code>
                      </dt>
                      <dd>Opcional. Separa archivos distintos (viviendas, personas).</dd>
                    </dl>
                    <p>
                      <button
                        type="button"
                        className="hyperlink popover__action"
                        onClick={downloadTemplate}
                      >
                        Descargar plantilla CSV
                        <span className="pictogram-file-download" aria-hidden="true" />
                      </button>
                    </p>
                  </InfoPopover>
                </div>
                <form className="c-harmonizer-codebooks__form" onSubmit={submit} noValidate>
                  <div className="c-harmonizer-codebooks__field">
                    <label htmlFor="codebook-name">Nombre</label>
                    <input
                      id="codebook-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Censo 2010"
                      aria-required="true"
                      aria-invalid={!!fieldErrors.name}
                      aria-describedby={fieldErrors.name ? 'codebook-name-error' : undefined}
                    />
                    {fieldErrors.name ? (
                      <p
                        id="codebook-name-error"
                        className="c-harmonizer-codebooks__error"
                        role="alert"
                      >
                        {fieldErrors.name}
                      </p>
                    ) : null}
                  </div>
                  <div className="c-harmonizer-codebooks__field">
                    <label htmlFor="codebook-file">Archivo</label>
                    <FileDropzone
                      id="codebook-file"
                      file={file}
                      onChange={chooseFile}
                      accept=".xls,.xlsx,.csv"
                      required
                      invalid={!!fieldErrors.file}
                      describedBy={
                        fieldErrors.file
                          ? 'codebook-file-error codebook-file-help'
                          : 'codebook-file-help'
                      }
                    />
                    {fieldErrors.file ? (
                      <p
                        id="codebook-file-error"
                        className="c-harmonizer-codebooks__error"
                        role="alert"
                      >
                        {fieldErrors.file}
                      </p>
                    ) : null}
                  </div>
                  <p id="codebook-file-help" className="form-help c-harmonizer-codebooks__help">
                    Hasta 20 MB. Los CSV deben estar en UTF-8.
                  </p>
                  <Button
                    type="submit"
                    variant="primary"
                    className="c-harmonizer-codebooks__submit"
                    disabled={uploading}
                  >
                    {uploading ? 'Subiendo…' : 'Subir diccionario'}
                  </Button>
                </form>
                {uploadError ? (
                  <p className="c-harmonizer-codebooks__error" role="alert">
                    {uploadError}
                  </p>
                ) : null}
                {uploaded ? (
                  <p className="c-harmonizer-codebooks__success" role="status">
                    Se subió «{uploaded.name}»:{' '}
                    {uploaded.tables
                      .map(
                        (t) => `${t.name ? `${t.name}, ` : ''}${variablesLabel(t.variableCount)}`,
                      )
                      .join('; ')}
                    .
                  </p>
                ) : null}
              </section>
            ) : null}

            {deleteError ? (
              <p className="c-harmonizer-codebooks__error" role="alert">
                {deleteError}
              </p>
            ) : null}

            <section aria-labelledby="codebooks-title">
              <h2 id="codebooks-title" className="cards-section__subtitle">
                Diccionarios
                <span className="cards-section__count">
                  {data.items.length.toLocaleString('es-MX')}
                </span>
              </h2>
              {data.items.length === 0 ? (
                <EmptyState
                  icon="pictogram-document"
                  title="Esta encuesta todavía no tiene diccionarios"
                >
                  {canEdit
                    ? 'Sube uno arriba. Después elige qué diccionario usa cada edición al mapearla.'
                    : null}
                </EmptyState>
              ) : (
                <TableScroll label="Diccionarios de la encuesta">
                  <table className="table-condensed c-harmonizer-codebooks__table">
                    <thead>
                      <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Tablas</th>
                        <th scope="col">Ediciones que lo usan</th>
                        <th scope="col">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.items.map((codebook) => (
                        <tr key={codebook.id}>
                          <td>
                            <strong>{codebook.name}</strong>
                            <div className="text-color-secondary c-harmonizer-codebooks__meta">
                              {codebook.fileName} (
                              {codebook.format === 'inegi'
                                ? 'descriptor del INEGI'
                                : 'plantilla CSV'}
                              )
                            </div>
                          </td>
                          <td>
                            <ul className="c-harmonizer-codebooks__list">
                              {codebook.tables.map((t) => (
                                <li key={t.name}>
                                  {t.name || 'Sin tabla'}: {variablesLabel(t.variableCount)}
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td>
                            {codebook.datasets.length === 0 ? (
                              <span className="text-color-secondary">Ninguna</span>
                            ) : (
                              <ul className="c-harmonizer-codebooks__list">
                                {codebook.datasets.map((d) => (
                                  <li key={d.id}>
                                    <Link
                                      to={`/harmonizer/datasets/${d.id}/${canEdit ? 'mapping' : 'harmonized'}`}
                                      className="hyperlink"
                                    >
                                      {d.name}
                                    </Link>{' '}
                                    <span className="text-color-secondary">
                                      ({d.year}
                                      {d.table ? `, tabla ${d.table}` : ''})
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                          <td>
                            <div className="c-harmonizer-codebooks__actions">
                              <Button
                                type="button"
                                variant="secondary"
                                size="small"
                                aria-label={`${openId === codebook.id ? 'Ocultar' : 'Ver'} variables de ${codebook.name}`}
                                aria-expanded={openId === codebook.id}
                                aria-controls={`codebook-detail-${codebook.id}`}
                                onClick={() => toggleDetail(codebook)}
                              >
                                {openId === codebook.id ? 'Ocultar variables' : 'Ver variables'}
                              </Button>
                              {canEdit ? (
                                <OverflowMenu
                                  label={`Más acciones de ${codebook.name}`}
                                  items={[
                                    {
                                      id: 'delete',
                                      label: 'Eliminar',
                                      danger: true,
                                      disabled: removingId === codebook.id,
                                      onSelect: () => requestRemove(codebook),
                                    },
                                  ]}
                                />
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScroll>
              )}
            </section>

            {openId ? (
              <section
                id={`codebook-detail-${openId}`}
                className="c-harmonizer-codebooks__panel"
                aria-labelledby="codebook-detail-title"
              >
                <h2 id="codebook-detail-title" className="c-harmonizer-codebooks__title">
                  {detail ? `Variables de «${detail.name}»` : 'Variables'}
                </h2>
                {detailError ? (
                  <p className="c-harmonizer-codebooks__error" role="alert">
                    {detailError}
                  </p>
                ) : !detail ? (
                  <p className="text-color-secondary" aria-live="polite">
                    Cargando…
                  </p>
                ) : (
                  detail.tables.map((table) => (
                    <div key={table.name}>
                      <h3 className="c-harmonizer-codebooks__subtitle">
                        {table.name || 'Sin tabla'}: {variablesLabel(table.variableCount)}
                      </h3>
                      <TableScroll label={`Diccionario de ${table.name || 'Sin tabla'}`}>
                        <table className="table-condensed c-harmonizer-codebooks__table">
                          <thead>
                            <tr>
                              <th scope="col">Variable</th>
                              <th scope="col">Descripción</th>
                              <th scope="col">Tipo</th>
                              <th scope="col">Categorías</th>
                            </tr>
                          </thead>
                          <tbody>
                            {table.variables.map((v) => (
                              <tr key={v.name}>
                                <td>
                                  <code>{v.name}</code>
                                </td>
                                <td>
                                  {v.label ?? '—'}
                                  {v.question ? (
                                    <div className="text-color-secondary c-harmonizer-codebooks__meta">
                                      {v.question}
                                    </div>
                                  ) : null}
                                  {v.section ? (
                                    <div className="text-color-secondary c-harmonizer-codebooks__meta">
                                      Sección: {v.section}
                                    </div>
                                  ) : null}
                                </td>
                                <td>
                                  {v.declaredType ? VALUE_TYPE_LABEL[v.declaredType] : '—'}
                                  {v.validRange ? (
                                    <div className="text-color-secondary c-harmonizer-codebooks__meta">
                                      {v.validRange}
                                    </div>
                                  ) : null}
                                </td>
                                <td>
                                  <CategoryList categories={v.categories} />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </TableScroll>
                    </div>
                  ))
                )}
              </section>
            ) : null}
          </>
        ) : null}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Borrar diccionario"
        message={
          pendingDelete ? (
            <>
              ¿Borrar el diccionario «{pendingDelete.name}»?{' '}
              {pendingDelete.datasets.length > 0
                ? 'Las ediciones que usan este diccionario se quedarán sin él. Sus mapeos y recodificaciones no cambian.'
                : 'Ninguna edición lo usa.'}{' '}
              Esto no se puede deshacer.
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
