/** What the app itself uses of two libraries without types; the charts of `src/graficas/` are JavaScript. */
declare module 'd3' {
  export function nice(start: number, stop: number, count: number): [number, number];
}

declare module 'topojson-client' {
  export function feature(topology: unknown, layer: unknown): unknown;
}
