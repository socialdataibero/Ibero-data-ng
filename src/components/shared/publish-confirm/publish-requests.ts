import { resourceName, type Resource } from '../../../core/models/resource.model';
import type { Analysis } from '../../../core/models/analysis.model';
import { sizeInMegabytes } from '../../../core/utils/file-size';
import type { PublishItem, PublishRequest } from './usePublishConfirm';

const ANYONE = 'cualquier persona, aunque no tenga cuenta,';

export function resourceItem(resource: Resource): PublishItem {
  return {
    id: resource.id,
    name: resourceName(resource),
    detail: sizeInMegabytes(resource.sizeBytes),
  };
}

/**
 * Un conjunto de datos que pasa a público. `contents` es null al crearlo (todavía no tiene nada) o
 * si no se pudo leer lo que tiene.
 */
export function datasetPublishRequest(
  title: string,
  contents: { resources: Resource[]; analyses: Analysis[] } | null,
  creating: boolean,
): PublishRequest {
  const files = contents?.resources.map(resourceItem) ?? [];
  const analyses = (contents?.analyses ?? [])
    .filter((analysis) => analysis.visibility === 'PUBLIC')
    .map((analysis) => ({ id: analysis.id, name: analysis.title }));
  let note: string;
  if (creating) note = 'Los archivos que le subas quedarán descargables para cualquier persona.';
  else if (!contents)
    note = 'No se pudo leer la lista de sus archivos: todos los que tenga quedarán descargables.';
  else if (files.length === 0)
    note = 'Todavía no tiene archivos. Los que le subas quedarán descargables.';
  else note = 'Los archivos que le subas después también quedarán descargables.';
  return {
    title: 'Hacer público el conjunto de datos',
    intro: `Al hacerlo público, ${ANYONE} podrá ver «${title}» y descargar sus archivos.`,
    groups: [
      { label: 'Archivos que quedarán descargables', items: files },
      { label: 'Análisis públicos que quedarán a la vista', items: analyses },
    ],
    note,
    confirmLabel: creating ? 'Crear como público' : 'Hacer público',
  };
}

/** Un archivo que entra a un conjunto que ya es público: al subirlo o desde el armonizador. */
export function filePublishRequest(
  datasetTitle: string,
  file: PublishItem,
  how: 'upload' | 'attach',
): PublishRequest {
  return {
    title: how === 'upload' ? 'Subir a un conjunto público' : 'Adjuntar a un conjunto público',
    intro: `«${datasetTitle}» es público: ${ANYONE} podrá descargar este archivo.`,
    groups: [{ label: 'Archivo', items: [file] }],
    confirmLabel: how === 'upload' ? 'Subir y publicar' : 'Adjuntar y publicar',
  };
}

/** Un análisis que se vuelve público en un conjunto público. */
export function analysisPublishRequest(analysisTitle: string): PublishRequest {
  return {
    title: 'Publicar el análisis',
    intro:
      'Cualquier persona, aunque no tenga cuenta, podrá ver este análisis en el portal y descargar su resultado.',
    groups: [{ label: 'Análisis', items: [{ id: 'analysis', name: analysisTitle }] }],
    confirmLabel: 'Guardar y publicar',
  };
}
