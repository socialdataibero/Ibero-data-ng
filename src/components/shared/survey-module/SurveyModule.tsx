import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type {
  HarmonizerDatasetSummary,
  HarmonizerSurvey,
} from '../../../core/models/harmonizer.model';
import { NARROW_QUERY, useMediaQuery } from '../../../core/hooks/useMediaQuery';
import {
  previewEditions,
  summarizeEditions,
  surveyMappingHeadline,
  yearRangeLabel,
} from '../../../core/utils/survey-editions';
import { MappingBar, MappingMeter } from '../mapping-bar/MappingBar';
import { OverflowMenu, type OverflowMenuItem } from '../overflow-menu/OverflowMenu';
import { Tooltip } from '../tooltip/Tooltip';
import './survey-module.css';

const NO_MATCHES: ReadonlySet<string> = new Set();

/** Lo que trae «Descargar original» y el cuidado al abrirlo en Excel (fórmulas en las celdas). */
const DOWNLOAD_HELP =
  'El CSV con todas las columnas, tal como se subió. Si lo abres en Excel, revisa que ninguna celda empiece con =, +, - o @: Excel podría ejecutarla como fórmula.';

const ROWS_FORMAT = new Intl.NumberFormat('es-MX');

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

/**
 * Una encuesta de la lista del armonizador: encabezado con su estado de mapeo y, al desplegarla,
 * sus ediciones. Es el mismo componente en escritorio y en el celular; por debajo de 1024 px las
 * ediciones pasan de tabla a lista y las acciones secundarias entran al menú «⋯».
 */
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
  // Lista en vez de tabla cuando la tarjeta es angosta (celular, o tableta con el menú lateral).
  const { search } = useLocation();
  const listState = { harmonizerListSearch: search };
  const compact = useMediaQuery(NARROW_QUERY);
  const summary = summarizeEditions(survey.datasets);
  const yearRange = yearRangeLabel(summary);
  const headline = surveyMappingHeadline(summary);
  const { shown, hidden } = previewEditions(survey.datasets, showAllEditions, matchedEditionIds);
  const trimmable = previewEditions(survey.datasets, false, matchedEditionIds).hidden > 0;
  const titleId = `survey-${survey.id}-title`;
  const contentId = `survey-${survey.id}-editions`;
  const uploadHref = `/harmonizer/upload?survey=${encodeURIComponent(survey.id)}`;

  const surveyActions: OverflowMenuItem[] = canEdit
    ? [
        { id: 'upload', label: 'Subir archivo', to: uploadHref },
        { id: 'edit', label: 'Editar', to: `/harmonizer/surveys/${survey.id}/edit` },
        ...(onDelete
          ? [
              {
                id: 'delete',
                label: 'Eliminar',
                danger: true,
                disabled: deleting,
                onSelect: () => onDelete(survey),
              },
            ]
          : []),
      ]
    : [];

  const links = (
    <nav className="survey-module__links" aria-label={`Vistas de ${survey.name}`}>
      {survey.datasets.length === 0 ? (
        <span className="survey-module__link" aria-disabled="true">
          Vista armonizada
        </span>
      ) : (
        <Link to={`/harmonizer/surveys/${survey.id}/harmonized`} state={listState} className="survey-module__link">
          Vista armonizada
        </Link>
      )}
      <Link to={`/harmonizer/surveys/${survey.id}/variables`} state={listState} className="survey-module__link">
        Variables
      </Link>
      <Link to={`/harmonizer/surveys/${survey.id}/codebooks`} state={listState} className="survey-module__link">
        Diccionarios
      </Link>
    </nav>
  );

  const uploadButton = canEdit ? (
    <Link
      to={uploadHref}
      className={`button button-secondary button-small survey-module__upload${compact ? ' survey-module__upload--block' : ''}`}
    >
      Subir archivo
      <span className="pictogram-file-upload" aria-hidden="true" />
    </Link>
  ) : null;

  const editionProps = {
    survey,
    canEdit,
    matchedEditionIds,
    onDeleteDataset,
    deletingDatasetId,
    onDownloadOriginal,
    downloadingDatasetId,
  };

  return (
    <section
      className={`survey-module${expanded ? ' survey-module--expanded' : ''}${compact ? ' survey-module--compact' : ''}`}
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
              <span className="survey-module__name">{survey.name}</span>
            </button>
          </h2>
          <div className="survey-module__meta">
            {organizationName ? <span className="survey-module__org">{organizationName}</span> : null}
            <span className="survey-module__stats">
              {yearRange ? <span className="survey-module__years">{yearRange}</span> : null}
              <MappingBar editions={survey.datasets} />
              <span className="survey-module__count">
                {summary.count === 0 ? (
                  'Sin ediciones'
                ) : (
                  <>
                    <span aria-hidden="true">{summary.count} ed.</span>
                    <span className="a11y-sr-only">
                      {summary.count} {summary.count === 1 ? 'edición' : 'ediciones'}
                    </span>
                  </>
                )}
              </span>
              {headline ? (
                <span className={`survey-module__status survey-module__status--${headline.status}`}>
                  {headline.label}
                </span>
              ) : null}
            </span>
          </div>
        </div>
        {!compact || surveyActions.length > 0 ? (
          <div className="survey-module__aside">
            {compact ? null : links}
            <OverflowMenu label={`Más acciones de ${survey.name}`} items={surveyActions} />
          </div>
        ) : null}
      </header>

      <div id={contentId} className="survey-module__content" hidden={!expanded}>
        {expanded ? (
          <>
            {compact ? links : null}
            {survey.description ? (
              <p className="survey-module__description">{survey.description}</p>
            ) : null}

            {survey.datasets.length === 0 ? (
              <div className="survey-module__empty">
                <p className="text-color-secondary m-0">Sin ediciones todavía en esta encuesta.</p>
                {uploadButton}
              </div>
            ) : (
              <>
                {compact ? (
                  <EditionList editions={shown} {...editionProps} />
                ) : (
                  <EditionTable editions={shown} uploadButton={uploadButton} {...editionProps} />
                )}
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
                {compact ? uploadButton : null}
              </>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}

interface EditionsProps {
  survey: HarmonizerSurvey;
  editions: HarmonizerDatasetSummary[];
  canEdit: boolean;
  matchedEditionIds: ReadonlySet<string>;
  onDeleteDataset?: (survey: HarmonizerSurvey, dataset: HarmonizerDatasetSummary) => void;
  deletingDatasetId: string | null;
  onDownloadOriginal?: (dataset: HarmonizerDatasetSummary) => void;
  downloadingDatasetId: string | null;
}

function MatchNote({ matched }: { matched: boolean }) {
  return matched ? <span className="a11y-sr-only"> (coincide con la búsqueda)</span> : null;
}

/** Escritorio: tabla con «Mapear», dos botones de ícono y «Eliminar» dentro de «⋯». */
function EditionTable({
  survey,
  editions,
  canEdit,
  matchedEditionIds,
  onDeleteDataset,
  deletingDatasetId,
  onDownloadOriginal,
  downloadingDatasetId,
  uploadButton,
}: EditionsProps & { uploadButton: ReactNode }) {
  return (
    <table className="survey-module__table">
      <thead>
        <tr>
          <th scope="col">Nombre</th>
          <th scope="col">Año</th>
          <th scope="col" className="survey-module__num">
            Filas
          </th>
          <th scope="col">Columnas mapeadas</th>
          <th scope="col" className="survey-module__actions-cell">
            <span className="a11y-sr-only">Acciones</span>
            {uploadButton}
          </th>
        </tr>
      </thead>
      <tbody>
        {editions.map((dataset) => {
          const matched = matchedEditionIds.has(dataset.id);
          const downloading = downloadingDatasetId === dataset.id;
          return (
            <tr key={dataset.id} className={matched ? 'survey-module__match' : undefined}>
              <td className="survey-module__edition-name">
                {dataset.name}
                <MatchNote matched={matched} />
              </td>
              <td className="survey-module__year">{dataset.year}</td>
              <td className="survey-module__num">{ROWS_FORMAT.format(dataset.rowCount)}</td>
              <td>
                <MappingMeter edition={dataset} />
              </td>
              <td className="survey-module__actions-cell">
                <div className="survey-module__row-actions">
                  {canEdit ? (
                    <Link
                      to={`/harmonizer/datasets/${dataset.id}/mapping`}
                      className="button button-secondary button-small"
                      aria-label={`Mapear ${dataset.name}`}
                    >
                      Mapear
                    </Link>
                  ) : null}
                  <Tooltip content="Vista armonizada">
                    <Link
                      to={`/harmonizer/datasets/${dataset.id}/harmonized`}
                      className="button button-secondary button-pictogram survey-module__icon-button"
                      aria-label={`Vista armonizada de ${dataset.name}`}
                    >
                      <span className="pictogram-table" aria-hidden="true" />
                    </Link>
                  </Tooltip>
                  {onDownloadOriginal ? (
                    <Tooltip
                      content={
                        downloading ? 'Preparando la descarga…' : `Descargar original. ${DOWNLOAD_HELP}`
                      }
                    >
                      <button
                        type="button"
                        className="button button-secondary button-pictogram survey-module__icon-button"
                        aria-label={`Descargar el CSV original de ${dataset.name}`}
                        aria-disabled={downloading || undefined}
                        aria-busy={downloading || undefined}
                        onClick={() => (downloading ? undefined : onDownloadOriginal(dataset))}
                      >
                        <span
                          className={downloading ? 'pictogram-clock' : 'pictogram-file-download'}
                          aria-hidden="true"
                        />
                      </button>
                    </Tooltip>
                  ) : null}
                  {canEdit && onDeleteDataset ? (
                    <OverflowMenu
                      label={`Más acciones de ${dataset.name}`}
                      items={[
                        {
                          id: 'delete',
                          label: 'Eliminar',
                          danger: true,
                          disabled: deletingDatasetId === dataset.id,
                          onSelect: () => onDeleteDataset(survey, dataset),
                        },
                      ]}
                    />
                  ) : null}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Celular: filas apiladas; todo salvo «Mapear» va en «⋯», con texto. */
function EditionList({
  survey,
  editions,
  canEdit,
  matchedEditionIds,
  onDeleteDataset,
  deletingDatasetId,
  onDownloadOriginal,
  downloadingDatasetId,
}: EditionsProps) {
  return (
    <ul className="survey-module__list">
      {editions.map((dataset) => {
        const matched = matchedEditionIds.has(dataset.id);
        const downloading = downloadingDatasetId === dataset.id;
        const items: OverflowMenuItem[] = [
          { id: 'view', label: 'Vista armonizada', to: `/harmonizer/datasets/${dataset.id}/harmonized` },
          ...(onDownloadOriginal
            ? [
                {
                  id: 'download',
                  label: downloading ? 'Preparando la descarga…' : 'Descargar original',
                  help: DOWNLOAD_HELP,
                  disabled: downloading,
                  onSelect: () => onDownloadOriginal(dataset),
                },
              ]
            : []),
          ...(canEdit && onDeleteDataset
            ? [
                {
                  id: 'delete',
                  label: 'Eliminar',
                  danger: true,
                  disabled: deletingDatasetId === dataset.id,
                  onSelect: () => onDeleteDataset(survey, dataset),
                },
              ]
            : []),
        ];
        return (
          <li
            key={dataset.id}
            className={`survey-module__item${matched ? ' survey-module__match' : ''}`}
          >
            <div className="survey-module__item-line">
              <span className="survey-module__edition-name">
                {dataset.name}
                <MatchNote matched={matched} />
              </span>
              <span className="survey-module__year">{dataset.year}</span>
            </div>
            <MappingMeter edition={dataset} block short />
            <div className="survey-module__item-line">
              <span className="survey-module__rows">
                {ROWS_FORMAT.format(dataset.rowCount)} filas
              </span>
              <span className="survey-module__row-actions">
                {canEdit ? (
                  <Link
                    to={`/harmonizer/datasets/${dataset.id}/mapping`}
                    className="button button-secondary button-small"
                    aria-label={`Mapear ${dataset.name}`}
                  >
                    Mapear
                  </Link>
                ) : null}
                <OverflowMenu label={`Más acciones de ${dataset.name}`} items={items} />
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
