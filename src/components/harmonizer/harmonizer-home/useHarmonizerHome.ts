import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import { errorMessage } from '../../../core/api/http';
import type {
  HarmonizerDatasetSummary,
  HarmonizerSurvey,
  HarmonizerSurveyOrganizationOption,
} from '../../../core/models/harmonizer.model';
import {
  editionMatches,
  filterIdsFrom,
  filtersFromIds,
  filtersFromParams,
  isFiltering,
  paramsFromFilters,
  surveyFilterSections,
  type SurveyListFilters,
  type SurveySort,
} from '../../../core/utils/survey-list';
import type { Crumb } from '../../shared/page-header/PageHeader';

export const CRUMBS: Crumb[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Armonizador', href: '/harmonizer' },
  { label: 'Encuestas' },
];

// Plegadas, 25 encuestas caben en poco más de una pantalla.
const PAGE_SIZE = 25;
/** Encuestas desplegadas, para encontrarlas igual al volver de otra pantalla en la misma pestaña. */
const EXPANDED_KEY = 'ibero_harmonizer_expanded_surveys';

function toggled(set: Set<string>, id: string, on: boolean): Set<string> {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
}

function readExpanded(): Set<string> {
  try {
    const ids: unknown = JSON.parse(sessionStorage.getItem(EXPANDED_KEY) ?? '[]');
    return new Set(
      Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function writeExpanded(ids: Set<string>) {
  try {
    sessionStorage.setItem(EXPANDED_KEY, JSON.stringify([...ids]));
  } catch {
    // Sin almacenamiento (ventana privada, bloqueado) la lista funciona igual, solo no lo recuerda.
  }
}

export function useHarmonizerHome() {
  const access = useHarmonizerAccess();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(searchParams), [searchParams]);
  const { q, sort, page } = filters;
  // Las listas cambian de identidad en cada lectura de la URL: el efecto de carga depende de su texto.
  const org = filters.org.join(',');
  const status = filters.status.join(',');
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Casillas marcadas en el panel; se aplican con «Aplicar filtros».
  const [draftFilterIds, setDraftFilterIds] = useState<string[]>([]);
  const [surveys, setSurveys] = useState<HarmonizerSurvey[]>([]);
  const [total, setTotal] = useState(0);
  const [organizationOptions, setOrganizationOptions] = useState<
    HarmonizerSurveyOrganizationOption[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<HarmonizerSurvey | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [pendingDatasetDelete, setPendingDatasetDelete] = useState<{
    survey: HarmonizerSurvey;
    dataset: HarmonizerDatasetSummary;
  } | null>(null);
  const [removingDatasetId, setRemovingDatasetId] = useState<string | null>(null);
  const [downloadingDatasetId, setDownloadingDatasetId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  // Encuestas desplegadas a mano y las que muestran todas sus ediciones. Viven aquí, no en cada
  // tarjeta, para sobrevivir a la recarga de la lista tras borrar o filtrar.
  const [expandedIds, setExpandedIds] = useState<Set<string>>(readExpanded);
  const [showAllIds, setShowAllIds] = useState<Set<string>>(() => new Set());
  // Las que abrió la búsqueda (una edición coincide) duran lo que dure esa búsqueda, menos las
  // que el usuario cierre; no se guardan, para que limpiar la búsqueda vuelva a plegarlas.
  const [searchExpandedIds, setSearchExpandedIds] = useState<Set<string>>(() => new Set());
  const [searchCollapsedIds, setSearchCollapsedIds] = useState<Set<string>>(() => new Set());

  /**
   * Cambia filtros en la URL. Cualquier cambio vuelve a la página 1 salvo que diga otra página.
   * `replace` no deja una entrada en el historial (lo que se escribe en la búsqueda).
   */
  const updateFilters = (change: Partial<SurveyListFilters>, replace = false) =>
    setSearchParams(
      (prev) => paramsFromFilters({ ...filtersFromParams(prev), page: 1, ...change }),
      { replace },
    );

  useEffect(() => writeExpanded(expandedIds), [expandedIds]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const result = await harmonizerService.listSurveysPaged(
          {
            limit: PAGE_SIZE,
            offset: (page - 1) * PAGE_SIZE,
            q,
            organizationIds: filters.org,
            statuses: filters.status,
            sort,
          },
          controller.signal,
        );
        if (!active) return;
        // Una página que ya no existe (se borró su última encuesta, o la URL es vieja): la última.
        if (result.items.length === 0 && page > 1 && result.total > 0) {
          updateFilters({ page: Math.ceil(result.total / PAGE_SIZE) }, true);
          return;
        }
        setSurveys(result.items);
        setTotal(result.total);
        setOrganizationOptions(result.organizations);
        setHasLoaded(true);
        // Lo que encontró la búsqueda en una edición se ve sin abrir la encuesta.
        setSearchExpandedIds(
          new Set(
            q.trim()
              ? result.items
                  .filter((s) => s.datasets.some((d) => editionMatches(d, q)))
                  .map((s) => s.id)
              : [],
          ),
        );
        setSearchCollapsedIds(new Set());
      } catch (err) {
        if (!active) return;
        setLoadError(errorMessage(err, 'No se pudieron cargar las encuestas.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- updateFilters only wraps setSearchParams
  }, [q, org, status, sort, page, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  /** Encuestas que el usuario puede leer, sin filtros: la suma de sus organizaciones. */
  const unfilteredTotal = organizationOptions.reduce((sum, o) => sum + o.surveys, 0);

  const goTo = (target: number) => {
    updateFilters({ page: Math.min(Math.max(1, target), totalPages) });
  };

  const onSearch = (text: string) => updateFilters({ q: text });
  const setSort = (value: SurveySort) => updateFilters({ sort: value });
  const clearFilters = () => updateFilters({ q: '', org: [], status: [] });

  // Panel de filtros, como en Organizaciones y Conjuntos de datos.
  const filterSections = surveyFilterSections(organizationOptions);
  const activeFilterCount = filters.org.length + filters.status.length;
  const openFilters = () => {
    setDraftFilterIds(filterIdsFrom(filters));
    setFiltersOpen(true);
  };
  const closeFilters = () => setFiltersOpen(false);
  const applyFilters = (ids: string[]) => updateFilters(filtersFromIds(ids));
  const activeFilterIds = filterIdsFrom(filters);
  const removeFilter = (id: string) => applyFilters(activeFilterIds.filter((f) => f !== id));
  const clearPanelFilters = () => {
    setDraftFilterIds([]);
    updateFilters({ org: [], status: [] });
  };

  /** Ediciones de la encuesta que encontró la búsqueda, para resaltarlas y no recortarlas. */
  const matchedEditionIds = (survey: HarmonizerSurvey): Set<string> =>
    new Set(q.trim() ? survey.datasets.filter((d) => editionMatches(d, q)).map((d) => d.id) : []);

  const isExpanded = (survey: HarmonizerSurvey) =>
    expandedIds.has(survey.id) ||
    (searchExpandedIds.has(survey.id) && !searchCollapsedIds.has(survey.id));
  const toggleExpanded = (survey: HarmonizerSurvey) => {
    const expand = !isExpanded(survey);
    setExpandedIds((ids) => toggled(ids, survey.id, expand));
    setSearchCollapsedIds((ids) => toggled(ids, survey.id, !expand));
  };
  const allExpanded = surveys.length > 0 && surveys.every(isExpanded);
  const setAllExpanded = (expand: boolean) => {
    setExpandedIds((ids) => surveys.reduce((next, s) => toggled(next, s.id, expand), ids));
    setSearchCollapsedIds((ids) => surveys.reduce((next, s) => toggled(next, s.id, !expand), ids));
  };
  const showsAllEditions = (survey: HarmonizerSurvey) => showAllIds.has(survey.id);
  const setShowAllEditions = (survey: HarmonizerSurvey, showAll: boolean) =>
    setShowAllIds((ids) => toggled(ids, survey.id, showAll));

  const requestRemoveSurvey = (survey: HarmonizerSurvey) => {
    if (!access.isSurveyEditable(survey)) return;
    setDeleteError(null);
    setPendingDelete(survey);
  };

  const cancelRemoveSurvey = () => setPendingDelete(null);

  const confirmRemoveSurvey = async () => {
    if (!pendingDelete || !access.isSurveyEditable(pendingDelete)) return;
    const survey = pendingDelete;
    setRemovingId(survey.id);
    setDeleteError(null);
    try {
      await harmonizerService.removeSurvey(survey.id);
      // Si era la última de su página, la carga lleva a la página anterior.
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setDeleteError(errorMessage(err, 'No se pudo borrar la encuesta.'));
    } finally {
      setRemovingId(null);
      setPendingDelete(null);
    }
  };

  const requestRemoveDataset = (survey: HarmonizerSurvey, dataset: HarmonizerDatasetSummary) => {
    if (!access.isSurveyEditable(survey)) return;
    setDeleteError(null);
    setPendingDatasetDelete({ survey, dataset });
  };

  const cancelRemoveDataset = () => setPendingDatasetDelete(null);

  const confirmRemoveDataset = async () => {
    if (!pendingDatasetDelete || !access.isSurveyEditable(pendingDatasetDelete.survey)) return;
    const { dataset } = pendingDatasetDelete;
    setRemovingDatasetId(dataset.id);
    setDeleteError(null);
    try {
      await harmonizerService.removeDataset(dataset.id);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setDeleteError(errorMessage(err, 'No se pudo borrar la edición.'));
    } finally {
      setRemovingDatasetId(null);
      setPendingDatasetDelete(null);
    }
  };

  const downloadOriginal = async (dataset: HarmonizerDatasetSummary) => {
    setDownloadingDatasetId(dataset.id);
    setDownloadError(null);
    try {
      await harmonizerService.downloadDatasetOriginal(dataset.id);
    } catch (err) {
      setDownloadError(
        errorMessage(err, `No se pudo descargar el archivo original de «${dataset.name}».`),
      );
    } finally {
      setDownloadingDatasetId(null);
    }
  };

  return {
    isSurveyEditable: access.isSurveyEditable,
    canCreate: access.canCreate,
    accessError: access.error,
    surveys,
    total,
    unfilteredTotal,
    page,
    totalPages,
    goTo,
    filters,
    filtering: isFiltering(filters),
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
  };
}
