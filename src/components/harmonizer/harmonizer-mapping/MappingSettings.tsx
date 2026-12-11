import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'sectei-library';
import { InfoPopover } from '../../shared/info-popover/InfoPopover';
import {
  ANALYSIS_UNIT_LABEL,
  GEO_LEVELS,
  GEO_LEVEL_LABEL,
  SOURCE_DESIGN_LABEL,
  type AnalysisUnit,
  type GeoLevel,
  type SourceDesign,
} from '../../../core/models/harmonizer.model';
import type { HarmonizerMappingState } from './useHarmonizerMapping';

interface Props {
  mapping: HarmonizerMappingState;
}

/** Lo que acompaña al mapeo de la edición, en un renglón cada cosa; se abre solo para cambiarla. */
export function MappingSettings({ mapping }: Props) {
  return (
    <div className="c-harmonizer-mapping__settings">
      <SourceSetting mapping={mapping} />
      <CodebookSetting mapping={mapping} />
    </div>
  );
}

/** Al cerrar el formulario, el foco vuelve al botón que lo abrió en vez de perderse. */
function useReturnFocus(open: boolean): RefObject<HTMLButtonElement | null> {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open && document.activeElement === document.body) {
      buttonRef.current?.focus();
    }
    wasOpen.current = open;
  }, [open]);
  return buttonRef;
}

