import { useHarmonizerListHref } from '../../../core/hooks/useHarmonizerListHref';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import { useHarmonizerAccess } from '../../../core/hooks/useHarmonizerAccess';
import { harmonizerService } from '../../../core/services/harmonizer.service';
import { errorMessage } from '../../../core/api/http';
import {
  VALUE_TYPE_LABEL,
  type SurveyCanonicalVariable,
  type SurveyCanonicalVariables,
  VARIABLE_ROLE_LABEL,
  SOURCE_ROLE_LABEL,
} from '../../../core/models/harmonizer.model';
import { canonicalNameProblem, sameCanonicalName } from '../../../core/utils/validation';
import type { Crumb } from '../../shared/page-header/PageHeader';

export function useHarmonizerVariables() {
  const { surveyId = '' } = useParams();
  const listHref = useHarmonizerListHref();
  const { canEdit, readOnlyMessage } = useHarmonizerAccess({ surveyId });
  const [data, setData] = useState<SurveyCanonicalVariables | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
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
    (async () => {
      try {
        const result = await harmonizerService.listVariables(surveyId, controller.signal);
        if (!active) return;
        setData(result);
      } catch (err) {
        if (!active) return;
        setLoadError(errorMessage(err, 'No se pudieron cargar las variables.'));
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

  // Variables sin «Uso en análisis», para completarlas en bloque (plan de plantillas, fase 1).
  const [onlyUndescribed, setOnlyUndescribed] = useState(false);
  // Las de rol muestral (factor, estrato, UPM) ya tienen su uso, marcado en el mapeo.
  const undescribed = (v: SurveyCanonicalVariable) => v.analysis.role === null && v.sampleRole === null;
  const undescribedCount = data?.items.filter(undescribed).length ?? 0;
  const visibleItems = useMemo(
    () => (data?.items ?? []).filter((v) => !onlyUndescribed || undescribed(v)),
    [data, onlyUndescribed],
  );

  return {
    canEdit,
    readOnlyMessage,
    surveyId,
    data,
    warningCount,
    hasCatalog,
    onlyUndescribed,
    setOnlyUndescribed,
    undescribedCount,
    visibleItems,
    variableRoleLabel: VARIABLE_ROLE_LABEL,
    sourceRoleLabel: SOURCE_ROLE_LABEL,
    downloadCatalog,
    downloadingCatalog,
    catalogError,
    loading,
    loadError,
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
