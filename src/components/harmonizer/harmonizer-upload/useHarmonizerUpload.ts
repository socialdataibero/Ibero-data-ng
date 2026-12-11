import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  NEW_OPTION,
  type AnalysisUnit,
  type HarmonizerImportPhase,
  type HarmonizerSurvey,
  type MappingRouteState,
  type SourceDesign,
  type UploadEncoding,
} from '../../../core/models/harmonizer.model';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import {
  uploadEdition,
  waitForImport,
  type EditionUpload,
} from '../../../core/services/harmonizer-upload';
import { ApiError, errorMessage, fieldErrors } from '../../../core/api/http';
import { SOURCE_INFO_MISSING } from '../../../core/api/harmonizer-error-messages';
import { isValidYear } from '../../../core/utils/validation';
import type { Crumb } from '../../shared/page-header/PageHeader';

export const CRUMBS: Crumb[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Armonizador', href: '/harmonizer' },
  { label: 'Subir archivo' },
];

const EDITION_FILE = /\.(csv|gz|dbf)$/i;

/** Los campos con mensaje de error propio. */
type Field =
  | 'survey'
  | 'organization'
  | 'newSurveyName'
  | 'file'
  | 'datasetName'
  | 'datasetYear'
  | 'design'
  | 'unit';

type FieldErrors = Partial<Record<Field, string>>;

/**
 * Por qué no se puede subir el archivo, o `undefined` si se puede. El servidor lee como CSV lo que
 * no es DBF ni gzip, así que un Excel fallaría hasta después de subirlo completo.
 */
function fileProblem(file: File): string | undefined {
  return EDITION_FILE.test(file.name)
    ? undefined
    : 'El archivo debe ser CSV (.csv), CSV comprimido (.csv.gz) o DBF (.dbf).';
}