function Setting({
  id,
  title,
  help,
  summary,
  actions,
  children,
}: {
  id: string;
  title: string;
  help?: ReactNode;
  summary: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="c-harmonizer-mapping__setting" aria-labelledby={id}>
      <div className="c-harmonizer-mapping__setting-row">
        <div className="c-harmonizer-mapping__setting-title">
          <h2 id={id}>{title}</h2>
          {help}
        </div>
        <p className="c-harmonizer-mapping__setting-summary">{summary}</p>
        {actions ? <div className="c-harmonizer-mapping__setting-actions">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

function SourceSetting({ mapping }: Props) {
  const {
    canEdit,
    dataset,
    sourceOpen,
    openSource,
    cancelSource,
    sourceDesign,
    setSourceDesign,
    sourceUnit,
    setSourceUnit,
    coverageLevel,
    setCoverageLevel,
    coverageCode,
    setCoverageCode,
    coverageLabel,
    setCoverageLabel,
    sourceChanged,
    saveSource,
    savingSource,
    sourceError,
    sourceNotice,
  } = mapping;
  const editRef = useReturnFocus(sourceOpen);
  if (!dataset) return null;

  const { design, unit, coverage } = dataset;
  const declared = design && unit;
  const summary = [
    design ? SOURCE_DESIGN_LABEL[design] : 'Sin diseño',
    unit ? ANALYSIS_UNIT_LABEL[unit].toLowerCase() : 'sin unidad de análisis',
    coverage
      ? `${coverage.label} (${GEO_LEVEL_LABEL[coverage.level].toLowerCase()}, clave ${coverage.code})`
      : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Setting
      id="mapping-source-title"
      title="Fuente"
      summary={summary}
      actions={
        canEdit && !sourceOpen ? (
          <Button
            ref={editRef}
            type="button"
            variant="secondary"
            size="small"
            aria-label="Editar la fuente de los datos"
            onClick={openSource}
          >
            Editar
          </Button>
        ) : null
      }
    >
      {!declared ? (
        <p className="c-harmonizer-mapping__notice" role="status">
          Esta edición se subió antes de que se pidieran el diseño y la unidad de análisis.
          {canEdit ? ' Decláralos aquí para que acompañen a los datos.' : ''}
        </p>
      ) : null}

      {sourceOpen ? (
        <div className="c-harmonizer-mapping__setting-form">
          <div className="c-harmonizer-mapping__tools-row">
            <div className="c-harmonizer-mapping__tool">
              <label htmlFor="mapping-design">Diseño</label>
              <select
                id="mapping-design"
                value={sourceDesign}
                onChange={(e) => setSourceDesign(e.target.value as SourceDesign | '')}
                disabled={savingSource}
                aria-describedby="mapping-design-help"
              >
                <option value="" disabled>
                  — Selecciona —
                </option>
                {(Object.keys(SOURCE_DESIGN_LABEL) as SourceDesign[]).map((value) => (
                  <option key={value} value={value}>
                    {SOURCE_DESIGN_LABEL[value]}
                  </option>
                ))}
              </select>
            </div>
            <div className="c-harmonizer-mapping__tool">
              <label htmlFor="mapping-unit">Unidad de análisis</label>
              <select
                id="mapping-unit"
                value={sourceUnit}
                onChange={(e) => setSourceUnit(e.target.value as AnalysisUnit | '')}
                disabled={savingSource}
              >
                <option value="" disabled>
                  — Selecciona —
                </option>
                {(Object.keys(ANALYSIS_UNIT_LABEL) as AnalysisUnit[]).map((value) => (
                  <option key={value} value={value}>
                    {ANALYSIS_UNIT_LABEL[value]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p
            id="mapping-design-help"
            className="text-color-secondary c-harmonizer-mapping__tools-help"
            aria-live="polite"
          >
            {design === 'sample' && sourceDesign === 'census'
              ? 'Pasar a censal quita los roles muestrales marcados en la tabla.'
              : 'Censal si se enumeró a toda la población; muestral si cada registro representa a varias unidades.'}
          </p>

          <div
            role="group"
            aria-labelledby="mapping-coverage-title"
            className="c-harmonizer-mapping__group"
          >
            <div className="c-harmonizer-mapping__setting-title">
              <h3 id="mapping-coverage-title">Lugar que cubre (opcional)</h3>
              <InfoPopover ariaLabel="Para qué sirve el lugar que cubre" tooltip="Para qué sirve">
                <p>
                  Es lo que abarca el archivo completo. Se usa en la fila del total de un análisis.
                </p>
                <p>
                  Por ejemplo: entidad, clave <code>01</code>, «Aguascalientes».
                </p>
              </InfoPopover>
            </div>
            <div className="c-harmonizer-mapping__tools-row">
              <div className="c-harmonizer-mapping__tool">
                <label htmlFor="mapping-coverage-level">Nivel</label>
                <select
                  id="mapping-coverage-level"
                  value={coverageLevel}
                  onChange={(e) => setCoverageLevel(e.target.value as GeoLevel | '')}
                  disabled={savingSource}
                >
                  <option value="">— sin indicar —</option>
                  {GEO_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {GEO_LEVEL_LABEL[level]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="c-harmonizer-mapping__tool">
                <label htmlFor="mapping-coverage-code">Clave</label>
                <input
                  id="mapping-coverage-code"
                  type="text"
                  value={coverageCode}
                  onChange={(e) => setCoverageCode(e.target.value)}
                  disabled={savingSource}
                  placeholder="01"
                />
              </div>
              <div className="c-harmonizer-mapping__tool">
                <label htmlFor="mapping-coverage-label">Nombre</label>
                <input
                  id="mapping-coverage-label"
                  type="text"
                  value={coverageLabel}
                  onChange={(e) => setCoverageLabel(e.target.value)}
                  disabled={savingSource}
                  placeholder="Aguascalientes"
                />
              </div>
            </div>
          </div>

          {sourceError ? (
            <p className="c-harmonizer-mapping__error" role="alert">
              {sourceError}
            </p>
          ) : null}
          <div className="c-harmonizer-mapping__form-actions">
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={cancelSource}
              disabled={savingSource}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="small"
              onClick={saveSource}
              disabled={savingSource || !sourceChanged || !sourceDesign || !sourceUnit}
            >
              {savingSource ? 'Guardando…' : 'Guardar fuente'}
            </Button>
          </div>
        </div>
      ) : null}

      {sourceNotice ? (
        <p className="c-harmonizer-mapping__bulk-notice" role="status">
          {sourceNotice}
        </p>
      ) : null}
    </Setting>
  );
}

function CodebookSetting({ mapping }: Props) {
  const {
    canEdit,
    dataset,
    rows,
    codebook,
    codebooks,
    codebookOpen,
    openCodebook,
    cancelCodebook,
    codebookChoice,
    chooseCodebook,
    tableChoice,
    setTableChoice,
    applyCodebook,
    attachingCodebook,
    codebookError,
  } = mapping;
  const editRef = useReturnFocus(codebookOpen);
  if (!dataset) return null;

  // Tablas del diccionario elegido en el selector (puede no ser todavía el de la edición).
  const chosen = codebooks.find((c) => c.id === codebookChoice);
  const changed =
    codebookChoice !== (codebook?.id ?? '') ||
    (codebookChoice !== '' && tableChoice !== (codebook?.table ?? ''));

  return (
    <Setting
      id="mapping-codebook-title"
      title="Diccionario"
      help={
        <InfoPopover ariaLabel="Para qué sirve el diccionario" tooltip="Para qué sirve">
          <p>
            Un diccionario (descriptor del INEGI o plantilla CSV) dice qué significa cada columna y
            cada código.
          </p>
          <p>
            Con él se ven las etiquetas junto a los valores y se puede completar el mapeo de todas
            las columnas de una vez.
          </p>
        </InfoPopover>
      }
      summary={
        codebook
          ? `${codebook.name}${codebook.table ? `, tabla ${codebook.table}` : ''}: describe ${codebook.matchedColumns.toLocaleString('es-MX')} de ${rows.length.toLocaleString('es-MX')} columnas`
          : codebooks.length > 0
            ? 'Sin diccionario'
            : 'Esta encuesta todavía no tiene diccionarios'
      }
      actions={
        <>
          <Link to={`/harmonizer/surveys/${dataset.surveyId}/codebooks`} className="hyperlink">
            {canEdit ? 'Subir o ver diccionarios' : 'Ver diccionarios'}
          </Link>
          {canEdit && codebooks.length > 0 && !codebookOpen ? (
            <Button
              ref={editRef}
              type="button"
              variant="secondary"
              size="small"
              aria-label={codebook ? 'Cambiar el diccionario' : 'Elegir un diccionario'}
              onClick={openCodebook}
            >
              {codebook ? 'Cambiar' : 'Elegir'}
            </Button>
          ) : null}
        </>
      }
    >
      {codebookOpen ? (
        <div className="c-harmonizer-mapping__setting-form">
          <div className="c-harmonizer-mapping__tools-row">
            <div className="c-harmonizer-mapping__tool">
              <label htmlFor="mapping-codebook">Diccionario</label>
              <select
                id="mapping-codebook"
                value={codebookChoice}
                onChange={(e) => chooseCodebook(e.target.value)}
              >
                <option value="">— sin diccionario —</option>
                {codebooks.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {chosen && chosen.tables.length > 1 ? (
              <div className="c-harmonizer-mapping__tool">
                <label htmlFor="mapping-codebook-table">Tabla</label>
                <select
                  id="mapping-codebook-table"
                  value={tableChoice}
                  onChange={(e) => setTableChoice(e.target.value)}
                >
                  <option value="">Elegir automáticamente</option>
                  {chosen.tables.map((t) => (
                    <option key={t} value={t}>
                      {t || '(sin tabla)'}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
          {codebookError ? (
            <p className="c-harmonizer-mapping__error" role="alert">
              {codebookError}
            </p>
          ) : null}
          <div className="c-harmonizer-mapping__form-actions">
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={cancelCodebook}
              disabled={attachingCodebook}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="primary"
              size="small"
              onClick={applyCodebook}
              disabled={attachingCodebook || !changed}
            >
              {attachingCodebook
                ? 'Aplicando…'
                : codebook && !codebookChoice
                  ? 'Quitar diccionario'
                  : 'Usar este diccionario'}
            </Button>
          </div>
        </div>
      ) : null}
    </Setting>
  );
}
