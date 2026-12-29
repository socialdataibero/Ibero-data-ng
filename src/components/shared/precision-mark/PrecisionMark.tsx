import type { Precision } from '../../../core/models/analysis-template.model';
import { precisionSymbol, type PrecisionSymbol } from '../../../core/utils/template-result';
import { Tooltip } from '../tooltip/Tooltip';
import './precision-mark.css';

/** Full, half or hollow circle, or a dash: levels are told apart by shape, never by color. */
export function PrecisionShape({ symbol }: { symbol: PrecisionSymbol }) {
  return (
    <svg className="c-precision-mark__shape" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {symbol === 'dash' ? (
        <line x1="3" x2="11" y1="7" y2="7" />
      ) : (
        <>
          <circle cx="7" cy="7" r="5.5" className={symbol === 'full' ? 'is-filled' : undefined} />
          {symbol === 'half' ? <path className="is-filled" d="M7,1.5 A5.5,5.5 0 0 0 7,12.5 Z" /> : null}
        </>
      )}
    </svg>
  );
}

/**
 * The precision of a figure as a symbol, with its detail in a tooltip (mouse or keyboard focus)
 * and as its name for screen readers.
 */
export function PrecisionMark({
  precision,
  detail,
  tabIndex = 0,
}: {
  precision: Precision;
  detail: string[];
  /** A long table leaves only one mark in the tab order (`moveBetweenMarks`). */
  tabIndex?: 0 | -1;
}) {
  return (
    <Tooltip
      describe={false}
      content={detail.map((line) => (
        <span className="c-precision-mark__line" key={line}>
          {line}
        </span>
      ))}
    >
      <span className="c-precision-mark" role="img" aria-label={detail.join('. ')} tabIndex={tabIndex}>
        <PrecisionShape symbol={precisionSymbol(precision)} />
      </span>
    </Tooltip>
  );
}
