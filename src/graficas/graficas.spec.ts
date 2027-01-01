import { describe, expect, it } from 'vitest';
import * as formas from './formas/index.js';
import { cambioRelativo, NIVEL, pct, pctMarca, pocoPrecisa, Z } from './formato.js';
import { feature } from 'topojson-client';
import { ENTIDADES, nombreEntidad } from './geografia.js';

const sources = import.meta.glob<string>(['./*.js', './formas/*.js'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('the charts of src/graficas', () => {
  it('load with the libraries of the platform', () => {
    const names = [
      'tablaPrecision',
      'cifra',
      'ranking',
      'lollipop',
      'puntosIntervalo',
      'barrasApiladas',
      'dumbbell',
      'coropleta',
      'combinaciones',
      'diferenciaMargen',
      'piramide',
    ];
    for (const name of names)
      expect(typeof (formas as Record<string, unknown>)[name], name).toBe('function');
  });

  it('use the same interval and precision rules as the server', () => {
    expect(Z).toBe(1.645);
    expect(pocoPrecisa({ valor: 10, ee: 2.99, casos: 30 })).toBe(false);
    expect(pocoPrecisa({ valor: 10, ee: 3, casos: 30 })).toBe(true);
    expect(pocoPrecisa({ valor: 10, ee: 1, casos: 29 })).toBe(true);
  });

  it('know the 32 states', () => {
    expect(ENTIDADES).toHaveLength(32);
    expect(nombreEntidad('1')).toBe('Aguascalientes');
  });
});

// Our own change to the modules (README.md): a new version of them would bring the space back.
describe('percentages are written as in the rest of the platform', () => {
  it('without a space', () => {
    expect([pct(12.34), pct(0.0004), pctMarca(40), cambioRelativo(12.4), NIVEL]).toEqual([
      '12.3%',
      'menos de 0.001%',
      '40%',
      '+12.4%',
      '90%',
    ]);
  });

  it('also where a chart writes the sign itself', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(90);
    const withSpace = Object.entries(sources).flatMap(([file, code]) =>
      code
        .split('\n')
        .filter((line) => !/^\s*\/\//.test(line) && /[}\d](?: |&nbsp;)%/.test(line))
        .map(() => file),
    );
    expect(withSpace).toEqual([]);
  });
});

// Also ours (README.md): without these options the charts would compute the interval themselves.
it('the templates can give a chart the interval and the order of the server', () => {
  for (const [file, options] of Object.entries({
    'puntos-intervalo': ['intervalo = null', 'orden = null'],
    'diferencia-margen': ['intervalo = null', 'lado = null', 'orden = null', 'formato ='],
  }))
    for (const option of options)
      expect(sources[`./formas/${file}.js`], `${file}: ${option}`).toContain(option);
});

it('the legend of the map leaves room for its margins, also on a phone', () => {
  expect(sources['./formas/coropleta.js']).toContain('ancho - 60');
});

it('each edition with borders has the 32 states, by the code the results use', () => {
  const files = import.meta.glob<string>('./geometrias/*/entidades.topojson', {
    query: '?raw',
    import: 'default',
    eager: true,
  });
  // The same years as `MAP_YEARS` in the server.
  expect(Object.keys(files).map((f) => f.split('/')[2])).toEqual(['2010', '2020']);
  for (const [file, text] of Object.entries(files)) {
    const topology = JSON.parse(text);
    const [layer] = Object.values(topology.objects);
    const { features } = feature(topology, layer) as {
      features: { properties: { cve_ent: string } }[];
    };
    expect(features.map((f) => f.properties.cve_ent).sort(), file).toEqual(
      ENTIDADES.map((e: { cve: string }) => e.cve).sort(),
    );
  }
});
