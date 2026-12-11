import { ImportProgress } from './ImportProgress';
import { useEffect, useRef } from 'react';
import { Button } from 'sectei-library';
import {
  ANALYSIS_UNIT_LABEL,
  SOURCE_DESIGN_LABEL,
  UPLOAD_ENCODING_LABEL,
  type AnalysisUnit,
  type SourceDesign,
  type UploadEncoding,
} from '../../../core/models/harmonizer.model';
import { useHarmonizerListHref } from '../../../core/hooks/useHarmonizerListHref';
import { FileDropzone } from '../../shared/file-dropzone/FileDropzone';
import { InfoPopover } from '../../shared/info-popover/InfoPopover';
import { PageHeader } from '../../shared/page-header/PageHeader';
import { CRUMBS, useHarmonizerUpload } from './useHarmonizerUpload';
import '../../dataset-create/dataset-create.css';
import './harmonizer-upload.css';

const DESIGN_HELP: Record<SourceDesign | '', string> = {
  '': 'Censal si se enumeró a toda la población; muestral si cada registro representa a varias unidades.',
  census: 'Se enumeró a toda la población, como en el Censo de Población.',
  sample:
    'Cada registro representa a varias unidades, como en la ENIGH. En el mapeo marcarás la columna del factor de expansión.',
};

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'];

