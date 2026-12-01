import { Link } from 'react-router-dom';
import type {
  HarmonizerDatasetSummary,
  HarmonizerSurvey,
} from '../../../core/models/harmonizer.model';
import {
  previewEditions,
  summarizeEditions,
  yearRangeLabel,
  type SurveyEditionsSummary,
} from '../../../core/utils/survey-editions';
import { MappingStatusBadge } from '../mapping-status-badge/MappingStatusBadge';
import { StatusBadge } from '../status-badge/StatusBadge';
import './survey-module.css';

const NO_MATCHES: ReadonlySet<string> = new Set();

interface Props {
  survey: HarmonizerSurvey;
  canEdit: boolean;
  organizationName?: string;
  expanded: boolean;
  onToggle: () => void;
  showAllEditions: boolean;
  onShowAllEditions: (showAll: boolean) => void;
  /** Ediciones que encontró la búsqueda: se resaltan y no se recortan. */
  matchedEditionIds?: ReadonlySet<string>;
  onDelete?: (survey: HarmonizerSurvey) => void;
  deleting?: boolean;
  onDeleteDataset?: (survey: HarmonizerSurvey, dataset: HarmonizerDatasetSummary) => void;
  deletingDatasetId?: string | null;
  onDownloadOriginal?: (dataset: HarmonizerDatasetSummary) => void;
  downloadingDatasetId?: string | null;
}

