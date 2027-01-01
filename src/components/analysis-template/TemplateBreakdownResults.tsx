import { useId, useMemo } from 'react';
import type { BreakdownDimension, TemplateResult } from '../../core/models/analysis-template.model';
import type {
  BreakdownSelection,
  BreakdownSelections,
  breakdownView,
} from '../../core/utils/template-breakdowns';
import { comparedLayout, groupedByBreakdown } from '../../core/utils/template-charts';
import { ResultChart, type ResultChartOptions } from '../shared/result-chart/ResultChart';

export function TemplateBreakdownControls({
  dimensions,
  selections,
  fixed,
  onSelect,
}: {
  dimensions: BreakdownDimension[];
  selections: BreakdownSelections;
  /** The one the chart compares inside, so it cannot be changed. */
  fixed: string | null;
  onSelect: (column: string, selection: BreakdownSelection) => void;
}) {
  const id = useId();
  return dimensions.map((dimension, index) => {
    const selection = selections[dimension.column];
    const value =
      selection?.mode === 'category' ? `category:${selection.code}` : (selection?.mode ?? 'all');
    const fieldId = `${id}-${index}`;
    return (
      <div className="c-analysis-template__control" key={dimension.column}>
        <label className="c-analysis-template__label" htmlFor={fieldId}>
          {dimension.label}
        </label>
        <select
          id={fieldId}
          value={value}
          disabled={dimension.column === fixed}
          onChange={(event) => {
            const selected = event.target.value;
            onSelect(
              dimension.column,
              selected === 'all' || selected === 'compare'
                ? { mode: selected }
                : { mode: 'category', code: selected.slice('category:'.length) },
            );
          }}
        >
          <option value="all">Todos</option>
          {dimension.categories.map((category) => (
            <option key={category.code} value={`category:${category.code}`}>
              {category.label}
            </option>
          ))}
          <option value="compare">Comparar todas</option>
        </select>
      </div>
    );
  });
}

export function TemplateBreakdownCharts({
  result,
  selections,
  view,
  options,
}: {
  result: TemplateResult;
  selections: BreakdownSelections;
  view: ReturnType<typeof breakdownView>;
  options: ResultChartOptions;
}) {
  const { compared } = view;
  const layout = compared ? comparedLayout(result, options.chart, options.base) : 'inside';
  const shown = useMemo(
    () => (compared && layout === 'rows' ? groupedByBreakdown(result, selections, compared) : view.result),
    [result, selections, view, compared, layout],
  );
  if (layout !== 'panels') return <ResultChart result={shown} options={options} />;
  return (
    <div className="c-analysis-template__multiples">
      {view.panels.map((panel) => (
        <section className="c-analysis-template__multiple" key={panel.key}>
          <h3 className="c-analysis-template__subtitle">{panel.label}</h3>
          <ResultChart result={panel.result} options={{ ...options, scale: view.result }} />
        </section>
      ))}
    </div>
  );
}