function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toLocaleString('es-MX', { maximumFractionDigits: unit === 0 ? 0 : 1 })} ${BYTE_UNITS[unit]}`;
}

export function HarmonizerUpload() {
  const {
    formRef,
    processingStartedAt,
    fileSize,
    surveys,
    surveysLoading,
    organizations,
    organizationId,
    setOrganizationId,
    accessLoading,
    accessError,
    canCreate,
    datasetName,
    setDatasetName,
    datasetYear,
    setDatasetYear,
    uploadSurveyId,
    setUploadSurveyId,
    newSurveyName,
    setNewSurveyName,
    file,
    chooseFile,
    isDbf,
    encoding,
    setEncoding,
    design,
    setDesign,
    unit,
    setUnit,
    uploading,
    stage,
    progress,
    processing,
    cancelUpload,
    error,
    fieldErrors,
    submit,
    newOption,
  } = useHarmonizerUpload();

  const listHref = useHarmonizerListHref();

  // Keep focus in the workflow when the submit or cancel button disappears.
  const progressRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const restoreSubmitFocus = useRef(false);
  useEffect(() => {
    if (stage === 'idle' && restoreSubmitFocus.current) {
      restoreSubmitFocus.current = false;
      submitRef.current?.focus();
    }
    if (
      stage === 'uploading' ||
      (stage === 'processing' && document.activeElement === document.body)
    ) {
      progressRef.current?.focus({ preventScroll: true });
    }
    if (stage !== 'idle') {
      progressRef.current?.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  }, [stage]);

  useEffect(() => {
    if (stage === 'idle' && error && document.activeElement === document.body) {
      errorRef.current?.focus({ preventScroll: true });
      errorRef.current?.scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  }, [error, stage]);

  function handleCancelUpload() {
    restoreSubmitFocus.current = true;
    cancelUpload();
  }

  const header = (
    <PageHeader
      title="Subir archivo"
      intro={
        canCreate
          ? 'Sube una edición a una encuesta que ya existe o crea la encuesta al mismo tiempo.'
          : undefined
      }
      crumbs={CRUMBS}
    />
  );

  if (accessLoading || accessError || !canCreate) {
    return (
      <div className="c-dataset-create c-harmonizer-upload">
        {header}
        <div className="container width-fixed c-dataset-create__body">
          {accessLoading ? (
            <p role="status">Cargando organizaciones…</p>
          ) : accessError ? (
            <p className="c-dataset-create__error" role="alert">
              {accessError}
            </p>
          ) : (
            <p role="status">
              Necesitas el rol Administrador o Editor en una organización para subir archivos.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="c-dataset-create c-harmonizer-upload">
      {header}
      <div className="container width-fixed c-dataset-create__body">
        <form
          ref={formRef}
          className="c-dataset-create__form"
          onSubmit={submit}
          aria-busy={uploading}
          noValidate
        >
          <div className="c-dataset-create__columns">
            <div className="c-dataset-create__column">
              <fieldset className="c-dataset-create__section" disabled={uploading}>
                <legend className="c-dataset-create__legend">Encuesta</legend>

                <div className="c-dataset-create__field">
                  <label htmlFor="dataset-survey">Encuesta a la que pertenece *</label>
                  <select
                    id="dataset-survey"
                    value={uploadSurveyId}
                    onChange={(e) => setUploadSurveyId(e.target.value)}
                    name="uploadSurveyId"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.survey}
                    aria-describedby={fieldErrors.survey ? 'dataset-survey-error' : undefined}
                  >
                    <option value="" disabled>
                      {surveysLoading ? 'Cargando encuestas…' : '— Selecciona —'}
                    </option>
                    <option value={newOption}>Crear nueva encuesta…</option>
                    {surveys.map((survey) => (
                      <option key={survey.id} value={survey.id}>
                        {survey.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.survey ? (
                    <p id="dataset-survey-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.survey}
                    </p>
                  ) : null}
                </div>

                {uploadSurveyId === newOption ? (
                  <>
                    <div className="c-dataset-create__field">
                      <label htmlFor="new-survey">Nombre de la nueva encuesta *</label>
                      <input
                        id="new-survey"
                        type="text"
                        value={newSurveyName}
                        onChange={(e) => setNewSurveyName(e.target.value)}
                        name="newSurveyName"
                        placeholder="Ej: Socioeconómica"
                        aria-required="true"
                        aria-invalid={!!fieldErrors.newSurveyName}
                        aria-describedby={
                          fieldErrors.newSurveyName ? 'new-survey-error' : undefined
                        }
                      />
                      {fieldErrors.newSurveyName ? (
                        <p id="new-survey-error" className="c-dataset-create__error" role="alert">
                          {fieldErrors.newSurveyName}
                        </p>
                      ) : null}
                    </div>

                    <div className="c-dataset-create__field">
                      <label htmlFor="upload-organization">Organización *</label>
                      <select
                        id="upload-organization"
                        name="organizationId"
                        value={organizationId}
                        onChange={(event) => setOrganizationId(event.target.value)}
                        disabled={organizations.length === 0}
                        aria-required="true"
                        aria-invalid={!!fieldErrors.organization}
                        aria-describedby={
                          organizations.length === 0
                            ? 'upload-organization-help'
                            : fieldErrors.organization
                              ? 'upload-organization-error'
                              : undefined
                        }
                      >
                        <option value="">— Selecciona —</option>
                        {organizations.map((organization) => (
                          <option key={organization.id} value={organization.id}>
                            {organization.name}
                          </option>
                        ))}
                      </select>
                      {organizations.length === 0 ? (
                        <p id="upload-organization-help" className="form-help" role="status">
                          Necesitas el rol Administrador o Editor en una organización para crear
                          encuestas.
                        </p>
                      ) : fieldErrors.organization ? (
                        <p
                          id="upload-organization-error"
                          className="c-dataset-create__error"
                          role="alert"
                        >
                          {fieldErrors.organization}
                        </p>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </fieldset>

              <fieldset className="c-dataset-create__section" disabled={uploading}>
                <legend className="c-dataset-create__legend">Edición</legend>

                <div className="c-dataset-create__field">
                  <label htmlFor="dataset-name">Nombre de la edición *</label>
                  <input
                    id="dataset-name"
                    type="text"
                    value={datasetName}
                    onChange={(e) => setDatasetName(e.target.value)}
                    name="datasetName"
                    placeholder="Ej: ENIGH 2024"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.datasetName}
                    aria-describedby={
                      fieldErrors.datasetName ? 'dataset-name-error' : 'dataset-name-help'
                    }
                  />
                  {fieldErrors.datasetName ? (
                    <p id="dataset-name-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.datasetName}
                    </p>
                  ) : (
                    <p id="dataset-name-help" className="form-help">
                      Así aparecerá en la vista armonizada.
                    </p>
                  )}
                </div>

                <div className="c-dataset-create__field">
                  <label htmlFor="dataset-year">Año *</label>
                  <input
                    id="dataset-year"
                    type="number"
                    min={1900}
                    max={2100}
                    value={datasetYear}
                    onChange={(e) =>
                      setDatasetYear(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    name="datasetYear"
                    placeholder="2024"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.datasetYear}
                    aria-describedby={fieldErrors.datasetYear ? 'dataset-year-error' : undefined}
                  />
                  {fieldErrors.datasetYear ? (
                    <p id="dataset-year-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.datasetYear}
                    </p>
                  ) : null}
                </div>
              </fieldset>
            </div>

            <div className="c-dataset-create__column">
              <fieldset className="c-dataset-create__section" disabled={uploading}>
                <legend className="c-dataset-create__legend">Archivo</legend>

                <div className="c-dataset-create__field">
                  <div className="c-harmonizer-upload__label-row">
                    <label htmlFor="dataset-file">Archivo CSV o DBF *</label>
                    <InfoPopover label="Formatos aceptados">
                      <ul>
                        <li>CSV en UTF-8 (.csv), también comprimido con gzip (.csv.gz).</li>
                        <li>Tabla DBF (.dbf).</li>
                      </ul>
                      <p>
                        Todo se guarda como texto, sin inferir tipos, y las celdas vacías se quedan
                        vacías.
                      </p>
                    </InfoPopover>
                  </div>
                  <FileDropzone
                    id="dataset-file"
                    file={file}
                    onChange={chooseFile}
                    accept=".csv,.gz,.dbf"
                    disabled={uploading}
                    required
                    invalid={!!fieldErrors.file}
                    describedBy={fieldErrors.file ? 'dataset-file-error' : undefined}
                  />
                  {fieldErrors.file ? (
                    <p id="dataset-file-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.file}
                    </p>
                  ) : null}
                </div>

                {isDbf ? (
                  <div className="c-dataset-create__field">
                    <div className="c-harmonizer-upload__label-row">
                      <label htmlFor="dataset-encoding">Codificación del DBF</label>
                      <InfoPopover label="Cuál elegir">
                        <p>
                          «Detectar automáticamente» usa la que indica el archivo o, si no la
                          indica, la deduce del texto.
                        </p>
                        <p>
                          Si después ves letras raras (por ejemplo «Ca¤itas» o «CaÃ±itas»), elimina
                          la edición y súbela de nuevo eligiendo otra.
                        </p>
                      </InfoPopover>
                    </div>
                    <select
                      id="dataset-encoding"
                      value={encoding}
                      onChange={(e) => setEncoding(e.target.value as UploadEncoding)}
                      name="encoding"
                      aria-describedby="dataset-encoding-help"
                    >
                      {(Object.keys(UPLOAD_ENCODING_LABEL) as UploadEncoding[]).map((value) => (
                        <option key={value} value={value}>
                          {UPLOAD_ENCODING_LABEL[value]}
                        </option>
                      ))}
                    </select>
                    <p id="dataset-encoding-help" className="form-help">
                      Define cómo se leen los acentos y la ñ.
                    </p>
                  </div>
                ) : null}
              </fieldset>

              <fieldset className="c-dataset-create__section" disabled={uploading}>
                <legend className="c-dataset-create__legend">Fuente</legend>

                <div className="c-dataset-create__field">
                  <label htmlFor="dataset-design">Diseño de la fuente *</label>
                  <select
                    id="dataset-design"
                    value={design}
                    onChange={(e) => setDesign(e.target.value as SourceDesign)}
                    name="design"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.design}
                    aria-describedby={
                      fieldErrors.design ? 'dataset-design-error' : 'dataset-design-help'
                    }
                  >
                    <option value="" disabled>
                      — Selecciona —
                    </option>
                    {(Object.keys(SOURCE_DESIGN_LABEL) as SourceDesign[]).map((value) => (
                      <option key={value} value={value}>
                        {SOURCE_DESIGN_LABEL[value]}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.design ? (
                    <p id="dataset-design-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.design}
                    </p>
                  ) : (
                    <p id="dataset-design-help" className="form-help" aria-live="polite">
                      {DESIGN_HELP[design]}
                    </p>
                  )}
                </div>

                <div className="c-dataset-create__field">
                  <label htmlFor="dataset-unit">Unidad de análisis *</label>
                  <select
                    id="dataset-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as AnalysisUnit)}
                    name="unit"
                    aria-required="true"
                    aria-invalid={!!fieldErrors.unit}
                    aria-describedby={fieldErrors.unit ? 'dataset-unit-error' : 'dataset-unit-help'}
                  >
                    <option value="" disabled>
                      — Selecciona —
                    </option>
                    {(Object.keys(ANALYSIS_UNIT_LABEL) as AnalysisUnit[]).map((value) => (
                      <option key={value} value={value}>
                        {ANALYSIS_UNIT_LABEL[value]}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.unit ? (
                    <p id="dataset-unit-error" className="c-dataset-create__error" role="alert">
                      {fieldErrors.unit}
                    </p>
                  ) : (
                    <p id="dataset-unit-help" className="form-help">
                      Qué representa cada fila del archivo.
                    </p>
                  )}
                </div>
              </fieldset>
            </div>
          </div>

          {error ? (
            <p
              ref={errorRef}
              className="c-dataset-create__error c-dataset-create__save-error"
              role="alert"
              tabIndex={-1}
            >
              {error}
            </p>
          ) : null}

          {stage === 'uploading' ? (
            <div
              className="c-harmonizer-upload__progress"
              role="status"
              tabIndex={-1}
              ref={progressRef}
            >
              <label htmlFor="upload-progress">
                Subiendo {formatBytes(progress.sent)} de {formatBytes(progress.total)}
                {progress.total > 0
                  ? ` (${Math.floor((progress.sent / progress.total) * 100)} %)`
                  : ''}
              </label>
              <progress id="upload-progress" max={progress.total || 1} value={progress.sent} />
              <p className="form-help">
                Si se corta la conexión, la subida se reintenta sola. No cierres esta página hasta
                que termine.
              </p>
              <Button type="button" variant="secondary" onClick={handleCancelUpload}>
                Cancelar subida
              </Button>
            </div>
          ) : null}

          {stage === 'processing' ? (
            <div
              className="c-harmonizer-upload__progress"
              role="status"
              tabIndex={-1}
              ref={progressRef}
            >
              <ImportProgress
                phase={processing.phase}
                rowsRead={processing.rowsRead}
                fileSize={fileSize}
                startedAt={processingStartedAt}
              />
            </div>
          ) : null}

          <div className="c-dataset-create__footer">
            <div className="c-dataset-create__actions">
              {/* Al subir, salir de la página cancela el envío: para eso está «Cancelar subida». */}
              {uploading ? null : (
                <Button type="button" variant="secondary" href={listHref}>
                  Cancelar
                </Button>
              )}
              <Button
                ref={submitRef}
                type="submit"
                variant="primary"
                icon="pictogram-file-upload"
                disabled={uploading}
              >
                {stage === 'processing'
                  ? 'Procesando…'
                  : uploading
                    ? 'Subiendo…'
                    : 'Subir y mapear'}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