export function SurveyModule({
  survey,
  canEdit,
  organizationName,
  expanded,
  onToggle,
  showAllEditions,
  onShowAllEditions,
  matchedEditionIds = NO_MATCHES,
  onDelete,
  deleting = false,
  onDeleteDataset,
  deletingDatasetId = null,
  onDownloadOriginal,
  downloadingDatasetId = null,
}: Props) {
  const summary = summarizeEditions(survey.datasets);
  const yearRange = yearRangeLabel(summary);
  const { shown, hidden } = previewEditions(survey.datasets, showAllEditions, matchedEditionIds);
  const trimmable = previewEditions(survey.datasets, false, matchedEditionIds).hidden > 0;
  const titleId = `survey-${survey.id}-title`;
  const contentId = `survey-${survey.id}-editions`;

  return (
    <section
      className={`survey-module${expanded ? ' survey-module--expanded' : ''}`}
      aria-labelledby={titleId}
    >
      <header className="survey-module__heading">
        <div className="survey-module__title">
          <h2 id={titleId}>
            <button
              type="button"
              className="survey-module__toggle"
              aria-expanded={expanded}
              aria-controls={contentId}
              onClick={onToggle}
            >
              <span
                className={`survey-module__chevron ${expanded ? 'pictogram-angle-down' : 'pictogram-angle-right'}`}
                aria-hidden="true"
              />
              {survey.name}
            </button>
          </h2>
          <p className="survey-module__summary">
            {organizationName ? <span>{organizationName}</span> : null}
            <span>
              {summary.count === 0
                ? 'Sin ediciones'
                : `${summary.count} ${summary.count === 1 ? 'edición' : 'ediciones'}`}
            </span>
            {yearRange ? <span>{yearRange}</span> : null}
            <MappingSummaryBadge summary={summary} />
          </p>
        </div>
        <nav className="survey-module__actions" aria-label={`Acciones de ${survey.name}`}>
          {survey.datasets.length === 0 ? (
            <span className="text-color-secondary">Vista armonizada</span>
          ) : (
            <Link to={`/harmonizer/surveys/${survey.id}/harmonized`} className="hyperlink">
              Vista armonizada
            </Link>
          )}
          <span className="survey-module__link-separator" aria-hidden="true">
            |
          </span>
          <Link to={`/harmonizer/surveys/${survey.id}/variables`} className="hyperlink">
            Variables
          </Link>
          <span className="survey-module__link-separator" aria-hidden="true">
            |
          </span>
          <Link to={`/harmonizer/surveys/${survey.id}/codebooks`} className="hyperlink">
            Diccionarios
          </Link>
        </nav>
      </header>

      <div id={contentId} className="survey-module__content" hidden={!expanded}>
        {expanded ? (
          <>
            {survey.description || canEdit ? (
              <div className="survey-module__intro">
                {survey.description ? (
                  <p className="survey-module__description">{survey.description}</p>
                ) : null}
                {canEdit ? (
                  <nav
                    className="survey-module__actions survey-module__edit-actions"
                    aria-label={`Cambios a ${survey.name}`}
                  >
                    <Link to="/harmonizer/upload" className="hyperlink">
                      Subir archivo
                      <span className="pictogram-file-upload" aria-hidden="true" />
                    </Link>
                    <span className="survey-module__link-separator" aria-hidden="true">
                      |
                    </span>
                    <Link to={`/harmonizer/surveys/${survey.id}/edit`} className="hyperlink">
                      Editar
                      <span className="pictogram-edit" aria-hidden="true" />
                    </Link>
                    {onDelete ? (
                      <>
                        <span className="survey-module__link-separator" aria-hidden="true">
                          |
                        </span>
                        <button
                          type="button"
                          className="hyperlink"
                          aria-label={`Eliminar encuesta ${survey.name}`}
                          disabled={deleting}
                          onClick={() => onDelete(survey)}
                        >
                          Eliminar
                          <span className="pictogram-delete" aria-hidden="true" />
                        </button>
                      </>
                    ) : null}
                  </nav>
                ) : null}
              </div>
            ) : null}

            {survey.datasets.length > 0 ? (
              <>
                <div className="container-table">
                  <table className="table-condensed">
                    <thead>
                      <tr>
                        <th scope="col">Nombre</th>
                        <th scope="col">Año</th>
                        <th scope="col">No. filas</th>
                        <th scope="col">Mapeo</th>
                        <th scope="col">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((dataset) => (
                        <tr
                          key={dataset.id}
                          className={matchedEditionIds.has(dataset.id) ? 'survey-module__row--match' : undefined}
                        >
                          <td>
                            {dataset.name}
                            {matchedEditionIds.has(dataset.id) ? (
                              <span className="a11y-sr-only"> (coincide con la búsqueda)</span>
                            ) : null}
                          </td>
                          <td>{dataset.year}</td>
                          <td>{dataset.rowCount}</td>
                          <td>
                            <MappingStatusBadge
                              mappedColumns={dataset.mappedColumns}
                              totalColumns={dataset.totalColumns}
                            />
                          </td>
                          <td>
                            <nav
                              className="survey-module__row-actions"
                              aria-label={`Acciones de ${dataset.name}`}
                            >
                              {canEdit ? (
                                <>
                                  <Link
                                    to={`/harmonizer/datasets/${dataset.id}/mapping`}
                                    className="hyperlink"
                                  >
                                    Mapear
                                  </Link>
                                  <span className="survey-module__link-separator" aria-hidden="true">
                                    |
                                  </span>
                                </>
                              ) : null}
                              <Link
                                to={`/harmonizer/datasets/${dataset.id}/harmonized`}
                                className="hyperlink"
                              >
                                Vista armonizada
                              </Link>
                              {onDownloadOriginal ? (
                                <>
                                  <span className="survey-module__link-separator" aria-hidden="true">
                                    |
                                  </span>
                                  <button
                                    type="button"
                                    className="hyperlink"
                                    aria-label={`Descargar el CSV original de ${dataset.name}`}
                                    title="Todas las columnas del archivo subido, mapeadas o no, con los datos tal como se subieron"
                                    disabled={downloadingDatasetId === dataset.id}
                                    onClick={() => onDownloadOriginal(dataset)}
                                  >
                                    {downloadingDatasetId === dataset.id
                                      ? 'Preparando…'
                                      : 'Descargar original'}
                                  </button>
                                </>
                              ) : null}
                              {canEdit && onDeleteDataset ? (
                                <>
                                  <span className="survey-module__link-separator" aria-hidden="true">
                                    |
                                  </span>
                                  <button
                                    type="button"
                                    className="hyperlink"
                                    aria-label={`Eliminar edición ${dataset.name}`}
                                    disabled={deletingDatasetId === dataset.id}
                                    onClick={() => onDeleteDataset(survey, dataset)}
                                  >
                                    Eliminar
                                  </button>
                                </>
                              ) : null}
                            </nav>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {trimmable ? (
                  <p className="survey-module__more">
                    {hidden > 0 ? (
                      <>
                        <span className="text-color-secondary">
                          Se muestran {shown.length} de {summary.count}: las más recientes, las que
                          no tienen mapeo{matchedEditionIds.size > 0 ? ' y las que encontró la búsqueda' : ''}.
                        </span>{' '}
                        <button
                          type="button"
                          className="hyperlink"
                          onClick={() => onShowAllEditions(true)}
                        >
                          Ver las {summary.count} ediciones
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="hyperlink"
                        onClick={() => onShowAllEditions(false)}
                      >
                        Mostrar menos
                      </button>
                    )}
                  </p>
                ) : null}
                {onDownloadOriginal ? (
                  <p className="survey-module__note text-color-secondary">
                    «Descargar original» trae todas las columnas con los datos tal como se subieron.
                    Si lo abres en Excel, revisa que no haya celdas que empiecen con =, +, - o @:
                    Excel podría ejecutarlas como fórmulas.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="survey-module__empty text-color-secondary">
                Sin ediciones todavía en esta encuesta.
              </p>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}

/** Estado del mapeo de toda la encuesta, para verlo sin desplegarla. */
function MappingSummaryBadge({ summary }: { summary: SurveyEditionsSummary }) {
  if (summary.count === 0) return null;
  if (summary.unmapped > 0) {
    return (
      <StatusBadge variant="warning">
        {summary.unmapped} sin mapeo
      </StatusBadge>
    );
  }
  if (summary.partial > 0) {
    return (
      <StatusBadge variant="neutral">
        {summary.partial} con mapeo parcial
      </StatusBadge>
    );
  }
  return <StatusBadge variant="success">todo mapeado</StatusBadge>;
}
