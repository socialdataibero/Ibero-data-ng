import type { KeyboardEvent } from 'react';
import type {
  Base,
  BreakdownDimension,
  Precision,
  TemplateResult,
} from '../../core/models/analysis-template.model';
import { breakdownLabel } from '../../core/utils/template-breakdowns';
import {
  countFigure,
  emptyText,
  formatCount,
  formatValue,
  groupLabel,
  intervalText,
  percentDigits,
  precisionDetail,
  precisionSymbol,
  rowFigure,
  rowCases,
  rowValue,
  seriesLabel,
  type Figure,
  type SingleBase,
} from '../../core/utils/template-result';
import { PrecisionMark, PrecisionShape } from '../shared/precision-mark/PrecisionMark';

const BASE_HEADING: Record<SingleBase, string> = {
  own: 'universo propio',
  total: 'población total',
};

export function FigureCell({
  figure,
  format,
  showInterval,
  showReason = false,
}: {
  figure: Figure;
  format: (value: number) => string;
  showInterval: boolean;
  /** Writes why it was omitted, where there is no precision mark next to it to say so. */
  showReason?: boolean;
}) {
  if (figure.value === null) {
    return (
      <span className="c-analysis-template__empty">
        {emptyText(figure)}
        {showReason && figure.precision === 'baja' && figure.motivo ? (
          <small className="c-analysis-template__interval">{figure.motivo}</small>
        ) : null}
      </span>
    );
  }
  const range = showInterval ? intervalText(figure, format) : null;
  return (
    <>
      {format(figure.value)}
      {figure.precision === 'baja' ? (
        <>
          <span aria-hidden="true">*</span>
          <span className="a11y-sr-only"> (precisión baja)</span>
        </>
      ) : null}
      {range ? <small className="c-analysis-template__interval">{range}</small> : null}
    </>
  );
}

/** The marks of a table are one stop of the Tab key; the up and down arrows move between them. */
export function moveBetweenMarks(event: KeyboardEvent<HTMLTableSectionElement>) {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const marks = [...event.currentTarget.querySelectorAll<HTMLElement>('.c-precision-mark')];
  const from = marks.indexOf(event.target as HTMLElement);
  const next = marks[from + (event.key === 'ArrowDown' ? 1 : -1)];
  if (from < 0 || !next) return;
  event.preventDefault();
  marks[from].tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
}

const LEGEND: { of: Precision[]; text: string }[] = [
  { of: ['alta'], text: 'Precisión alta: coeficiente de variación menor que 15%' },
  { of: ['moderada'], text: 'Moderada: de 15% a menos de 30%' },
  { of: ['baja'], text: '* Baja: 30% o más, o menos de 30 registros' },
  { of: ['sin error de muestreo'], text: 'Sin error de muestreo' },
  { of: ['no definida'], text: 'No definida: la cifra o su error es 0' },
  { of: ['diseño no declarado'], text: 'Sin diseño muestral declarado' },
];

/** What each symbol of the table means, only for those it has. */
export function PrecisionLegend({ present }: { present: Set<Precision | null> }) {
  const items = LEGEND.filter((item) => item.of.some((p) => present.has(p)));
  if (items.length === 0) return null;
  return (
    <ul className="c-analysis-template__precision-legend" aria-label="Símbolos de precisión">
      {items.map((item) => (
        <li key={item.text}>
          <PrecisionShape symbol={precisionSymbol(item.of[0])} />
          {item.text}
        </li>
      ))}
    </ul>
  );
}

/**
 * The result as a table (section 6.10): every row with its numerator, denominator, value,
 * precision and records, so no information is lost by the chart. Totals go last, in bold.
 */
