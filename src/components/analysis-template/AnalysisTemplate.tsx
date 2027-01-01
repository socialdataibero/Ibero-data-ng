import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from 'sectei-library';
import { PageHeader } from '../shared/page-header/PageHeader';
import { PageHeaderSkeleton } from '../shared/page-header/PageHeaderSkeleton';
import { DatasetNotFound } from '../shared/dataset-not-found/DatasetNotFound';
import { resourceName } from '../../core/models/resource.model';
import { hasTemplateMetadata } from '../../core/utils/source-metadata';
import { CHART_LABEL, type ChartType, type TemplateListing } from '../../core/models/analysis-template.model';
import { translateApiError } from '../../core/api/error-messages';
import { downloadCsv } from '../../core/utils/csv';
import { isPackageChart, offeredCharts, shownChart } from '../../core/utils/template-charts';
import { mapCombination, mapCombinations } from '../../core/utils/template-map';
import { lowPrecisionSummary, resultCsvRows } from '../../core/utils/template-result';
import { conditionVariables } from '../../core/utils/template-conditions';
import { combinedColumns } from '../../core/utils/template-combinations';
import { gapTakesMissing } from '../../core/utils/template-gap';
import { sameVariables } from '../../core/utils/template-ratio';
import { Choice } from './TemplateChoice';
import { TemplateConditionBuilder } from './TemplateConditionBuilder';
import { TemplateCombinationChoices } from './TemplateCombinationChoices';
import { TemplateGapChoices } from './TemplateGapChoices';
import { NotInEditionChoices, NotInEditionOptions } from './TemplateNotInEdition';
import { TemplateGapTable } from './TemplateGapTable';
import { TemplateRatioChoices } from './TemplateRatioChoices';
import { TemplateBreakdownChoices } from './TemplateBreakdownChoices';
import { TemplateBreakdownControls, TemplateBreakdownCharts } from './TemplateBreakdownResults';
import { useTemplateBreakdowns } from './useTemplateBreakdowns';
import { TemplateResultTable } from './TemplateResultTable';
import { TemplateStepsSkeleton } from './AnalysisTemplateSkeleton';
import { useAnalysisTemplate } from './useAnalysisTemplate';
import { TemplatePublish } from './TemplatePublish';
import { TemplateVariableQuality } from './TemplateVariableQuality';
import { useOrganizationRole } from '../../core/hooks/useOrganizationRole';
import './analysis-template.css';

/** The charts whose rows have only one order, or no rows. */
const WITHOUT_ORDER: ChartType[] = ['tabla', 'numero_destacado', 'barras_apiladas_100', 'piramide', 'combinaciones', 'coropleta'];

const ROLE_LABEL: Record<string, string> = {
  geographic: 'geográfica',
  category: 'categoría',
  ordinal: 'ordinal',
  dichotomous: 'sí o no',
  measure: 'medida',
};

/** The reason every template is blocked, when it is the same one, so it is said once instead of on each card. */
function sharedBlockReason(templates: TemplateListing[]): string {
  if (templates.length === 0 || templates.some((t) => t.compatible)) return '';
  const reasons = new Set(templates.map(reasonText));
  return reasons.size === 1 ? [...reasons][0] : '';
}

function reasonText(template: TemplateListing): string {
  if (!template.reason) return '';
  return (
    translateApiError({ code: template.reason.code, message: template.reason.message }) ??
    template.reason.message
  );
}

/**
 * Analyses from templates (demo of `propuesta_plantillas`): the user picks what to find out, then
 * the variables, and the server applies the method. Steps: resource → kind of analysis →
 * variables and "not specified" → chart, table and warnings.
 */
