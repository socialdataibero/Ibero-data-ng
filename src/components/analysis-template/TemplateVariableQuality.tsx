import { useEffect, useState } from 'react';
import { Button } from 'sectei-library';
import { conditionVariables } from '../../core/utils/template-conditions';
import type { TemplateListing, VariableQuality } from '../../core/models/analysis-template.model';
import { analysisTemplatesService } from '../../core/services/analysis-templates.service';

const number = new Intl.NumberFormat('es-MX');
const indicators = [
  { key: 'valid', label: 'Válidos' },
  { key: 'unspecified', label: 'No especificados' },
  { key: 'notApplicable', label: 'No aplica' },
] as const;

function QualityTable({
  rows,
}: {
  rows: { name: string; label: string; quality: VariableQuality }[];
}) {
  const format = (value: number | null) =>
    value === null ? <span aria-label="Dato no disponible">—</span> : number.format(value);

  return (
    <table
      role="table"
      className="c-analysis-template__quality-table"
      aria-label="Conteos por variable"
    >
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col">Variable</th>
          {indicators.map(({ key, label }) => (
            <th key={key} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(({ name, label, quality }) => (
          <tr key={name} role="row">
            <th scope="row" role="rowheader">
              {name !== label ? <small>{name}</small> : null}
              {label}
            </th>
            {indicators.map(({ key, label: indicator }) => (
              <td key={key} role="cell">
                <span className="c-analysis-template__quality-indicator" aria-hidden="true">
                  {indicator}
                </span>
                {format(quality[key])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TemplateVariableQuality({
  organizationId,
  datasetId,
  resourceId,
  edition,
  template,
  selected,
}: {
  organizationId: string;
  datasetId: string;
  resourceId: string;
  edition: string | null;
  template: TemplateListing;
  selected: string[];
}) {
  const [counts, setCounts] = useState<ReadonlyMap<string, VariableQuality>>(new Map());
  const [showOthers, setShowOthers] = useState(false);
  // What failed, so that choosing something else tries again by itself.
  const [failed, setFailed] = useState('');

  const labels = new Map<string, string>();
  for (const input of template.inputs) {
    for (const option of input.options) {
      const name = option.origin ?? option.column;
      if (!labels.has(name) || name === option.column) labels.set(name, option.label);
    }
  }
  for (const variable of conditionVariables(template)) {
    if (!labels.has(variable.column)) labels.set(variable.column, variable.label);
  }
  const names = [...labels.keys()];
  const chosen = names.filter((name) => selected.includes(name));
  const others = names.filter((name) => !selected.includes(name));

  // Each count reads the whole file: only the variables in view that are still missing.
  const pending = JSON.stringify(
    (showOthers ? names : chosen).filter((name) => !counts.has(name)).sort(),
  );
  const hasFailed = failed === pending;
  useEffect(() => {
    const columns = JSON.parse(pending) as string[];
    if (columns.length === 0 || hasFailed) return;
    const controller = new AbortController();
    void analysisTemplatesService
      .quality(organizationId, datasetId, resourceId, edition, columns, controller.signal)
      .then((answer) => {
        if (controller.signal.aborted) return;
        setCounts((known) => new Map([...known, ...answer.columns.map((c) => [c.column, c] as const)]));
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(pending);
      });
    return () => controller.abort();
  }, [organizationId, datasetId, resourceId, edition, pending, hasFailed]);

  const rowsOf = (list: string[]) =>
    list.flatMap((name) => {
      const quality = counts.get(name);
      return quality ? [{ name, label: labels.get(name) ?? name, quality }] : [];
    });
  const chosenRows = rowsOf(chosen);
  const otherRows = showOthers ? rowsOf(others) : [];
  const unavailable = [...chosenRows, ...otherRows].some(
    ({ quality }) => quality.unspecified === null || quality.notApplicable === null,
  );
  const status = hasFailed ? (
    <>
      <p className="c-analysis-template__error" role="status">
        No se pudo consultar la calidad de las variables.
      </p>
      <Button type="button" variant="secondary" onClick={() => setFailed('')}>
        Reintentar
      </Button>
    </>
  ) : (
    <p className="c-analysis-template__help" role="status">
      Calculando los conteos…
    </p>
  );

  return (
    <section className="c-analysis-template__quality" aria-labelledby="variable-quality">
      <h3 id="variable-quality" className="c-analysis-template__subtitle">
        Calidad de las variables
      </h3>
      <p className="c-analysis-template__help">
        {chosen.length === 0
          ? 'Elige una variable para ver cuántos registros tienen respuesta.'
          : 'Conteos de registros sin ponderar.'}
      </p>
      {chosenRows.length > 0 ? <QualityTable rows={chosenRows} /> : null}
      {chosenRows.length < chosen.length ? status : null}
      {others.length > 0 ? (
        <details onToggle={(e) => setShowOthers(e.currentTarget.open)}>
          <summary>
            {chosen.length === 0
              ? 'Ver calidad de todas las variables'
              : 'Ver calidad de las demás variables'}
          </summary>
          {otherRows.length > 0 ? <QualityTable rows={otherRows} /> : null}
          {otherRows.length < others.length && chosenRows.length === chosen.length ? status : null}
        </details>
      ) : null}
      {unavailable ? (
        <p className="c-analysis-template__help">
          Este archivo no permite distinguir algunos códigos sin respuesta de las celdas vacías.
        </p>
      ) : null}
    </section>
  );
}
