import { useEffect, useState } from 'react';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import { errorMessage } from '../../../core/api/http';
import type {
  HarmonizerDatasetSummary,
  HarmonizerSurvey,
} from '../../../core/models/harmonizer.model';
import type { Crumb } from '../../shared/page-header/PageHeader';

export const CRUMBS: Crumb[] = [
  { label: 'Inicio', href: '/dashboard' },
  { label: 'Armonizador', href: '/harmonizer' },
  { label: 'Encuestas' },
];

// Plegadas, 25 encuestas caben en poco más de una pantalla.
const PAGE_SIZE = 25;

function toggled(set: Set<string>, id: string, on: boolean): Set<string> {
  const next = new Set(set);
  if (on) next.add(id);
  else next.delete(id);
  return next;
}

export function useHarmonizerHome() {
  const access = useHarmonizerAccess();
  const [surveys, setSurveys] = useState<HarmonizerSurvey[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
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
  // Encuestas desplegadas y las que muestran todas sus ediciones. Viven aquí, no en cada
  // tarjeta, para sobrevivir a la recarga de la lista tras borrar.
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [showAllIds, setShowAllIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    (async () => {
      try {
        const { total: count, items } = await harmonizerService.listSurveysPaged(
          { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE },
          controller.signal,
        );
        if (!active) return;
        setSurveys(items);
        setTotal(count);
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
  }, [page, refreshKey]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const goTo = (target: number) => setPage(Math.min(Math.max(1, target), totalPages));

  const isExpanded = (survey: HarmonizerSurvey) => expandedIds.has(survey.id);
  const toggleExpanded = (survey: HarmonizerSurvey) =>
    setExpandedIds((ids) => toggled(ids, survey.id, !ids.has(survey.id)));
  const allExpanded = surveys.length > 0 && surveys.every((s) => expandedIds.has(s.id));
  const setAllExpanded = (expand: boolean) =>
    setExpandedIds((ids) => surveys.reduce((next, s) => toggled(next, s.id, expand), ids));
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
      if (surveys.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        setRefreshKey((key) => key + 1);
      }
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
    organizations: access.organizations,
    accessError: access.error,
    surveys,
    total,
    page,
    totalPages,
    goTo,
    isExpanded,
    toggleExpanded,
    allExpanded,
    setAllExpanded,
    showsAllEditions,
    setShowAllEditions,
    loading,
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
