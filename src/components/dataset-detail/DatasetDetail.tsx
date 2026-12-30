import { useEffect, useId, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from 'sectei-library';
import { AnalysisBuilder } from '../analysis-builder/AnalysisBuilder';
import { PageHeader } from '../shared/page-header/PageHeader';
import { PageHeaderSkeleton } from '../shared/page-header/PageHeaderSkeleton';
import { DatasetNotFound } from '../shared/dataset-not-found/DatasetNotFound';
import { DatasetResourcesSkeleton } from './DatasetDetailSkeleton';
import { useDatasetDetail } from './useDatasetDetail';
import './dataset-detail.css';
import { ResourceTitleEditor } from './ResourceTitleEditor';
import { SourceMetadataSummary } from './SourceMetadataSummary';
import { resourceName, type Resource } from '../../core/models/resource.model';
import { sizeInMegabytes } from '../../core/utils/file-size';
import { PublishConfirmDialog } from '../shared/publish-confirm/PublishConfirmDialog';
import { hasTemplateMetadata } from '../../core/utils/source-metadata';

/**
 * Whether the templates can use a resource: they read its source metadata from the harmonizer
 * (version 2), and need variables described with their use in analysis.
 */
function templatesHelp(resource: Resource | undefined | null): string {
  const metadata = resource?.sourceMetadata ?? null;
  if (!metadata) {
    return 'Este archivo no viene del armonizador, así que ninguna plantilla lo puede usar. Adjunta la vista desde el armonizador con «Usar en un conjunto de datos».';
  }
  if (!hasTemplateMetadata(metadata)) {
    return 'Las variables de este archivo no tienen su uso en análisis (se adjuntó antes de guardarlo o no se describió). Descríbelas en el armonizador y vuelve a usar la vista en este conjunto de datos.';
  }
  return 'Elige qué quieres saber (distribución, proporción, promedio o razón) y las variables; la plataforma aplica el factor de expansión, el universo de cada pregunta y los «no especificados», y dice qué tan precisa es cada cifra.';
}

function visibilityLabel(visibility: string): string {
  if (visibility === 'PUBLIC') return 'Público';
  if (visibility === 'PRIVATE') return 'Privado';
  return visibility;
}

export function DatasetDetail() {
  const { pathname } = useLocation();
  const fileInputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const resourceSelectRef = useRef<HTMLSelectElement>(null);
  const uploadErrorRef = useRef<HTMLParagraphElement>(null);
  const vistraceErrorRef = useRef<HTMLParagraphElement>(null);
  const {
    publishDialog,
    organizationId,
    datasetId,
    canEdit,
    isMember,
    canDelete,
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
  } = useDatasetDetail();

  useEffect(() => {
    if (uploadError && document.activeElement === document.body) {
      uploadErrorRef.current?.focus();
    }
  }, [uploadError]);

  useEffect(() => {
    const select = resourceSelectRef.current;
    if (uploadedResourceId && select && document.activeElement === document.body) {
      select.focus({ preventScroll: true });
      select.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [uploadedResourceId]);

  useEffect(() => {
    const notice = vistraceErrorRef.current;
    if (vistraceError && notice && document.activeElement === document.body) {
      notice.focus({ preventScroll: true });
      notice.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [vistraceError]);

  const title = dataset?.title ?? 'Conjunto de datos';
  // Opened from the datasets catalog (/datasets/...), the page stays in that section (SDI-131).
  const crumbs = pathname.startsWith('/datasets/')
    ? [
        { label: 'Inicio', href: '/dashboard' },
        { label: 'Conjuntos de datos', href: '/datasets' },
        { label: title },
      ]
    : [
        { label: 'Inicio', href: '/dashboard' },
        { label: 'Organizaciones', href: '/organizations' },
        { label: 'Conjuntos de datos', href: `/organizations/${organizationId}` },
        { label: title },
      ];

  if (datasetNotFound) return <DatasetNotFound />;

  return (
    <div className="c-dataset-detail">
      {dataset ? (
        <PageHeader
          title={dataset.title}
          intro={
            <div className="c-dataset-detail__header-meta">
              <div className="c-dataset-detail__tags" aria-label="Clasificación">
                <span className="c-dataset-detail__chip">
                  {visibilityLabel(dataset.visibility)}
                </span>
                {dataset.survey ? (
                  <span className="c-dataset-detail__chip">{dataset.survey}</span>
                ) : null}
                {dataset.year ? (
                  <span className="c-dataset-detail__chip">{dataset.year}</span>
                ) : null}
                {dataset.periodType ? (
                  <span className="c-dataset-detail__chip">{dataset.periodType}</span>
                ) : null}
                <span className="c-dataset-detail__chip">v{dataset.revision}</span>
              </div>
              {dataset.description ? (
                <p className="c-dataset-detail__description">{dataset.description}</p>
              ) : null}
            </div>
          }
          crumbs={crumbs}
          action={
            canEdit ? (
              <div className="c-dataset-detail__header-actions" role="group" aria-label="Acciones">
                <Button
                  type="button"
                  variant="secondary"
                  icon="pictogram-edit"
                  href={`/organizations/${organizationId}/datasets/${dataset.id}/edit`}
                >
                  Editar
                </Button>
                {!dataset.supersededBy ? (
                  <Button
                    type="button"
                    variant="secondary"
                    icon="pictogram-add"
                    href={`/organizations/${organizationId}/datasets/new?revisionOf=${dataset.id}`}
                  >
                    Crear revisión
                  </Button>
                ) : null}
              </div>
            ) : null
          }
        />
      ) : (
        <PageHeaderSkeleton />
      )}

      <div className="container width-fixed c-dataset-detail__body">
        {dataset &&
        (dataset.sourceOrg ||
          dataset.licenseId ||
          dataset.tags.length > 0 ||
          dataset.revisionOf ||
          dataset.supersededBy) ? (
          <section className="c-dataset-detail__metadata" aria-label="Metadatos">
            {(dataset.sourceOrg || dataset.licenseId || dataset.tags.length > 0) && (
              <div className="c-dataset-detail__facts">
                {dataset.sourceOrg ? (
                  <span>
                    <strong>Fuente:</strong> {dataset.sourceOrg}
                  </span>
                ) : null}
                {dataset.licenseId ? (
                  <span>
                    <strong>Licencia:</strong> {dataset.licenseId}
                  </span>
                ) : null}
                {dataset.tags.length > 0 ? (
                  <span>
                    <strong>Etiquetas:</strong> {dataset.tags.join(', ')}
                  </span>
                ) : null}
              </div>
            )}

            {dataset.revisionOf ? (
              <p className="c-dataset-detail__note">
                Revisión de{' '}
                <Link to={`/organizations/${organizationId}/datasets/${dataset.revisionOf.id}`}>
                  {dataset.revisionOf.title}
                </Link>{' '}
                (v{dataset.revisionOf.revision}).
                {dataset.changelog ? ` Cambios: ${dataset.changelog}` : null}
              </p>
            ) : null}

            {dataset.supersededBy ? (
              <p className="c-dataset-detail__note c-dataset-detail__note--alert">
                Hay una revisión más reciente:{' '}
                <Link to={`/organizations/${organizationId}/datasets/${dataset.supersededBy.id}`}>
                  {dataset.supersededBy.title}
                </Link>{' '}
                (v{dataset.supersededBy.revision}).
              </p>
            ) : null}
          </section>
        ) : null}

        {canEdit ? (
          <section className="c-dataset-detail__section" aria-labelledby="upload-title">
            <h2 id="upload-title" className="c-dataset-detail__subtitle">
              Subir archivo Parquet
            </h2>
            {uploadError ? (
              <p ref={uploadErrorRef} role="alert" tabIndex={-1} className="c-dataset-detail__error">
                {uploadError}
              </p>
            ) : null}
            <input
              ref={fileRef}
              id={fileInputId}
              type="file"
              accept=".parquet"
              className="c-dataset-detail__file-input"
              aria-label="Archivo Parquet"
              tabIndex={-1}
              disabled={uploading}
              onChange={onFileSelected}
            />
            <Button
              type="button"
              variant="secondary"
              icon="pictogram-file-upload"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? 'Subiendo…' : 'Seleccionar archivo'}
            </Button>
            <p className="c-dataset-detail__help">
              Sube un archivo <code>.parquet</code> como recurso de este conjunto de datos.{' '}
              En el Armonizador puedes unificar columnas de varias ediciones de una encuesta y
              adjuntar el resultado a un conjunto de datos.
            </p>
            <Link to="/harmonizer" className="hyperlink c-dataset-detail__harmonizer-link">
              Usa el Armonizador
            </Link>
          </section>
        ) : null}

        <section className="c-dataset-detail__section" aria-labelledby="resources-title">
          <h2 id="resources-title" className="c-dataset-detail__subtitle">
            Recursos
          </h2>
          {loadingResources ? (
            <DatasetResourcesSkeleton />
          ) : resources.length === 0 ? (
            <p className="c-dataset-detail__help">Todavía no hay archivos subidos.</p>
          ) : (
            <>
              <label className="c-dataset-detail__label" htmlFor="dataset-resource">
                Archivo
              </label>
              <select
                ref={resourceSelectRef}
                id="dataset-resource"
                name="resource"
                value={selectedResourceId}
                onChange={(e) => setSelectedResourceId(e.target.value)}
              >
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resourceName(resource)} ({sizeInMegabytes(resource.sizeBytes)})
                  </option>
                ))}
              </select>
              {canEdit && selectedResource ? (
                <ResourceTitleEditor
                  key={selectedResource.id}
                  resource={selectedResource}
                  onSave={saveResourceTitle}
                />
              ) : null}
              {isMember ? (
                <Button
                  type="button"
                  variant="secondary"
                  icon="pictogram-file-download"
                  className="c-dataset-detail__download"
                  onClick={() => void downloadSelected()}
                  disabled={downloading || !selectedResourceId}
                >
                  {downloading ? 'Preparando la descarga…' : 'Descargar archivo'}
                </Button>
              ) : publicFileUrl ? (
                <Button
                  variant="secondary"
                  icon="pictogram-file-download"
                  className="c-dataset-detail__download"
                  href={publicFileUrl}
                >
                  Descargar archivo
                </Button>
              ) : null}
              {downloadError ? (
                <p className="c-dataset-detail__error" role="alert">
                  {downloadError}
                </p>
              ) : null}
              {isMember ? (
                <>
                  <Button
                    type="button"
                    variant="primary"
                    icon="pictogram-link-external"
                    className="c-dataset-detail__vistrace-action"
                    aria-describedby="vistrace-help"
                    onClick={openInVistrace}
                    disabled={openingVistrace || !selectedResourceId}
                  >
                    {openingVistrace ? 'Abriendo…' : 'Crear análisis con vistrace'}
                  </Button>
                  <p id="vistrace-help" className="c-dataset-detail__help">
                    Abre este archivo en vistrace en una pestaña nueva. Desde ahí, “Guardar en Ibero
                    Data” lo publica como análisis de este conjunto de datos con su receta completa.
                  </p>
                  {vistraceError ? (
                    <p
                      ref={vistraceErrorRef}
                      className="c-dataset-detail__error"
                      role="alert"
                      tabIndex={-1}
                    >
                      {vistraceError}
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    variant="primary"
                    icon="pictogram-chart"
                    aria-describedby="templates-help"
                    href={`${pathname.replace(/\/$/, '')}/templates?resource=${selectedResourceId}`}
                    disabled={!selectedResourceId}
                  >
                    Nuevo análisis con plantilla
                  </Button>
                  <p id="templates-help" className="c-dataset-detail__help">
                    {templatesHelp(selectedResource)}
                  </p>
                </>
              ) : (
                <p className="c-dataset-detail__help">
                  Solo los miembros de la organización pueden analizar estos archivos o abrirlos en
                  vistrace.
                </p>
              )}
              {selectedResource ? (
                <SourceMetadataSummary
                  metadata={selectedResource.sourceMetadata}
                  organizationId={organizationId}
                  datasetId={datasetId}
                  resourceId={selectedResource.id}
                />
              ) : null}
            </>
          )}
        </section>

        {selectedResourceId ? (
          <section className="c-dataset-detail__section" aria-labelledby="analysis-section-title">
            <h2 id="analysis-section-title" className="c-dataset-detail__subtitle">
              Análisis por pasos
            </h2>
            <AnalysisBuilder
              organizationId={organizationId}
              datasetId={datasetId}
              resourceId={selectedResourceId}
              resourceColumns={selectedResource?.columns ?? null}
              datasetResources={resources}
              editingAnalysis={editingAnalysis}
              datasetPublic={dataset?.visibility === 'PUBLIC'}
              canEdit={canEdit}
              canDelete={canDelete}
              canAnalyze={isMember}
              onRequestEditResource={onRequestEditResource}
              onEditingConsumed={() => setEditingAnalysis(null)}
            />
          </section>
        ) : null}
      </div>

      <PublishConfirmDialog {...publishDialog} />
    </div>
  );
}
