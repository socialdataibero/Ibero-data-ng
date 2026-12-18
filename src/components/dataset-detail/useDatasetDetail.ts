import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useParams } from 'react-router-dom';
import { resourcesService } from '../../core/services/resources.service';
import { datasetsService } from '../../core/services/datasets.service';
import { errorMessage, isNotFound } from '../../core/api/http';
import type { Resource } from '../../core/models/resource.model';
import type { Dataset } from '../../core/models/dataset.model';
import type { Analysis } from '../../core/models/analysis.model';
import { useOrganizationRole } from '../../core/hooks/useOrganizationRole';
import { sizeInMegabytes } from '../../core/utils/file-size';
import { usePublishConfirm } from '../shared/publish-confirm/usePublishConfirm';
import { filePublishRequest } from '../shared/publish-confirm/publish-requests';
import { portalCatalogService } from '../../core/services/portal-catalog.service';

export function useDatasetDetail() {
  const { organizationId = '', datasetId = '' } = useParams();
  const { canEdit, canDelete, isMember } = useOrganizationRole(organizationId);

  const [dataset, setDataset] = useState<Dataset | null>(null);
  // The server answers 404 both for a missing dataset and for a private one the user cannot see.
  const [datasetNotFound, setDatasetNotFound] = useState(false);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedResourceId, setUploadedResourceId] = useState<string | null>(null);
  const publish = usePublishConfirm();

  const [selectedResourceId, setSelectedResourceId] = useState('');
  const selectedResource = useMemo(
    () => resources.find((r) => r.id === selectedResourceId) ?? null,
    [resources, selectedResourceId],
  );

  const [openingVistrace, setOpeningVistrace] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [vistraceError, setVistraceError] = useState<string | null>(null);
  const [editingAnalysis, setEditingAnalysis] = useState<Analysis | null>(null);

  const reloadResources = useCallback(async () => {
    setLoadingResources(true);
    try {
      const list = await resourcesService.list(organizationId, datasetId);
      setResources(list);
      setSelectedResourceId((current) => current || (list.length > 0 ? list[0].id : ''));
    } catch (err) {
      if (!isNotFound(err)) throw err;
      setDatasetNotFound(true);
    } finally {
      setLoadingResources(false);
    }
  }, [organizationId, datasetId]);

  useEffect(() => {
    void reloadResources();
    setDatasetNotFound(false);
    void datasetsService
      .get(organizationId, datasetId)
      .then(setDataset)
      .catch((err: unknown) => {
        if (!isNotFound(err)) throw err;
        setDatasetNotFound(true);
      });
  }, [reloadResources, organizationId, datasetId]);

  const onFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    // En un conjunto público el archivo queda descargable para cualquiera: se confirma antes de subirlo.
    if (dataset?.visibility === 'PUBLIC') {
      const confirmed = await publish.ask(
        filePublishRequest(
          dataset.title,
          { id: 'file', name: file.name, detail: sizeInMegabytes(file.size) },
          'upload',
        ),
      );
      if (!confirmed) {
        input.value = '';
        return;
      }
    }
    setUploading(true);
    setUploadError(null);
    try {
      const resource = await resourcesService.upload(organizationId, datasetId, file);
      await reloadResources();
      setSelectedResourceId(resource.id);
      setUploadedResourceId(resource.id);
    } catch {
      setUploadError(
        'No se pudo subir el archivo. Comprueba que sea un Parquet válido e intenta de nuevo.',
      );
    } finally {
      setUploading(false);
      input.value = '';
    }
  };

  const saveResourceTitle = async (resourceId: string, title: string) => {
    const updated = await resourcesService.updateTitle(
      organizationId,
      datasetId,
      resourceId,
      title,
    );
    setResources((list) => list.map((r) => (r.id === resourceId ? updated : r)));
  };

  const onRequestEditResource = (analysis: Analysis) => {
    setSelectedResourceId(analysis.sourceResourceId);
    setEditingAnalysis(analysis);
  };

  /** Members download through a link the server prepares (it needs the session to give it). */
  const downloadSelected = async () => {
    if (!selectedResourceId) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      await resourcesService.download(organizationId, datasetId, selectedResourceId);
    } catch (err) {
      setDownloadError(errorMessage(err, 'No se pudo descargar el archivo.'));
    } finally {
      setDownloading(false);
    }
  };

  // Anyone else sees a dataset here only when it is public: its files have a public link.
  const publicFileUrl =
    !isMember && dataset?.visibility === 'PUBLIC' && selectedResourceId
      ? portalCatalogService.datasetFileUrl(dataset.slug, selectedResourceId)
      : null;

  const openInVistrace = async () => {
    if (!selectedResourceId) return;
    setVistraceError(null);
    const vistraceTab = window.open('about:blank', '_blank');
    if (!vistraceTab) {
      setVistraceError(
        'Permite las ventanas emergentes para abrir vistrace en una pestaña nueva.',
      );
      return;
    }
    vistraceTab.opener = null;
    setOpeningVistrace(true);
    try {
      const { url } = await resourcesService.vistraceHandoff(
        organizationId,
        datasetId,
        selectedResourceId,
      );
      vistraceTab.location.replace(url);
    } catch (err) {
      vistraceTab.close();
      setVistraceError(errorMessage(err, 'No se pudo abrir en vistrace.'));
    } finally {
      setOpeningVistrace(false);
    }
  };

  return {
    publishDialog: publish.dialog,
    canEdit,
    isMember,
    canDelete,
    organizationId,
    datasetId,
    dataset,
    datasetNotFound,
    resources,
    loadingResources,
    uploading,
    uploadError,
    uploadedResourceId,
    selectedResourceId,
    setSelectedResourceId,
    selectedResource,
    openingVistrace,
    vistraceError,
    downloading,
    downloadError,
    downloadSelected,
    publicFileUrl,
    editingAnalysis,
    setEditingAnalysis,
    onFileSelected,
    saveResourceTitle,
    onRequestEditResource,
    openInVistrace,
  };
}
