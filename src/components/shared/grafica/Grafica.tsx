import { useEffect, useRef, useState } from 'react';
import { ocultarGlobo, soltarGlobo } from '../../../graficas/globo.js';
import { alCambiarModo } from '../../../graficas/paleta.js';
import '../../../graficas/estilos/tokens.css';
import '../../../graficas/estilos/base.css';
import '../../../graficas/estilos/graficas-comparacion.css';
import '../../../graficas/estilos/graficas-composicion.css';
import '../../../graficas/estilos/graficas-densidad.css';
import '../../../graficas/estilos/graficas-diagramas.css';
import '../../../graficas/estilos/graficas-flujo.css';
import '../../../graficas/estilos/graficas-territorio.css';
import './grafica.css';

/** Draws a chart for a width in pixels. With a promise, its module can be loaded when it is used. */
export type Dibujar = (ancho: number) => Node | Promise<Node>;

/**
 * Mounts any chart of `src/graficas/`: functions that return a node already drawn and keep no state,
 * so they are called again when the width, the theme or the data change. `dibujar` needs a stable
 * identity (`useCallback`), or the chart is drawn again on every render.
 */
export function Grafica({ dibujar }: { dibujar: Dibujar }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    let width = 0;
    let turn = 0;

    const draw = async () => {
      const mine = ++turn;
      let node: Node | null = null;
      try {
        node = await dibujar(width);
      } catch (error) {
        console.error('Grafica:', error);
      }
      // Another width, theme or data asked for a newer drawing while this one was loading.
      if (mine !== turn) return;
      box.replaceChildren(...(node ? [node] : []));
      setFailed(node === null);
    };

    const observer = new ResizeObserver(([entry]) => {
      const next = Math.floor(entry.contentRect.width);
      // The width is 0 inside something closed or hidden.
      if (next === 0 || next === width) return;
      width = next;
      void draw();
    });
    observer.observe(box);
    const stopListening = alCambiarModo(() => {
      if (width > 0) void draw();
    });

    return () => {
      turn++;
      observer.disconnect();
      stopListening();
      // The tooltip hangs from <body>: without this it would outlive its chart.
      ocultarGlobo();
      soltarGlobo();
    };
  }, [dibujar]);

  return (
    <>
      {failed ? (
        <p role="alert">No se pudo dibujar la gráfica. Consulta la tabla de resultados.</p>
      ) : null}
      <div ref={ref} className="c-grafica" />
    </>
  );
}
