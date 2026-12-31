import type { TemplateResult } from '../../../core/models/analysis-template.model';
import {
  basisText,
  formatValue,
  percentDigits,
  precisionDetail,
  emptyText,
  rowCases,
  rowFigure,
  rowValue,
  seriesLabel,
  type SingleBase,
} from '../../../core/utils/template-result';
import { HighlightGap } from './HighlightGap';
import { PrecisionMark } from '../precision-mark/PrecisionMark';

const BASE_LABEL: Record<SingleBase, string> = { own: 'Universo propio', total: 'Población total' };

export function HighlightNumbers({ result, bases }: { result: TemplateResult; bases: SingleBase[] }) {
  if (result.value.kind === 'gap') return <HighlightGap result={result} />;
  const totals = result.rows.filter((r) => r.es_total);
  const digits = percentDigits(totals.flatMap((r) => bases.map((base) => rowValue(r, base))));
  return (
    <div className="c-result-chart__numbers">
      {totals.flatMap((row, i) =>
        bases.map((base) => {
          const figure = rowFigure(row, base);
          const { value, precision } = figure;
          return (
            <div className="c-result-chart__number" key={`${i}-${base}`}>
              {bases.length > 1 ? (
                <span className="c-result-chart__number-label">{BASE_LABEL[base]}</span>
              ) : null}
              <span className={`c-result-chart__number-value${value === null ? ' is-empty' : ''}`}>
                {value === null ? emptyText(figure) : formatValue(value, result, digits)}
                {precision === 'baja' && value !== null ? '*' : ''}{' '}
                {precision ? (
                  <PrecisionMark precision={precision} detail={precisionDetail(figure, rowCases(row, base))} />
                ) : null}
              </span>
              <span className="c-result-chart__number-label">
                {result.texts.reading && value !== null
                  ? result.texts.reading.replace('{razon} ', '')
                  : (seriesLabel(row, result) ?? row.indicador)}
              </span>
              <span className="c-result-chart__number-detail">
                {basisText(row, result, base)}
              </span>
            </div>
          );
        }),
      )}
    </div>
  );
}
