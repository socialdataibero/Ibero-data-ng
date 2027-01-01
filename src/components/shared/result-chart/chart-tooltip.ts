import type { Mark } from '../../../core/utils/template-charts';

const ESCAPED: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (text: string) => text.replace(/[&<>"]/g, (c) => ESCAPED[c]);

/**
 * A tooltip for the charts of `src/graficas/` (what its `globo()` gives them): the same card, with
 * the figure, interval and precision the server sent instead of computing them again.
 */
export function chartTooltip<T>(markOf: (datum: T) => Mark, colorOf: (datum: T) => string) {
  return {
    html(datum: T) {
      const mark = markOf(datum);
      const color = esc(colorOf(datum));
      return [
        `<span class="gt-grupo"><i class="gt-muestra" style="background:${color}"></i>${esc(mark.name)}</span>`,
        `<span class="gt-cifra">${esc(mark.text)}</span>`,
        ...mark.lines.map((line) => `<span class="gt-personas">${esc(line)}</span>`),
      ].join('');
    },
    /** The same as text, for the name a screen reader says. */
    renglones(datum: T) {
      const mark = markOf(datum);
      return {
        grupo: mark.name,
        cifra: mark.text,
        margen: '',
        personas: mark.lines.join(', '),
        aviso: '',
      };
    },
  };
}