export function useHarmonizerUpload() {
  const navigate = useNavigate();
  const access = useHarmonizerAccess({ loadOrganizations: true });
  const [organizationId, setOrganizationId] = useState('');
  const [allSurveys, setSurveys] = useState<HarmonizerSurvey[]>([]);
  const [surveysLoading, setSurveysLoading] = useState(true);

  const [datasetName, setDatasetName] = useState('');
  const [datasetYear, setDatasetYear] = useState<number | ''>('');
  // `?survey=<id>`: llega desde «Subir archivo» de una encuesta y la deja elegida. Sin él, o si
  // la persona no puede editarla, hay que elegirla: una preseleccionada llevaría archivos a otra.
  const [searchParams] = useSearchParams();
  const [selectedSurveyId, setUploadSurveyId] = useState(() => searchParams.get('survey') ?? '');
  const surveys = allSurveys.filter(access.isSurveyEditable);
  const uploadSurveyId =
    selectedSurveyId === NEW_OPTION || surveys.some((survey) => survey.id === selectedSurveyId)
      ? selectedSurveyId
      : !surveysLoading && surveys.length === 0
        ? NEW_OPTION
        : '';
  const [newSurveyName, setNewSurveyName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  // When the server started processing the uploaded file (for the elapsed time on screen).
  const [processingStartedAt, setProcessingStartedAt] = useState(0);
  const [encoding, setEncoding] = useState<UploadEncoding>('auto');
  // Sin valor inicial: la persona debe elegirlos.
  const [design, setDesign] = useState<SourceDesign | ''>('');
  const [unit, setUnit] = useState<AnalysisUnit | ''>('');
  // `uploading`: the file is being sent; `processing`: the server is importing it.
  const [stage, setStage] = useState<'idle' | 'uploading' | 'processing'>('idle');
  const uploading = stage !== 'idle';
  const [progress, setProgress] = useState({ sent: 0, total: 0 });
  const [processing, setProcessing] = useState<{
    phase: HarmonizerImportPhase | null;
    rowsRead: number;
  }>({
    phase: null,
    rowsRead: 0,
  });
  const uploadRef = useRef<EditionUpload | null>(null);
  const pollRef = useRef<AbortController | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Leaving the page stops an upload in progress. An import already on the server goes on;
  // its edition shows up in the survey list when it finishes.
  useEffect(
    () => () => {
      uploadRef.current?.cancel();
      pollRef.current?.abort();
    },
    [],
  );

  // Closing or reloading the tab while the file is being sent loses the upload (the next one
  // starts from zero), so the browser asks first. Once the file is on the server (`processing`)
  // the import goes on without the page, so there is nothing to warn about.
  useEffect(() => {
    if (stage !== 'uploading') return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers only show the dialog when `returnValue` is set.
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [stage]);

  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const [validationAttempts, setValidationAttempts] = useState(0);

  // Lleva al primer campo con error al enviar y cuando el servidor rechaza la subida; no al
  // corregir un campo, que quitaría el foco de donde se escribe.
  useEffect(() => {
    if (uploading) return;
    const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]:enabled');
    invalid?.focus({ preventScroll: true });
    invalid?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [uploading, validationAttempts]);

  /** El cambio de un campo, que además quita su error. */
  const changing =
    <T>(field: Field, set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setErrors((current) => ({ ...current, [field]: undefined }));
    };

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    (async () => {
      try {
        const list = await harmonizerService.listSurveys(controller.signal);
        if (!active) return;
        setSurveys(list);
      } catch (err) {
        if (active) setError(errorMessage(err, 'No se pudieron cargar las encuestas.'));
      } finally {
        if (active) setSurveysLoading(false);
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  // El servidor elige el lector por la extensión; la codificación solo aplica a DBF.
  const isDbf = !!file && /\.dbf$/i.test(file.name);

  const chooseFile = (chosen: File | null) => {
    setFile(chosen);
    setErrors((current) => ({ ...current, file: chosen ? fileProblem(chosen) : undefined }));
  };

  const validate = useCallback((): FieldErrors => {
    const found: FieldErrors = {};
    if (!uploadSurveyId) found.survey = 'Selecciona una encuesta o crea una nueva.';
    if (uploadSurveyId === NEW_OPTION) {
      if (!organizationId) found.organization = 'Selecciona la organización de la encuesta.';
      if (!newSurveyName.trim()) {
        found.newSurveyName = 'El nombre de la nueva encuesta es obligatorio.';
      }
    }
    const problem = file ? fileProblem(file) : 'Selecciona un archivo CSV o DBF.';
    if (problem) found.file = problem;
    if (!datasetName.trim()) found.datasetName = 'El nombre de la edición es obligatorio.';
    if (datasetYear === '' || !isValidYear(String(datasetYear), 1900, 2100)) {
      found.datasetYear = 'Ingresa un año válido entre 1900 y 2100.';
    }
    if (!design) found.design = SOURCE_INFO_MISSING.design;
    if (!unit) found.unit = SOURCE_INFO_MISSING.unit;
    return found;
  }, [datasetName, datasetYear, uploadSurveyId, organizationId, newSurveyName, file, design, unit]);

  const submit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      if (uploading) return;
      setError(null);
      const found = validate();
      setErrors(found);
      if (Object.keys(found).length > 0) {
        setValidationAttempts((attempts) => attempts + 1);
        return;
      }
      if (!file || datasetYear === '' || !design || !unit) return;

      setStage('uploading');
      setProgress({ sent: 0, total: file.size });
      setProcessing({ phase: null, rowsRead: 0 });

      void (async () => {
        try {
          const upload = uploadEdition(
            file,
            {
              name: datasetName.trim(),
              year: Number(datasetYear),
              surveyId: uploadSurveyId,
              organizationId: uploadSurveyId === NEW_OPTION ? organizationId : undefined,
              newSurvey: uploadSurveyId === NEW_OPTION ? newSurveyName.trim() : undefined,
              encoding: isDbf ? encoding : undefined,
              design,
              unit,
            },
            (sent, total) => setProgress({ sent, total }),
          );
          uploadRef.current = upload;
          const importId = await upload.done;
          uploadRef.current = null;

          setProcessingStartedAt(Date.now());
          setStage('processing');
          const controller = new AbortController();
          pollRef.current = controller;
          const finished = await waitForImport(
            importId,
            (status) => setProcessing({ phase: status.phase, rowsRead: status.rowsRead }),
            controller.signal,
          );
          const { datasetId, renamedColumns, source } = finished.result!;
          const state: MappingRouteState = { renamedColumns, source };
          void navigate(`/harmonizer/datasets/${datasetId}/mapping`, { state });
        } catch (err) {
          // Cancelled by the user, or the page was left.
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (err instanceof ApiError && err.body?.code === 'survey_name_taken') {
            setErrors({
              newSurveyName:
                'Ya existe una encuesta con ese nombre. Elígela en la lista de encuestas.',
            });
            return;
          }
          if (err instanceof ApiError && err.body?.code === 'source_info_required') {
            const missing = Array.isArray(err.body.params?.missing) ? err.body.params.missing : [];
            setErrors({
              design: missing.includes('design') ? SOURCE_INFO_MISSING.design : undefined,
              unit: missing.includes('unit') ? SOURCE_INFO_MISSING.unit : undefined,
            });
            return;
          }
          if (err instanceof ApiError && err.body?.code === 'dataset_name_taken') {
            const survey = surveys.find((s) => s.id === uploadSurveyId);
            setErrors({
              datasetName: `Ya existe una edición llamada «${datasetName.trim()}» en ${
                survey ? `la encuesta «${survey.name}»` : 'esta encuesta'
              }. Usa otro nombre.`,
            });
            return;
          }
          if (
            err instanceof ApiError &&
            (err.body?.code === 'csv_not_utf8' ||
              err.body?.code === 'csv_empty' ||
              err.body?.code === 'csv_no_rows' ||
              err.body?.code === 'csv_invalid' ||
              err.body?.code === 'dbf_invalid' ||
              err.body?.code === 'dbf_field_unsupported' ||
              err.body?.code === 'dbf_not_utf8' ||
              err.body?.code === 'dbf_no_rows' ||
              err.body?.code === 'dbf_too_large' ||
              err.body?.code === 'gzip_invalid' ||
              err.body?.code === 'upload_too_large')
          ) {
            setErrors({ file: errorMessage(err, 'No se pudo leer el archivo.') });
            return;
          }
          const matched = fieldErrors(err, [
            'name',
            'year',
            'surveyId',
            'newSurvey',
            'organizationId',
            'encoding',
            'design',
            'unit',
          ]);
          setErrors({
            survey: matched.surveyId,
            organization: matched.organizationId,
            newSurveyName: matched.newSurvey,
            file: matched.encoding,
            datasetName: matched.name,
            datasetYear: matched.year,
            design: matched.design,
            unit: matched.unit,
          });

          if (Object.keys(matched).length === 0) {
            const fallback = pollRef.current
              ? 'Se recibió el archivo. No se pudo consultar el estado de la importación. Revisa la encuesta en el Armonizador.'
              : 'No se pudo subir el archivo.';
            setError(errorMessage(err, fallback));
          }
        } finally {
          uploadRef.current = null;
          pollRef.current = null;
          setStage('idle');
        }
      })();
    },
    [
      uploading,
      organizationId,
      validate,
      file,
      datasetYear,
      uploadSurveyId,
      newSurveyName,
      datasetName,
      isDbf,
      encoding,
      design,
      unit,
      surveys,
      navigate,
    ],
  );

  const cancelUpload = useCallback(() => {
    uploadRef.current?.cancel();
  }, []);

  return {
    formRef,
    processingStartedAt,
    fileSize: file?.size ?? 0,
    surveys,
    surveysLoading,
    organizations: access.editableOrganizations,
    organizationId,
    setOrganizationId: changing('organization', setOrganizationId),
    accessLoading: access.loading,
    accessError: access.error,
    canCreate: access.canCreate,
    datasetName,
    setDatasetName: changing('datasetName', setDatasetName),
    datasetYear,
    setDatasetYear: changing('datasetYear', setDatasetYear),
    uploadSurveyId,
    setUploadSurveyId: changing('survey', setUploadSurveyId),
    newSurveyName,
    setNewSurveyName: changing('newSurveyName', setNewSurveyName),
    file,
    chooseFile,
    isDbf,
    encoding,
    setEncoding,
    design,
    setDesign: changing<SourceDesign>('design', setDesign),
    unit,
    setUnit: changing<AnalysisUnit>('unit', setUnit),
    uploading,
    stage,
    progress,
    processing,
    cancelUpload,
    error,
    fieldErrors: errors,
    submit,
    newOption: NEW_OPTION,
  };
}
