import { useState } from 'react';
import { Grafica, type Dibujar } from '../shared/grafica/Grafica';
import './chart-gallery.css';

/**
 * Only in development (`routes.tsx`): the charts of `src/graficas/` inside the platform, with the
 * made-up data of their examples, to check them with its font, its theme and several widths.
 */

const EXAMPLES = import.meta.glob<{ default: (width: number) => Promise<Node[]> }>(
  '../../graficas/ejemplos/*.js',
);

const CHARTS: [id: string, name: string][] = [
  ['tabla', 'Tabla con precisión'],
  ['cifra', 'Cifra destacada'],
  ['barras-ordenadas', 'Barras ordenadas'],
  ['paletas', 'Paletas (lollipop)'],
  ['puntos-intervalo', 'Puntos con intervalo'],
  ['barras-apiladas-100', 'Barras apiladas al 100%'],
  ['mancuernas', 'Mancuernas (dumbbell)'],
  ['coropleta', 'Mapa por color (coropleta)'],
  ['combinaciones', 'Combinaciones de condiciones (UpSet)'],
  ['diferencia-margen', 'Diferencia con su margen de error'],
  ['piramide', 'Pirámide de población'],
];

const drawExample =
  (id: string): Dibujar =>
  async (width) => {
    const { default: example } = await EXAMPLES[`../../graficas/ejemplos/${id}.js`]();
    const nodes = document.createDocumentFragment();
    nodes.append(...(await example(width)));
    return nodes;
  };

const SECTIONS: { id: string; name: string; draw: Dibujar }[] = [
  ...CHARTS.map(([id, name]) => ({ id, name, draw: drawExample(id) })),
  {
    id: 'con-error',
    name: 'Una gráfica que falla',
    draw: () => {
      throw new Error('Error a propósito, para ver el mensaje.');
    },
  },
];

const WIDTHS = { completo: undefined, mediano: 720, telefono: 343 };

export function ChartGallery() {
  const [width, setWidth] = useState<keyof typeof WIDTHS>('completo');

  return (
    <main id="main-content" className="chart-gallery">
      <h1>Gráficas de la plataforma</h1>
      <p>Página de prueba, sólo en desarrollo. Todos los datos son inventados.</p>
      <label className="chart-gallery__width">
        Ancho
        <select value={width} onChange={(e) => setWidth(e.target.value as keyof typeof WIDTHS)}>
          <option value="completo">Completo</option>
          <option value="mediano">Mediano (720 px)</option>
          <option value="telefono">Teléfono (343 px)</option>
        </select>
      </label>
      <div style={{ maxWidth: WIDTHS[width] }}>
        {SECTIONS.map(({ id, name, draw }) => (
          <section key={id} id={id} className="chart-gallery__section">
            <h2>{name}</h2>
            <Grafica dibujar={draw} />
          </section>
        ))}
      </div>
    </main>
  );
}
