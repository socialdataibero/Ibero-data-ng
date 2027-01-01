/** The borders as GeoJSON, each state with its two digits. */
export interface StateBorders {
  features: StateBorder[];
}
export interface StateBorder {
  properties: { cve_ent: string };
}

const FILES = import.meta.glob<string>('../../../graficas/geometrias/*/entidades.topojson', {
  query: '?url',
  import: 'default',
  eager: true,
});
const loaded = new Map<number, Promise<StateBorders>>();

async function load(year: number): Promise<StateBorders> {
  const url = FILES[`../../../graficas/geometrias/${year}/entidades.topojson`];
  if (!url) throw new Error(`No state borders for ${year}.`);
  const [{ feature }, response] = await Promise.all([import('topojson-client'), fetch(url)]);
  if (!response.ok) throw new Error(`State borders for ${year}: HTTP ${response.status}.`);
  const topology = await response.json();
  const [layer] = Object.values(topology.objects);
  return feature(topology, layer) as StateBorders;
}

/**
 * The official borders of the states in an edition, downloaded the first time a map needs them.
 * The years that exist are the ones the server offers a map for (`MAP_YEARS`).
 */
export function stateBorders(year: number): Promise<StateBorders> {
  const borders = loaded.get(year) ?? load(year);
  loaded.set(year, borders);
  // A failed download is tried again the next time.
  borders.catch(() => loaded.delete(year));
  return borders;
}
