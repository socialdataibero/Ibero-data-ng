import { useMemo, useState } from 'react';
import type { Base, ChartType, TemplateResult } from '../../core/models/analysis-template.model';
import {
  breakdownView,
  selectBreakdown,
  type BreakdownSelection,
  type BreakdownSelections,
} from '../../core/utils/template-breakdowns';
import { chartSelections } from '../../core/utils/template-charts';

const NONE: BreakdownSelections = {};

/** Local display choices are deliberately separate from the server request. */
export function useTemplateBreakdowns(result: TemplateResult | null, chart: ChartType, base: Base) {
  const signature = JSON.stringify(result?.dimensions.breakdowns ?? []);
  const [state, setState] = useState<{ signature: string; selections: BreakdownSelections }>({
    signature,
    selections: NONE,
  });
  // Reset before rendering changed dimensions, including labels and category order.
  if (state.signature !== signature) setState({ signature, selections: NONE });
  const chosen = state.signature === signature ? state.selections : NONE;
  const shown = useMemo(
    () => (result ? chartSelections(result, chosen, chart, base) : { selections: chosen, fixed: null }),
    [result, chosen, chart, base],
  );
  const view = useMemo(() => (result ? breakdownView(result, shown.selections) : null), [result, shown]);
  const select = (column: string, selection: BreakdownSelection) =>
    setState({
      signature,
      // The one the chart needs is not a choice: it goes back as it was with another chart.
      selections: selectBreakdown(shown.fixed ? chosen : shown.selections, column, selection),
    });
  return { selections: shown.selections, fixed: shown.fixed, select, view };
}