export function AnalysisTemplate() {
  const { pathname } = useLocation();
  const page = useAnalysisTemplate();
  const {
    organizationId,
    datasetId,
    dataset,
    resources,
    resourceId,
    catalog,
    template,
    result,
    base,
  } = page;
  const chartBase = result?.bases ? base : 'own';
  const chart = result ? shownChart(result, chartBase, page.chart) : page.chart;
  const offered = result ? offeredCharts(result, chartBase) : { recommended: [], others: [] };
  const breakdowns = useTemplateBreakdowns(result, chart, chartBase);
  const [combination, setCombination] = useState('');
  const mapped = result && chart === 'coropleta' ? mapCombinations(result) : [];
  const sharedReason = sharedBlockReason(catalog?.templates ?? []);
  const { canEdit } = useOrganizationRole(organizationId);

  if (page.notFound) return <DatasetNotFound />;

  const datasetHref = pathname.startsWith('/datasets/')
    ? `/datasets/${organizationId}/${datasetId}`
    : `/organizations/${organizationId}/datasets/${datasetId}`;
  const crumbs = [
    { label: 'Inicio', href: '/dashboard' },
    { label: 'Conjuntos de datos', href: '/datasets' },
    { label: dataset?.title ?? 'Conjunto de datos', href: datasetHref },
    { label: 'Análisis con plantilla' },
  ];

  const groupInput = template?.inputs.find((i) => i.name === 'group');
  const mainColumns = new Set(page.mainColumns.map(page.originOf));
  const ratio = template?.id === 'ratio';
  const combinations = template?.id === 'combinations';
  const gap = template?.id === 'gap';
  const againstTotal = page.gapMode === 'reference';
  // The two parts use the same variables: a «No especificado» meets neither.
  const missingNoEffect = ratio && sameVariables(template, page.choices.ratio);
  const missingDisabled = template?.id === 'proportion' && base === 'total';
  // With both bases a warning true of each one would show twice: once is enough.
  // Low precision has its own line, about the figures in view (`lowPrecisionSummary`).
  const visibleWarnings = (result?.warnings ?? []).filter(
    (w, i, all) =>
      !w.code.startsWith('low_precision') &&
      (!w.base || base === 'both' || w.base === base) &&
      all.findIndex((o) => o.message === w.message && (!o.base || base === 'both' || o.base === base)) === i,
  );
  const lowPrecision = breakdowns.view
    ? lowPrecisionSummary(breakdowns.view.result.rows, result?.bases ? base : 'own')
    : null;
  const baseInfo = result?.bases?.find((b) => b.id === base) ?? null;
  const missingAvailable =
    template?.missing &&
    (gap
      ? gapTakesMissing(template, page.choices.gap, page.choices.group)
      : template.id === 'proportion' || ratio
      ? conditionVariables(template).some((v) => v.hasMissingCodes && page.mainColumns.includes(v.column))
      : combinations
        ? template.inputs
            .find((input) => input.name === 'conditions')
            ?.options.some((o) => o.hasMissingCodes && combinedColumns(template, page.choices.combination).includes(o.column))
        : template.inputs
          .find((input) => input.name === 'variable')
          ?.options.find((o) => o.column === page.choices.variable)?.hasMissingCodes);

  return (
    <div className="c-analysis-template">
      {dataset || page.loadError ? (
        <PageHeader
          title="Nuevo análisis con plantilla"
          intro={
            <p className="c-analysis-template__intro">
              Elige qué quieres saber y las variables; la plataforma aplica el método: el factor de expansión,
              la población a la que se le hizo cada pregunta, los «no especificados» y la precisión de cada
              cifra.
            </p>
          }
          crumbs={crumbs}
        />
      ) : (
        <PageHeaderSkeleton />
      )}

      <div className="container width-fixed c-analysis-template__body">
        <section className="c-analysis-template__step" aria-labelledby="step-resource">
          <h2 id="step-resource" className="c-analysis-template__step-title">
            <span className="c-analysis-template__step-number">1</span> Recurso
          </h2>
          {page.loadError ? (
            <>
              <p className="c-analysis-template__error" role="alert">
                {page.loadError}
              </p>
              <Button type="button" variant="secondary" onClick={page.retrySource}>
                Reintentar
              </Button>
            </>
          ) : resources === null ? (
            <TemplateStepsSkeleton />
          ) : resources.length === 0 ? (
            <p className="c-analysis-template__help">
              Este conjunto de datos todavía no tiene archivos. <Link to={datasetHref}>Sube uno</Link>.
            </p>
          ) : (
            <>
              <label className="c-analysis-template__label" htmlFor="template-resource">
                Archivo
              </label>
              <select
                id="template-resource"
                value={resourceId}
                onChange={(e) => page.selectResource(e.target.value)}
              >
                {resources.map((r) => (
                  <option key={r.id} value={r.id}>
                    {resourceName(r)}
                    {hasTemplateMetadata(r.sourceMetadata) ? '' : ' (sin uso en análisis de sus variables)'}
                  </option>
                ))}
              </select>
              {page.editions.length > 1 && page.edition ? (
                <>
                  <label className="c-analysis-template__label" htmlFor="template-edition">
                    Edición
                  </label>
                  <select
                    id="template-edition"
                    value={page.edition}
                    onChange={(e) => page.selectEdition(e.target.value)}
                    aria-describedby="template-edition-help"
                  >
                    {page.editions.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name ?? e.id}
                        {e.year !== null ? ` (${e.year})` : ''}
                      </option>
                    ))}
                  </select>
                  <p id="template-edition-help" className="c-analysis-template__help">
                    Este archivo junta varias ediciones: cada análisis se hace sobre una. Comparar
                    ediciones llegará después.
                  </p>
                </>
              ) : null}
              {catalog?.source ? (
                <p className="c-analysis-template__help">
                  {catalog.source.title}. Fuente {catalog.source.design === 'sample' ? 'muestral' : 'censal'}.
                </p>
              ) : null}
            </>
          )}
          {page.catalogError ? (
            <>
              <p className="c-analysis-template__error" role="alert">
                {page.catalogError}
              </p>
              <Button type="button" variant="secondary" onClick={page.retryCatalog}>
                Reintentar
              </Button>
            </>
          ) : resourceId && !catalog ? (
            <p role="status">Cargando plantillas…</p>
          ) : null}
        </section>

        {catalog ? (
          <section className="c-analysis-template__step" aria-labelledby="step-template">
            <h2 id="step-template" className="c-analysis-template__step-title">
              <span className="c-analysis-template__step-number">2</span> ¿Qué quieres saber?
            </h2>
            {catalog.templates.length === 0 ? (
              <p className="c-analysis-template__notice" role="status">
                No hay plantillas disponibles para este recurso.
              </p>
            ) : catalog.templates.every((t) => !t.compatible) ? (
              <p className="c-analysis-template__notice">
                Ninguna plantilla se puede usar con este recurso.{' '}
                {sharedReason || 'Cada opción indica qué le falta.'}
              </p>
            ) : null}
            <div className="c-analysis-template__cards" role="group" aria-label="Tipo de análisis">
              {catalog.templates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={template?.id === t.id}
                  disabled={!t.compatible}
                  className={`c-analysis-template__card${template?.id === t.id ? ' is-selected' : ''}`}
                  onClick={() => page.chooseTemplate(t.id)}
                >
                  <span className="c-analysis-template__card-title">{t.name}</span>
                  <span className="c-analysis-template__card-text">{t.description}</span>
                  {!t.compatible && !sharedReason ? (
                    <span className="c-analysis-template__card-reason">{reasonText(t)}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {template ? (
          <section className="c-analysis-template__step" aria-labelledby="step-inputs">
            <h2 id="step-inputs" className="c-analysis-template__step-title">
              <span className="c-analysis-template__step-number">3</span> Variables
            </h2>
            <TemplateVariableQuality
              key={JSON.stringify([organizationId, datasetId, resourceId, page.edition])}
              organizationId={organizationId}
              datasetId={datasetId}
              resourceId={resourceId}
              edition={page.edition}
              template={template}
              selected={[
                ...mainColumns,
                ...[page.choices.group, ...page.choices.breakdowns].map(page.originOf),
              ]}
            />
            <div className="c-analysis-template__inputs">
              {ratio ? (
                <TemplateRatioChoices
                  key={page.edition}
                  template={template}
                  criteria={page.criteria}
                  ratio={page.choices.ratio}
                  onChange={page.changeRatio}
                />
              ) : null}
              {combinations ? (
                <TemplateCombinationChoices
                  key={page.edition}
                  template={template}
                  criteria={page.criteria}
                  combination={page.choices.combination}
                  onChange={page.changeCombination}
                />
              ) : null}
              {gap ? (
                <TemplateGapChoices
                  key={page.edition}
                  template={template}
                  criteria={page.criteria}
                  gap={page.choices.gap}
                  originOf={page.originOf}
                  onChange={page.changeGap}
                />
              ) : null}
              {template.inputs
                .filter((input) => !gap && ['variable', 'measure', ...(combinations ? [] : ['conditions'])].includes(input.name))
                .map((input) =>
                  input.name === 'conditions' ? (
                    <fieldset key={input.name} className="c-analysis-template__fieldset">
                      <legend className="c-analysis-template__label">{input.label}</legend>
                      <p className="c-analysis-template__help">{input.help}</p>
                      <p className="c-analysis-template__help">
                        Elige entre {input.multiple?.min ?? 1} y {input.multiple?.max ?? 6} condiciones.
                      </p>
                      {input.options.map((o) => (
                        <Choice
                          key={o.column}
                          type="checkbox"
                          checked={page.choices.conditions.includes(o.column)}
                          onChange={() => page.toggleCondition(o.column)}
                        >
                          {o.label}
                          {o.universe ? (
                            <span className="c-analysis-template__muted"> · {o.universe}</span>
                          ) : null}
                        </Choice>
                      ))}
                      <NotInEditionChoices input={input} />
                      <TemplateConditionBuilder
                        variables={input.variables ?? []}
                        conditions={page.choices.conditions}
                        max={input.multiple?.max ?? 6}
                        onAdd={page.toggleCondition}
                        onRemove={page.toggleCondition}
                      />
                    </fieldset>
                  ) : (
                    <div key={input.name} className="c-analysis-template__field">
                      <label className="c-analysis-template__label" htmlFor={`input-${input.name}`}>
                        {input.label}
                      </label>
                      <select
                        id={`input-${input.name}`}
                        value={input.name === 'variable' ? page.choices.variable : page.choices.measure}
                        onChange={(e) =>
                          page.setChoice(input.name === 'variable' ? 'variable' : 'measure', e.target.value)
                        }
                      >
                        {input.options.map((o) => (
                          <option key={o.column} value={o.column}>
                            {o.label} ({ROLE_LABEL[o.role] ?? o.role})
                          </option>
                        ))}
                        <NotInEditionOptions input={input} />
                      </select>
                      <p className="c-analysis-template__help">{input.help}</p>
                    </div>
                  ),
                )}

              {groupInput ? (
                <div className="c-analysis-template__field">
                  <label className="c-analysis-template__label" htmlFor="input-group">
                    {againstTotal ? 'Grupo que se compara con el total' : groupInput.label}
                  </label>
                  <select
                    id="input-group"
                    value={page.choices.group}
                    onChange={(e) => page.setChoice('group', e.target.value)}
                  >
                    <option value="">{againstTotal ? 'Elige un grupo' : 'Sin grupo (sólo el total)'}</option>
                    {groupInput.options.map((o) => (
                      <option key={o.column} value={o.column} disabled={mainColumns.has(page.originOf(o.column))}>
                        {o.label}
                        {mainColumns.has(page.originOf(o.column)) ? ' (ya es lo que se mide)' : ''}
                      </option>
                    ))}
                    <NotInEditionOptions input={groupInput} />
                  </select>
                  <p className="c-analysis-template__help">{againstTotal ? 'Cada una de sus categorías se compara con el total que la contiene.' : groupInput.help}</p>
                </div>
              ) : null}

              <TemplateBreakdownChoices
                input={template.inputs.find((input) => input.name === 'breakdowns')}
                choices={page.choices}
                main={page.mainColumns}
                originOf={page.originOf}
                onToggle={page.toggleBreakdown}
              />

              {template.missing ? (
                <fieldset
                  className="c-analysis-template__fieldset c-analysis-template__missing"
                  disabled={missingDisabled || missingNoEffect || !missingAvailable}
                  aria-describedby="template-missing-help"
                >
                  <legend className="c-analysis-template__label">Respuestas no especificadas</legend>
                  <Choice
                    type="radio"
                    name="missing"
                    checked={page.missing === 'exclude'}
                    onChange={() => page.setMissing('exclude')}
                  >
                    Excluir no especificados
                    <small>
                      {ratio
                        ? 'No cuentan en ninguna de las dos partes de la razón.'
                        : combinations
                          ? 'Sólo cuenta quien respondió todas las preguntas.'
                        : 'El porcentaje se calcula con las respuestas válidas.'}
                    </small>
                  </Choice>
                  <Choice
                    type="radio"
                    name="missing"
                    checked={page.missing === 'include'}
                    onChange={() => page.setMissing('include')}
                  >
                    Incluir no especificados
                    <small>
                      {template.id === 'distribution' || combinations
                        ? 'Se muestran como categoría y cuentan en la base del porcentaje.'
                        : ratio
                          ? 'Cuentan en la parte de la razón que no usa esa variable.'
                          : 'Cuentan en la base, pero no como casos que cumplen la condición.'}
                    </small>
                  </Choice>
                  <p id="template-missing-help" className="c-analysis-template__help">
                    {missingDisabled
                      ? 'La base «Población total» ya incluye todos los registros.'
                      : missingNoEffect
                        ? 'No cambia esta razón: el numerador y el denominador usan las mismas variables.'
                        : !missingAvailable
                          ? gap
                            ? 'No cambia esta brecha: un promedio nunca cuenta los «no especificados».'
                            : 'Las variables elegidas no tienen códigos de «no especificado».'
                          : gap && !againstTotal
                            ? 'Quien no especificó la variable de los dos grupos no está en ninguno, con las dos opciones.'
                          : ratio
                            ? 'Quien no contestó alguna pregunta porque no se le hizo queda fuera de las dos partes.'
                            : combinations
                              ? 'Quien no recibió alguna de las preguntas queda fuera.'
                            : 'Los registros donde la pregunta no aplica quedan fuera de la base de la pregunta.'}
                  </p>
                </fieldset>
              ) : null}

              {catalog?.source?.design === 'sample' ? (
                <fieldset className="c-analysis-template__fieldset c-analysis-template__missing">
                  <legend className="c-analysis-template__label">Cifras de precisión baja</legend>
                  <Choice
                    type="radio"
                    name="low-precision"
                    checked={page.lowPrecision === 'mark'}
                    onChange={() => page.setLowPrecision('mark')}
                  >
                    Marcarlas
                    <small>Se muestran con un asterisco.</small>
                  </Choice>
                  <Choice
                    type="radio"
                    name="low-precision"
                    checked={page.lowPrecision === 'omit'}
                    onChange={() => page.setLowPrecision('omit')}
                  >
                    Omitirlas
                    <small>La celda queda vacía y la tabla dice por qué. También al publicar.</small>
                  </Choice>
                </fieldset>
              ) : null}
            </div>
            {!result ? (
              <Button
                type="button"
                variant="primary"
                disabled={!page.request || page.running}
                onClick={page.calculate}
              >
                {page.running ? 'Calculando…' : 'Ver resultado'}
              </Button>
            ) : null}
            {!page.request ? (
              <p className="c-analysis-template__help" role="status">
                Revisa la selección de variables para ver el resultado.
              </p>
            ) : null}
            {page.running ? <p role="status">Calculando el análisis…</p> : null}
            {page.runError ? (
              <p className="c-analysis-template__error" role="alert">
                {page.runError}
              </p>
            ) : null}
          </section>
        ) : null}

        {result && breakdowns.view ? (
          <section
            className="c-analysis-template__step"
            aria-labelledby="step-result"
            aria-busy={page.running}
          >
            <h2 id="step-result" className="c-analysis-template__step-title">
              <span className="c-analysis-template__step-number">4</span> Resultado
              {page.running ? <span className="c-analysis-template__muted"> · actualizando…</span> : null}
            </h2>

            <div className="c-analysis-template__result-head">
              <p className="c-analysis-template__question">{result.texts.question}</p>
              <h3 className="c-analysis-template__result-title">{result.texts.title}</h3>
              {result.texts.subtitle ? (
                <p className="c-analysis-template__note">{result.texts.subtitle}</p>
              ) : null}
              {(combinations || gap) && result.texts.reading ? (
                <p className="c-analysis-template__note">{result.texts.reading}</p>
              ) : null}
              <p className="c-analysis-template__note">
                {baseInfo?.note ?? result.texts.note} Fuente: {result.source.title}.
              </p>
              {result.texts.missing && !missingDisabled ? (
                <p className="c-analysis-template__note">{result.texts.missing}</p>
              ) : null}
            </div>

            <div className="c-analysis-template__controls">
              <TemplateBreakdownControls
                dimensions={result.dimensions.breakdowns ?? []}
                selections={breakdowns.selections}
                fixed={breakdowns.fixed}
                onSelect={breakdowns.select}
              />
              {result.bases ? (
                <div className="c-analysis-template__control">
                  <span className="c-analysis-template__label">Base del porcentaje</span>
                  <div
                    className="c-analysis-template__segmented"
                    role="group"
                    aria-label="Base del porcentaje"
                  >
                    {result.bases.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        aria-pressed={base === b.id}
                        className={base === b.id ? 'is-selected' : undefined}
                        onClick={() => page.setBase(b.id)}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="c-analysis-template__control">
                <label className="c-analysis-template__label" htmlFor="result-chart">
                  Gráfica
                </label>
                <select
                  id="result-chart"
                  value={chart}
                  onChange={(e) => page.setChart(e.target.value as ChartType)}
                >
                  {[
                    { label: 'Recomendadas', charts: offered.recommended },
                    { label: 'Otras gráficas', charts: offered.others },
                  ].map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.charts.map((c) => (
                        <option key={c} value={c}>
                          {CHART_LABEL[c]}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              {mapped.length > 0 ? (
                <div className="c-analysis-template__control">
                  <label className="c-analysis-template__label" htmlFor="result-combination">
                    Combinación del mapa
                  </label>
                  <select
                    id="result-combination"
                    value={mapCombination(result, combination)}
                    onChange={(e) => setCombination(e.target.value)}
                  >
                    {mapped.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {!WITHOUT_ORDER.includes(chart) ? (
                <>
                  <div className="c-analysis-template__control">
                    <label className="c-analysis-template__label" htmlFor="result-sort">
                      Orden
                    </label>
                    <select
                      id="result-sort"
                      value={page.sort}
                      onChange={(e) => page.setSort(e.target.value as 'catalog' | 'value')}
                    >
                      <option value="catalog">Catálogo</option>
                      <option value="value">De mayor a menor</option>
                    </select>
                  </div>
                  {(result.dimensions.group || breakdowns.view.compared) && !againstTotal && chart !== 'mancuernas' && chart !== 'diferencia_margen' ? (
                    <Choice type="checkbox" checked={page.showReference} onChange={page.setShowReference}>
                      {result.value.reference ? `Referencia: ${result.value.reference.label.toLowerCase()}` : 'Referencia del total'}
                    </Choice>
                  ) : null}
                </>
              ) : null}
              {result.source.design === 'sample' ? (
                <Choice type="checkbox" checked={page.showInterval} onChange={page.setShowInterval}>
                  {isPackageChart(chart) || chart === 'barras_apiladas_100' ? 'Intervalo de confianza en la tabla' : 'Intervalo de confianza'}
                </Choice>
              ) : null}
            </div>

            {baseInfo ? <p className="c-analysis-template__help">{baseInfo.description}</p> : null}

            {visibleWarnings.length > 0 ? (
              <ul className="c-analysis-template__warnings" aria-label="Avisos">
                {visibleWarnings.map((w) => (
                  <li key={`${w.code}-${w.base ?? ''}`}>{w.message}</li>
                ))}
              </ul>
            ) : null}

            {lowPrecision ? <p className="c-analysis-template__low-precision">{lowPrecision}</p> : null}

            {chart !== 'tabla' ? (
              <TemplateBreakdownCharts
                result={result}
                selections={breakdowns.selections}
                view={breakdowns.view}
                options={{
                  chart,
                  base: chartBase,
                  showInterval: page.showInterval,
                  showReference: page.showReference,
                  sort: page.sort,
                  combination: mapCombination(result, combination),
                }}
              />
            ) : null}

            <div className="c-analysis-template__table-head">
              <h3 className="c-analysis-template__subtitle">Tabla de resultados</h3>
              <Button
                type="button"
                variant="secondary"
                icon="pictogram-file-download"
                onClick={() =>
                  downloadCsv(
                    resultCsvRows(result),
                    `${result.template.id}_${result.inputs.group ?? 'total'}.csv`,
                  )
                }
              >
                Descargar CSV
              </Button>
            </div>
            {result.value.kind === 'gap' ? (
              <TemplateGapTable
                result={breakdowns.view.result}
                comparedBreakdown={breakdowns.view.compared}
                showInterval={page.showInterval}
              />
            ) : (
              <TemplateResultTable
                result={breakdowns.view.result}
                base={result.bases ? base : 'own'}
                comparedBreakdown={breakdowns.view.compared}
                showInterval={page.showInterval}
              />
            )}
            <p className="c-analysis-template__help">
              Vista previa: este análisis no se guarda hasta que lo publiques.
            </p>
            {canEdit && page.request ? (
              <TemplatePublish
                key={JSON.stringify(page.request)}
                organizationId={organizationId}
                datasetId={datasetId}
                datasetHref={datasetHref}
                request={page.request}
                result={result}
                datasetPublic={dataset?.visibility === 'PUBLIC'}
              />
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
}
