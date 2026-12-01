import { useEffect, useState } from 'react';
import { Button } from 'sectei-library';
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
  const [columns, setColumns] = useState<VariableQuality[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void analysisTemplatesService
      .quality(organizationId, datasetId, resourceId, edition, controller.signal)
      .then((answer) => {
        if (!controller.signal.aborted) setColumns(answer.columns);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [organizationId, datasetId, resourceId, edition, attempt]);

  const labels = new Map<string, string>();
  for (const input of template.inputs) {
    for (const option of input.options) {
      const name = option.origin ?? option.column;
      if (!labels.has(name) || name === option.column) labels.set(name, option.label);
    }
  }
  const rows = (columns ?? []).flatMap((quality) => {
    const label = labels.get(quality.column);
    return label === undefined ? [] : [{ name: quality.column, label, quality }];
  });
  const chosen = rows.filter(({ name }) => selected.includes(name));
  const other = rows.filter(({ name }) => !selected.includes(name));
  const unavailable = rows.some(
    ({ quality }) => quality.unspecified === null || quality.notApplicable === null,
  );

  return (
    <section className="c-analysis-template__quality" aria-labelledby="variable-quality">
      <h3 id="variable-quality" className="c-analysis-template__subtitle">
        Calidad de las variables
      </h3>
      {failed ? (
        <>
          <p className="c-analysis-template__error" role="status">
            No se pudo consultar la calidad de las variables.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setFailed(false);
              setAttempt((value) => value + 1);
            }}
          >
            Reintentar
          </Button>
        </>
      ) : columns === null ? (
        <p className="c-analysis-template__help" role="status">
          Calculando los conteos…
        </p>
      ) : rows.length === 0 ? (
        <p className="c-analysis-template__help">
          No hay conteos para las variables de esta plantilla.
        </p>
      ) : (
        <>
          <p className="c-analysis-template__help">Conteos de registros sin ponderar.</p>
          {chosen.length > 0 ? <QualityTable rows={chosen} /> : null}
          {chosen.length === 0 ? (
            <QualityTable rows={other} />
          ) : other.length > 0 ? (
            <details>
              <summary>Ver calidad de las demás variables</summary>
              <QualityTable rows={other} />
            </details>
          ) : null}
          {unavailable ? (
            <p className="c-analysis-template__help">
              Este archivo no permite distinguir algunos códigos sin respuesta de las celdas vacías.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
