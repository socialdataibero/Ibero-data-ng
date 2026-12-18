import { useHarmonizerListHref } from '../../../core/hooks/useHarmonizerListHref';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import type {
  DatasetHarmonizedView,
  ExportFormat,
  SurveyHarmonizedView,
} from '../../../core/models/harmonizer.model';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import { datasetsService } from '../../../core/services/datasets.service';
import { usePublishConfirm } from '../../shared/publish-confirm/usePublishConfirm';
import { filePublishRequest } from '../../shared/publish-confirm/publish-requests';
import { resourcesService } from '../../../core/services/resources.service';
import { errorMessage, isSurveyNotFound } from '../../../core/api/http';
import type { Dataset } from '../../../core/models/dataset.model';
import type { Crumb } from '../../shared/page-header/PageHeader';
import { responseKey, useVariableSelection } from './useVariableSelection';

const ATTACH_RESULTS_LIMIT = 8;
/** La selección de variables se aplica en el servidor: se espera a que el usuario deje de marcar. */
const SELECTION_DEBOUNCE_MS = 400;

// Columnas que agrega el servidor a la vista por encuesta. En las descargas se
// llaman igual (`_dataset`, `_year`, `_row`); en pantalla se muestran con
// `label` y `title` explica de dónde salen.
export const SURVEY_ORIGIN_COLUMNS: Record<string, { label: string; title: string }> = {
  _dataset: {
    label: 'Edición',
    title: 'Edición de la que viene la fila. En las descargas es la columna _dataset.',
  },
  _year: {
    label: 'Año',
    title: 'Año de la edición. En las descargas es la columna _year.',
  },
  _row: {
    label: 'Fila',
    title:
      'Número de registro en el archivo original, sin contar el encabezado. En las descargas es la columna _row.',
  },
};
const SURVEY_ORIGIN_KEYS = Object.keys(SURVEY_ORIGIN_COLUMNS);

// Filas por página (SDI-93). El servidor admite hasta 500.
export const PAGE_SIZES = [50, 100, 500];
const DEFAULT_PAGE_SIZE = 100;

function pageSizeFrom(value: string | null): number {
  const size = Number(value);
  return PAGE_SIZES.includes(size) ? size : DEFAULT_PAGE_SIZE;
}

/** Ejemplo para el título del recurso: con una o dos variables ocultas, las nombra. */
function titleExample(source: string, available: string[], visible: string[]): string {
  const shown = new Set(visible);
  const left = available.filter((name) => !shown.has(name));
  return left.length === 1 || left.length === 2 ? `${source} sin ${left.join(' ni ')}` : source;
}

const NO_WARNINGS: SurveyHarmonizedView['codeWarnings'] = [];

