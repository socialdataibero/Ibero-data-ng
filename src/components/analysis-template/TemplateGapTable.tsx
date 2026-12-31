import type { BreakdownDimension, GapFigure, GapRow, TemplateResult } from '../../core/models/analysis-template.model';
import { breakdownLabel } from '../../core/utils/template-breakdowns';
import {
  emptyText,
  formatCount,
  formatQuotient,
  formatSide,
  formatValue,
  gapScale,
  groupLabel,
  intervalText,
  percentDigits,
  precisionDetail,
  rowFigure,
  sideFigure,
  WITHIN_MARGIN,
} from '../../core/utils/template-result';
import { PrecisionMark } from '../shared/precision-mark/PrecisionMark';
import { FigureCell, moveBetweenMarks, PrecisionLegend } from './TemplateResultTable';

/** What is said of a difference: its interval and whether 0 is in it, or why there is none. */
function Margin({ gap, result, digits }: { gap: GapRow; result: TemplateResult; digits: number }) {
  if (gap.diferencia === null) return <span className="c-analysis-template__empty">—</span>;
  if (gap.estado !== '') {
    return (
      <span className="c-analysis-template__empty">
        {gap.estado.charAt(0).toUpperCase() + gap.estado.slice(1)}
        {gap.motivo ? <small className="c-analysis-template__interval">{gap.motivo}</small> : null}
      </span>
    );
  }
  const plain = (v: number) =>
    (v * gapScale(result)).toLocaleString('es-MX', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return (
    <>
      {plain(gap.li_diferencia!)} a {plain(gap.ls_diferencia!)}
      {gap.cabe_en_margen ? <small className="c-analysis-template__interval">{WITHIN_MARGIN}</small> : null}
    </>
  );
}

/** A gap as a table: the two figures with their precision, their difference and its margin, and the quotient. */
export function TemplateGapTable({
  result,
  comparedBreakdown,
  showInterval,
}: {
  result: TemplateResult;
  comparedBreakdown?: BreakdownDimension;
  showInterval: boolean;
}) {
  const { group } = result.dimensions;
  const rows = result.rows.flatMap((row) => (row.brecha ? [{ row, gap: row.brecha }] : []));
  const reference = result.inputs.gap?.mode === 'reference';
  // The unit of a mean is said once, in the heading.
  const plainUnit = { value: { ...result.value, unit: null } };
  const sideUnit = result.value.of === 'mean' && result.value.unit ? ` (${result.value.unit})` : '';
  const digits = percentDigits(rows.map(({ gap }) => gap.diferencia));
  const sideDigits = percentDigits(rows.flatMap(({ gap }) => [gap.a.cifra, gap.b.cifra]));
  const present = new Set(rows.flatMap(({ gap }) => [gap.a.precision, gap.b.precision]));
  const names = [reference ? 'Cifra' : (rows[0]?.gap.a.nombre ?? 'A'), rows[0]?.gap.b.nombre ?? 'B'];

  const side = (figure: GapFigure, first: boolean) => {
    const shown = sideFigure(figure);
    return (
      <td className="is-number">
        <FigureCell figure={shown} format={(v) => formatSide(v, plainUnit, sideDigits)} showInterval={showInterval} />{' '}
        <PrecisionMark
          precision={figure.precision}
          detail={precisionDetail(shown, figure.casos)}
          tabIndex={first ? 0 : -1}
        />
      </td>
    );
  };

  return (
    <>
      <PrecisionLegend present={present} />
      <div className="c-analysis-template__table-wrap" role="region" aria-label="Tabla de resultados" tabIndex={0}>
        <table className="c-analysis-template__table">
          <caption className="c-analysis-template__help">{result.texts.title}</caption>
          <thead>
            <tr>
              {comparedBreakdown ? <th scope="col">{comparedBreakdown.label}</th> : null}
              <th scope="col">{group ? group.label : 'Lugar'}</th>
              {names.map((name, i) => (
                <th scope="col" className="is-number" key={i}>
                  {name}
                  {sideUnit}
                </th>
              ))}
              <th scope="col" className="is-number">
                Diferencia{result.value.unit ? ` (${result.value.unit})` : ''}
              </th>
              <th scope="col" className="is-number">Margen de la diferencia (90%)</th>
              <th scope="col" className="is-number">Veces</th>
              {names.map((name, i) => (
                <th scope="col" className="is-number" key={i}>
                  Registros{reference && i === 0 ? '' : `: ${name}`}
                </th>
              ))}
            </tr>
          </thead>
          <tbody onKeyDown={moveBetweenMarks}>
            {rows.map(({ row, gap }, i) => {
              const figure = rowFigure(row, 'own');
              const quotient = intervalText(
                { ...figure, lo: gap.li_cociente, hi: gap.ls_cociente },
                (v) => formatQuotient(v).replace(' veces', ''),
              );
              return (
                <tr key={i} className={row.es_total ? 'is-total' : undefined}>
                  {comparedBreakdown ? <td>{breakdownLabel(row, comparedBreakdown)}</td> : null}
                  <td>{group ? groupLabel(row, result) : row.nombre}</td>
                  {side(gap.a, i === 0)}
                  {side(gap.b, false)}
                  <td className="is-number">
                    {gap.diferencia === null ? (
                      <span className="c-analysis-template__empty">
                        {emptyText(figure)}
                        <small className="c-analysis-template__interval">{gap.motivo}</small>
                      </span>
                    ) : (
                      formatValue(gap.diferencia, plainUnit, digits)
                    )}
                  </td>
                  <td className="is-number">
                    <Margin gap={gap} result={result} digits={digits} />
                  </td>
                  <td className="is-number">
                    {formatQuotient(gap.cociente).replace(' veces', '')}
                    {showInterval && quotient ? (
                      <small className="c-analysis-template__interval">{quotient}</small>
                    ) : null}
                  </td>
                  <td className="is-number">{formatCount(gap.a.casos)}</td>
                  <td className="is-number">{formatCount(gap.b.casos)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 ? <p role="status">No hay población con dato para esta selección.</p> : null}
      </div>
    </>
  );
}
