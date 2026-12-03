import { max, sum } from 'd3-array';
import { scaleBand, scaleLinear, type ScaleBand, type ScaleLinear } from 'd3-scale';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChartVariable } from '../../../../core/utils/portal-charts';

export const DEFAULT_HEIGHT = 280;

const DEFAULT_MARGINS = { top: 20, bottom: 24, right: 8, left: 36 };

export interface ChartMargins {
  top: number;
  bottom: number;
  right: number;
  left: number;
}

export interface ChartScales {
  bandScale: ScaleBand<string>;
  linearScale: ScaleLinear<number, number>;
  subBandScale: ScaleBand<string>;
}

interface CreateScalesOptions {
  data: Record<string, unknown>[];
  variables: ChartVariable[];
  indexName: string;
  layout: 'stacked' | 'grouped';
  padding: number;
  groupPadding: number;
  visWidth: number;
  visHeight: number;
  domainY?: [number, number];
}

function createScales({
  data,
  variables,
  indexName,
  layout,
  padding,
  groupPadding,
  visWidth,
  visHeight,
  domainY,
}: CreateScalesOptions): ChartScales | null {
  if (!data.length || !variables.length || !indexName || visWidth <= 0) {
    return null;
  }

  const bandScale = scaleBand<string>()
    .domain(data.map((d) => String(d[indexName])))
    .range([0, visWidth])
    .padding(padding);

  const maxY =
    layout === 'stacked'
      ? max(data, (d) => sum(variables, (v) => Number(d[v.id]) || 0))
      : max(data, (d) => max(variables, (v) => Number(d[v.id]) || 0));

  const domain = domainY ?? (maxY === 0 || maxY == null ? [0, 1] : [0, maxY]);

  const linearScale = scaleLinear().domain(domain).range([visHeight, 0]);
  if (!domainY) linearScale.nice();

  const subBandScale = scaleBand<string>()
    .domain(variables.map((v) => v.id))
    .range([0, bandScale.bandwidth()])
    .padding(groupPadding);

  return { bandScale, linearScale, subBandScale };
}

export interface UsePortalChartOptions {
  data: Record<string, unknown>[];
  variables: ChartVariable[];
  indexName: string;
  layout: 'stacked' | 'grouped';
  titleAxisX?: string;
  titleAxisY?: string;
  height: number;
  width?: number;
  margins?: Partial<ChartMargins>;
  padding: number;
  groupPadding: number;
  domainY?: [number, number];
  idProp?: string;
  labelAngleAxisX?: number;
}

/** Approximate width of one 12 px axis label character, to decide before painting whether labels fit. */
const LABEL_CHAR_WIDTH = 6.5;
/** Longest rotated label kept whole; longer ones are shortened by the axis with the full text as a tooltip. */
export const MAX_ROTATED_LABEL = 120;

/**
 * Horizontal category labels that do not fit their slot (typically municipalities on a phone) become vertical, and the
 * chart grows by the room they need, so readers see the names instead of a row of "…".
 */
function xLabelLayout(labels: string[], plotWidth: number, angle: number) {
  if (angle !== 0 || labels.length === 0 || plotWidth <= 0) return { angle, extraBottom: 0 };
  const longest = Math.max(...labels.map((label) => label.length)) * LABEL_CHAR_WIDTH;
  if (longest <= plotWidth / labels.length - 8) return { angle, extraBottom: 0 };
  return { angle: -90, extraBottom: Math.min(longest, MAX_ROTATED_LABEL) };
}

export function usePortalChart({
  data,
  variables,
  indexName,
  layout,
  titleAxisX,
  titleAxisY,
  height,
  width: fixedWidth,
  margins: marginsProp,
  padding,
  groupPadding,
  domainY,
  idProp,
  labelAngleAxisX = 0,
}: UsePortalChartOptions) {
  const autoId = useId().replace(/:/g, '');
  const id = idProp || `chart-${autoId}`;
  const margins: ChartMargins = {
    ...DEFAULT_MARGINS,
    bottom: DEFAULT_MARGINS.bottom + (titleAxisX ? 20 : 0),
    left: DEFAULT_MARGINS.left + (titleAxisY ? 22 : 0),
    ...marginsProp,
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;

    const measure = () => setContainerWidth(node.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const svgWidth = fixedWidth ?? Math.max(0, containerWidth);
  const xLabels = useMemo(
    () =>
      xLabelLayout(
        data.map((row) => String(row[indexName] ?? '')),
        svgWidth - margins.left - margins.right,
        labelAngleAxisX,
      ),
    [data, indexName, svgWidth, margins.left, margins.right, labelAngleAxisX],
  );
  margins.bottom += xLabels.extraBottom;
  const svgHeight = height + xLabels.extraBottom;
  const visWidth = Math.max(0, svgWidth - margins.left - margins.right);
  const visHeight = Math.max(0, svgHeight - margins.top - margins.bottom);

  const scales = useMemo(
    () =>
      createScales({
        data,
        variables,
        indexName,
        layout,
        padding,
        groupPadding,
        visWidth,
        visHeight,
        domainY,
      }),
    [data, variables, indexName, layout, padding, groupPadding, visWidth, visHeight, domainY],
  );

  const cx = margins.left + visWidth / 2;
  const cy = margins.top + visHeight / 2;

  return {
    id,
    margins,
    containerRef,
    svgWidth,
    svgHeight,
    visWidth,
    visHeight,
    scales,
    cx,
    cy,
    labelAngleAxisX: xLabels.angle,
  };
}
