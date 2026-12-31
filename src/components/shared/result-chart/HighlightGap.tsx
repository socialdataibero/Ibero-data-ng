import type { TemplateResult } from '../../../core/models/analysis-template.model';
import {
  emptyText,
  formatQuotient,
  formatSide,
  formatValue,
  percentDigits,
  precisionDetail,
  rowFigure,
  sideFigure,
  WITHIN_MARGIN,
} from '../../../core/utils/template-result';
import { PrecisionMark } from '../precision-mark/PrecisionMark';

/** The gap of the whole file as one figure, with the two it comes from below. */
export function HighlightGap({ result }: { result: TemplateResult }) {
  const digits = percentDigits(result.rows.map((r) => r.brecha?.diferencia ?? null));
  return (
    <div className="c-result-chart__numbers">
      {result.rows.map((row, i) => {
        const gap = row.brecha;
        if (!gap) return null;
        const figure = rowFigure(row, 'own');
        return (
          <div className="c-result-chart__number" key={i}>
            <span className={`c-result-chart__number-value${figure.value === null ? ' is-empty' : ''}`}>
              {figure.value === null ? emptyText(figure) : formatValue(figure.value, result, digits)}
            </span>
            <span className="c-result-chart__number-label">
              {gap.cociente === null
                ? figure.value === null
                  ? gap.motivo
                  : `Diferencia entre «${gap.a.nombre}» y «${gap.b.nombre}»`
                : `${formatQuotient(gap.cociente)} la cifra de «${gap.b.nombre}»`}
            </span>
            {[gap.a, gap.b].map((side, j) => (
              <span className="c-result-chart__number-detail" key={j}>
                {side.nombre}: {side.cifra === null ? emptyText(sideFigure(side)) : formatSide(side.cifra, result)}
                {side.precision === 'baja' && side.cifra !== null ? '*' : ''}{' '}
                <PrecisionMark precision={side.precision} detail={precisionDetail(sideFigure(side), side.casos)} />
              </span>
            ))}
            {gap.cabe_en_margen ? (
              <span className="c-result-chart__number-detail">
                {WITHIN_MARGIN}: no se puede afirmar que un grupo esté por encima del otro.
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