export function useHarmonizerView() {
  const { datasetId, surveyId } = useParams<{ datasetId?: string; surveyId?: string }>();
  const listHref = useHarmonizerListHref();
  const [searchParams, setSearchParams] = useSearchParams();

  const [datasetView, setDatasetView] = useState<DatasetHarmonizedView | null>(null);
  const [surveyView, setSurveyView] = useState<SurveyHarmonizedView | null>(null);
  const { canEdit } = useHarmonizerAccess({
    surveyId: datasetId
      ? datasetView?.dataset.id === datasetId
        ? datasetView.dataset.surveyId
        : undefined
      : surveyId,
  });
  // `loading` es la primera carga (esqueleto); `refreshing`, un cambio de página o de
  // variables con la tabla ya en pantalla.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [surveyNotFound, setSurveyNotFound] = useState(false);
  const loadedFor = useRef<string | null>(null);
  /** Lo último que se cargó (destino, página y columnas), para no pedirlo dos veces. */
  const lastFetch = useRef<string | null>(null);

  const selection = useVariableSelection(
    surveyView?.availableVariables ?? null,
    surveyView?.codeWarnings ?? NO_WARNINGS,
  );
  const requestRef = useRef(selection.request);
  requestRef.current = selection.request;
  // La tabla pide las columnas cuando el usuario deja de marcar (y vuelve a la página 1).
  const [requestKey, setRequestKey] = useState(selection.requestKey);
  const [pageSize, setPageSizeState] = useState(() => pageSizeFrom(searchParams.get('limit')));
  const [page, setPage] = useState(1);

  const [downloading, setDownloading] = useState<ExportFormat | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const publish = usePublishConfirm();
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachQuery, setAttachQuery] = useState('');
  const [attachResults, setAttachResults] = useState<Dataset[]>([]);
  const [attachSearching, setAttachSearching] = useState(false);
  const [attachTarget, setAttachTarget] = useState<Dataset | null>(null);
  const [attachTitle, setAttachTitle] = useState('');
  const [attaching, setAttaching] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const [attachedTo, setAttachedTo] = useState<{ dataset: Dataset; title: string | null } | null>(
    null,
  );

  useEffect(() => {
    if (selection.requestKey === requestKey) return undefined;
    const timer = window.setTimeout(() => {
      setRequestKey(selection.requestKey);
      setPage(1);
    }, SELECTION_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [selection.requestKey, requestKey]);

  // El servidor manda solo la página pedida (SDI-93). Las variables elegidas también se
  // aplican en el servidor, así que la tabla coincide con la descarga.
  useEffect(() => {
    const target = datasetId ?? surveyId ?? null;
    const fetchId = `${target}|${page}|${pageSize}|${datasetId ? '' : requestKey}`;
    // La primera respuesta da las variables de la encuesta y la clave cambia de forma, no de
    // columnas: no se vuelve a pedir.
    if (lastFetch.current === fetchId) {
      setRefreshing(false);
      return undefined;
    }
    let active = true;
    const controller = new AbortController();
    if (loadedFor.current === target) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);
    setSurveyNotFound(false);
    const request = { limit: pageSize, offset: (page - 1) * pageSize };
    (async () => {
      try {
        if (datasetId) {
          const view = await harmonizerService.getDatasetHarmonized(
            datasetId,
            request,
            controller.signal,
          );
          if (!active) return;
          setDatasetView(view);
          setSurveyView(null);
          lastFetch.current = fetchId;
        } else if (surveyId) {
          const view = await harmonizerService.getSurveyHarmonized(
            surveyId,
            requestRef.current,
            request,
            controller.signal,
          );
          if (!active) return;
          setSurveyView(view);
          setDatasetView(null);
          lastFetch.current = `${target}|${page}|${pageSize}|${responseKey(view)}`;
        }
        loadedFor.current = target;
      } catch (err) {
        if (!active) return;
        if (isSurveyNotFound(err)) setSurveyNotFound(true);
        else setLoadError(errorMessage(err, 'No se pudo cargar la vista armonizada.'));
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
    // `requestKey` representa a `requestRef.current` (la selección ya esperada).
  }, [datasetId, surveyId, page, pageSize, requestKey]);

  const headers = useMemo(() => {
    if (datasetView) return datasetView.headers;
    if (surveyView) return [...SURVEY_ORIGIN_KEYS, ...surveyView.headers];
    return [];
  }, [datasetView, surveyView]);

  const rows = datasetView?.rows ?? surveyView?.rows ?? [];
  // Parallel to `rows`: the columns whose value is a kept «No especificado» code.
  const notSpecified = datasetView?.notSpecified ?? surveyView?.notSpecified ?? [];
  const total = datasetView?.total ?? surveyView?.total ?? 0;
  const offset = datasetView?.offset ?? surveyView?.offset ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const firstRow = rows.length > 0 ? offset + 1 : 0;
  const lastRow = offset + rows.length;

  const goToPage = useCallback(
    (target: number) => setPage(Math.min(Math.max(1, target), totalPages)),
    [totalPages],
  );

  const setPageSize = useCallback(
    (size: number) => {
      setPageSizeState(size);
      setPage(1);
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev);
          params.set('limit', String(size));
          return params;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const title = datasetView
    ? `${datasetView.dataset.name} (${datasetView.dataset.year})`
    : (surveyView?.survey.name ?? '');

  const download = useCallback(
    (format: ExportFormat) => {
      setDownloading(format);
      setDownloadError(null);
      void (async () => {
        try {
          if (datasetId) {
            await harmonizerService.downloadDatasetExport(datasetId, format);
          } else if (surveyId) {
            await harmonizerService.downloadSurveyExport(surveyId, format, selection.request);
          }
        } catch (err) {
          setDownloadError(errorMessage(err, 'No se pudo descargar el archivo.'));
        } finally {
          setDownloading(null);
        }
      })();
    },
    [datasetId, surveyId, selection.request],
  );

  useEffect(() => {
    if (!attachOpen) return;
    let active = true;
    const controller = new AbortController();
    setAttachSearching(true);
    (async () => {
      try {
        const { items } = await datasetsService.listAllPaged({
          q: attachQuery,
          limit: ATTACH_RESULTS_LIMIT,
          editable: true,
        });
        if (!active) return;
        setAttachResults(items);
      } catch {
        if (!active) return;
        setAttachResults([]);
      } finally {
        if (active) setAttachSearching(false);
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
  }, [attachOpen, attachQuery]);

  const openAttach = useCallback(() => {
    setAttachOpen(true);
    setAttachedTo(null);
    setAttachError(null);
  }, []);

  const closeAttach = useCallback(() => {
    setAttachOpen(false);
    setAttachQuery('');
    setAttachResults([]);
    setAttachTarget(null);
    setAttachTitle('');
    setAttachError(null);
  }, []);

  const confirmAttach = useCallback(() => {
    if (!attachTarget) return;
    void (async () => {
      const name = attachTitle.trim();
      // En un conjunto público, la vista queda descargable para cualquiera: se confirma antes.
      if (
        attachTarget.visibility === 'PUBLIC' &&
        !(await publish.ask(
          filePublishRequest(
            attachTarget.title,
            { id: 'view', name: name || 'Vista armonizada' },
            'attach',
          ),
        ))
      ) {
        return;
      }
      setAttaching(true);
      setAttachError(null);
      try {
        // The server writes the harmonized Parquet straight into the dataset: the file never
        // comes to the browser (the census does not fit the upload).
        const source = datasetId
          ? { editionId: datasetId }
          : surveyId
            ? { surveyId, ...selection.request }
            : null;
        if (!source) throw new Error('missing source');
        const resource = await resourcesService.attachHarmonized(
          attachTarget.organizationId,
          attachTarget.id,
          name ? { ...source, title: name } : source,
        );

        setAttachedTo({ dataset: attachTarget, title: resource.title });
        closeAttach();
      } catch (err) {
        setAttachError(errorMessage(err, 'No se pudo adjuntar al conjunto de datos.'));
      } finally {
        setAttaching(false);
      }
    })();
  }, [attachTarget, attachTitle, closeAttach, datasetId, surveyId, selection.request, publish]);

  const crumbs: Crumb[] = [
    { label: 'Inicio', href: '/dashboard' },
    { label: 'Armonizador', href: listHref },
    { label: 'Vista armonizada' },
  ];

  return {
    publishDialog: publish.dialog,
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
    originCount: surveyView ? SURVEY_ORIGIN_KEYS.length : 0,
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
    attachTitleExample: titleExample(
      title,
      surveyView?.availableVariables ?? [],
      selection.visible,
    ),
    attaching,
    attachError,
    attachedTo,
    openAttach,
    closeAttach,
    selectAttachTarget: setAttachTarget,
    confirmAttach,
    crumbs,
    listHref,
  };
}
