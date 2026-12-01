import { useEffect, useRef, useState } from 'react';
import * as Plot from '@observablehq/plot';

export function PlotFigure({ options, labels = [] }: { options: Plot.PlotOptions; labels?: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    try {
      const figure = Plot.plot(options);
      for (const label of labels) {
        if (label.length <= 30) continue;
        const short = `${label.slice(0, 29)}…`;
        figure.querySelectorAll('text').forEach((node) => {
          if (node.textContent !== short) return;
          const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
          title.textContent = label;
          node.appendChild(title);
        });
      }
      ref.current?.replaceChildren(figure);
      return () => figure.remove();
    } catch {
      ref.current?.replaceChildren();
      setFailed(true);
    }
  }, [options, labels]);
  return (
    <>
      {failed ? <p role="alert">No se pudo dibujar la gráfica. Consulta la tabla de resultados.</p> : null}
      <div ref={ref} className="c-result-chart__figure" />
    </>
  );
}
