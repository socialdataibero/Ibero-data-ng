// Ejemplo de «Barras ordenadas» con datos inventados, sólo para ver la gráfica.
// Usa también la hoja estilos/graficas-comparacion.css.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {ranking} from "../formas/ranking.js";
import {globo} from "../globo.js";
import {P} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: una fila por entidad.
  const filas = [
    {entidad: "Ciudad de México", pct: 78.4},
    {entidad: "Nuevo León", pct: 74.1},
    {entidad: "Jalisco", pct: 66.0},
    {entidad: "Puebla", pct: 51.3},
    {entidad: "Oaxaca", pct: 38.7},
    {entidad: "Chiapas", pct: 31.2},
  ];
  const destacada = "Jalisco";

  const g = globo({
    grupo: (d) => d.entidad,
    color: (d) => (d.entidad === destacada ? P.tonoTexto : P.tinta2),
    valor: (d) => d.pct,
    formato: "pct",
  });

  display(ranking(filas, {
    ancho: Math.min(width, 980),
    etiqueta: (d) => d.entidad,
    valor: (d) => d.pct,
    destacar: destacada,
    dominioX: [0, 100],
    referencia: {valor: 56.4, texto: "Todo el país: 56.4%"},
    rotuloX: "Porcentaje de hogares",
    globo: g,
  }));

  return nodos;
}
