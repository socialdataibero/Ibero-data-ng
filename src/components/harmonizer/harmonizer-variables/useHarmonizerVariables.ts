import { useHarmonizerListHref } from '../../../core/hooks/useHarmonizerListHref';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import { errorMessage, isSurveyNotFound } from '../../../core/api/http';
import {
  VALUE_TYPE_LABEL,
  type SurveyCanonicalVariable,
  type SurveyCanonicalVariables,
  VARIABLE_ROLE_LABEL,
  SOURCE_ROLE_LABEL,
} from '../../../core/models/harmonizer.model';
import { canonicalNameProblem, sameCanonicalName } from '../../../core/utils/validation';
import type { Crumb } from '../../shared/page-header/PageHeader';
import {
  EMPTY_VARIABLE_FILTERS,
  activeVariableFilterCount,
  filterIdsFromVariableFilters,
  filterVariables,
  isFilteringVariables,
  paramsFromVariableFilters,
  sortVariables,
  variableFilterSections,
  variableFiltersFromIds,
  variableFiltersFromParams,
  type VariableListFilters,
  type VariableSort,
} from '../../../core/utils/variable-list';

/** Variables por página: la tabla tiene filas de una línea. */
const PAGE_SIZE = 50;

export function useHarmonizerVariables() {
  const { surveyId = '' } = useParams();
  const listHref = useHarmonizerListHref();
  const { canEdit, readOnlyMessage } = useHarmonizerAccess({ surveyId });
  const [data, setData] = useState<SurveyCanonicalVariables | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [surveyNotFound, setSurveyNotFound] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState('');
  const [renaming, setRenaming] = useState(false);

  const [downloadingCatalog, setDownloadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<SurveyCanonicalVariable | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoadError(null);
    setSurveyNotFound(false);
    (async () => {
      try {
        const result = await harmonizerService.listVariables(surveyId, controller.signal);
        if (!active) return;
        setData(result);
      } catch (err) {
        if (!active) return;
        if (isSurveyNotFound(err)) setSurveyNotFound(true);
        else setLoadError(errorMessage(err, 'No se pudieron cargar las variables.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
  }, [surveyId, refreshKey]);

  const crumbs = useMemo<Crumb[]>(
    () => [
      { label: 'Inicio', href: '/dashboard' },
      { label: 'Armonizador', href: listHref },
      { label: data ? `Variables de ${data.survey.name}` : 'Variables' },
    ],
    [data, listHref],
  );

  const startRename = (variable: SurveyCanonicalVariable) => {
    if (!canEdit) return;
    setDeleteError(null);
    setEditingId(variable.id);
    setEditName(variable.name);
    setEditError('');
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditError('');
  };

  const submitRename = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      if (!canEdit || !editingId || !data) return;
      const name = editName.trim();
      const problem = canonicalNameProblem(name);
      if (problem) {
        setEditError(`El nombre no es válido: ${problem}.`);
        return;
      }
      const clash = data.items.find((v) => v.id !== editingId && sameCanonicalName(v.name, name));
      if (clash) {
        setEditError(
          `Ya existe la variable «${clash.name}» en esta encuesta (los nombres no distinguen mayúsculas).`,
        );
        return;
      }
      setEditError('');
      setRenaming(true);
      void (async () => {
        try {
          await harmonizerService.renameVariable(surveyId, editingId, name);
          setEditingId(null);
          setRefreshKey((key) => key + 1);
        } catch (err) {
          // canonical_variable_name_invalid / _taken traen el motivo en español.
          setEditError(errorMessage(err, 'No se pudo renombrar la variable.'));
        } finally {
          setRenaming(false);
        }
      })();
    },
    [canEdit, editingId, editName, data, surveyId],
  );

  const requestRemove = (variable: SurveyCanonicalVariable) => {
    if (!canEdit) return;
    setDeleteError(null);
    setPendingDelete(variable);
  };

  const cancelRemove = () => setPendingDelete(null);

  const confirmRemove = async () => {
    if (!canEdit || !pendingDelete) return;
    const variable = pendingDelete;
    setRemovingId(variable.id);
    setDeleteError(null);
    try {
      await harmonizerService.removeVariable(surveyId, variable.id);
      setRefreshKey((key) => key + 1);
    } catch (err) {
      setDeleteError(errorMessage(err, 'No se pudo borrar la variable.'));
    } finally {
      setRemovingId(null);
      setPendingDelete(null);
    }
  };

  const downloadCatalog = () => {
    setDownloadingCatalog(true);
    setCatalogError(null);
    void (async () => {
      try {
        await harmonizerService.downloadCatalog(surveyId);
      } catch (err) {
        setCatalogError(errorMessage(err, 'No se pudo descargar el catálogo.'));
      } finally {
        setDownloadingCatalog(false);
      }
    })();
  };

  // Variables con códigos distintos entre ediciones que nadie ha revisado (SDI-50).
  const warningCount = data?.items.filter((v) => v.comparison.status === 'warning').length ?? 0;
  const hasCatalog = data?.items.some((v) => v.categories.length > 0) ?? false;

  // Búsqueda, filtros, orden y página: en la URL, como la lista de encuestas.
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => variableFiltersFromParams(searchParams), [searchParams]);
  /** Cambia filtros en la URL; cualquier cambio vuelve a la página 1 salvo que diga otra. */
  const updateFilters = useCallback(
    (change: Partial<VariableListFilters>, replace = false) =>
      setSearchParams(
        (prev) =>
          paramsFromVariableFilters({ ...variableFiltersFromParams(prev), page: 1, ...change }),
        { replace },
      ),
    [setSearchParams],
  );

  const [filtersOpen, setFiltersOpen] = useState(false);
  // Casillas marcadas en el panel; se aplican con «Aplicar filtros».
  const [draftFilterIds, setDraftFilterIds] = useState<string[]>([]);
  const activeFilterIds = useMemo(() => filterIdsFromVariableFilters(filters), [filters]);
  const activeFilterCount = activeVariableFilterCount(filters);
  const items = useMemo(() => data?.items ?? [], [data]);
  // Con el panel abierto, los conteos siguen a lo marcado; cerrado, a lo aplicado.
  const filterSections = useMemo(
    () => variableFilterSections(items, filters.q, filtersOpen ? draftFilterIds : activeFilterIds),
    [items, filters.q, filtersOpen, draftFilterIds, activeFilterIds],
  );
  const openFilters = () => {
    setDraftFilterIds(activeFilterIds);
    setFiltersOpen(true);
  };
  const closeFilters = () => setFiltersOpen(false);
  const applyFilters = (ids: string[]) => updateFilters(variableFiltersFromIds(ids));
  const clearPanelFilters = () => {
    setDraftFilterIds([]);
    updateFilters(EMPTY_VARIABLE_FILTERS);
  };
  const clearFilters = () => updateFilters({ ...EMPTY_VARIABLE_FILTERS, q: '' });
  const onSearch = (text: string) => updateFilters({ q: text });
  const setSort = (sort: VariableSort) => updateFilters({ sort });
  /** «Ver las N»: solo el filtro de diferencias sin revisar, para que salgan exactamente N. */
  const showWarnings = () =>
    updateFilters({ ...EMPTY_VARIABLE_FILTERS, q: '', codes: ['warning'] });

  const results = useMemo(
    () => sortVariables(filterVariables(items, filters), filters.sort),
    [items, filters],
  );
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(filters.page, totalPages);
  const pageItems = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const goTo = (target: number) =>
    updateFilters({ page: Math.min(Math.max(1, target), totalPages) });

  return {
    canEdit,
    readOnlyMessage,
    surveyId,
    data,
    warningCount,
    hasCatalog,
    filters,
    filtering: isFilteringVariables(filters),
    onSearch,
    setSort,
    clearFilters,
    showWarnings,
    filtersOpen,
    openFilters,
    closeFilters,
    filterSections,
    activeFilterCount,
    draftFilterIds,
    setDraftFilterIds,
    applyFilters,
    clearPanelFilters,
    results,
    pageItems,
    page,
    totalPages,
    goTo,
    variableRoleLabel: VARIABLE_ROLE_LABEL,
    sourceRoleLabel: SOURCE_ROLE_LABEL,
    downloadCatalog,
    downloadingCatalog,
    catalogError,
    loading,
    loadError,
    surveyNotFound,
    crumbs,
    listHref,
    editingId,
    editName,
    setEditName,
    editError,
    renaming,
    startRename,
    cancelRename,
    submitRename,
    pendingDelete,
    removingId,
    deleteError,
    requestRemove,
    cancelRemove,
    confirmRemove,
    valueTypeLabel: VALUE_TYPE_LABEL,
  };
}