export function TemplateResultTable({
  result,
  base,
  comparedBreakdown,
  showInterval = false,
}: {
  result: TemplateResult;
  base: Base;
  comparedBreakdown?: BreakdownDimension;
  /** Writes the 90% interval under each figure and each count. */
  showInterval?: boolean;
}) {
  const proportion = result.value.kind === 'proportion';
  const ratio = result.value.kind === 'ratio';
  const bases: SingleBase[] = !proportion ? ['own'] : base === 'both' ? ['own', 'total'] : [base];
  const digits = percentDigits(result.rows.flatMap((r) => bases.map((b) => rowValue(r, b))));
  const group = result.dimensions.group;
  // A single condition or category does not need its own column: it is in the title.
  const series =
    result.dimensions.series && new Set(result.rows.map((r) => seriesLabel(r, result))).size > 1
      ? result.dimensions.series
      : null;
  const people = result.source.unitPlural;
  const distribution = ['distribution', 'combinations'].includes(result.template.id);

  // A count can be of low precision when its percentage is not, and carries the same asterisk.
  const present = new Set<Precision | null>(
    result.rows.flatMap((r) => [
      ...bases.map((b) => rowFigure(r, b).precision),
      ...(r.precision_num === 'baja' ? (['baja'] as const) : []),
    ]),
  );

  return (
    <>
      <PrecisionLegend present={present} />
      <div
        className="c-analysis-template__table-wrap"
        role="region"
        aria-label="Tabla de resultados"
        tabIndex={0}
      >
        <table className="c-analysis-template__table">
          <caption className="c-analysis-template__help">{result.texts.title}</caption>
          <thead>
            <tr>
              {comparedBreakdown ? <th scope="col">{comparedBreakdown.label}</th> : null}
              {series ? <th scope="col">{series.label}</th> : null}
              <th scope="col">{group ? group.label : 'Lugar'}</th>
              {bases.map((b) => (
                <th scope="col" className="is-number" key={`v-${b}`}>
                  {proportion
                    ? `% ${bases.length > 1 || base === 'total' ? BASE_HEADING[b] : ''}`.trim()
                    : result.value.label}
                </th>
              ))}
              <th scope="col" className="is-number">
                {distribution ? people.charAt(0).toUpperCase() + people.slice(1) : proportion ? `Cumplen (${people})` : ratio ? `Numerador (${people})` : `Suma (${result.value.unit ?? 'valor'} × factor)`}
              </th>
              {bases.map((b) => (
                <th scope="col" className="is-number" key={`d-${b}`}>
                  {distribution ? 'Total del grupo' : proportion ? `Base: ${BASE_HEADING[b]}` : ratio ? `Denominador (${people})` : `Con dato (${people})`}
                </th>
              ))}
              {bases.map((b) => (
                <th scope="col" key={`p-${b}`}>
                  Precisión{bases.length > 1 ? `: ${BASE_HEADING[b]}` : ''}
                </th>
              ))}
              {bases.map((b) => (
                <th scope="col" className="is-number" key={`c-${b}`}>
                  Registros{bases.length > 1 ? `: ${BASE_HEADING[b]}` : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody onKeyDown={moveBetweenMarks}>
            {result.rows.map((row, i) => (
              <tr key={i} className={row.es_total ? 'is-total' : undefined}>
                {comparedBreakdown ? <td>{breakdownLabel(row, comparedBreakdown)}</td> : null}
                {series ? <td>{seriesLabel(row, result)}</td> : null}
                <td>{group ? groupLabel(row, result) : row.nombre}</td>
                {bases.map((b) => (
                  <td className="is-number" key={`v-${b}`}>
                    <FigureCell
                      figure={rowFigure(row, b)}
                      format={(v) => formatValue(v, result, digits)}
                      showInterval={showInterval}
                    />
                  </td>
                ))}
                <td className="is-number">
                  <FigureCell figure={countFigure(row)} format={formatCount} showInterval={showInterval} showReason />
                </td>
                {bases.map((b) => (
                  <td className="is-number" key={`d-${b}`}>
                    {formatCount(b === 'total' ? row.den_total : row.den)}
                  </td>
                ))}
                {bases.map((b, j) => {
                  const figure = rowFigure(row, b);
                  return (
                    <td key={`p-${b}`}>
                      {figure.precision ? (
                        <PrecisionMark
                          precision={figure.precision}
                          detail={precisionDetail(figure, rowCases(row, b))}
                          tabIndex={i === 0 && j === 0 ? 0 : -1}
                        />
                      ) : null}
                    </td>
                  );
                })}
                {bases.map((b) => (
                  <td className="is-number" key={`c-${b}`}>
                    {formatCount(rowCases(row, b))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {result.rows.length === 0 ? (
          <p role="status">No hay población con dato para esta selección.</p>
        ) : null}
      </div>
    </>
  );
}
