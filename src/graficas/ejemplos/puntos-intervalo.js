// Ejemplo de «Puntos con intervalo» con datos inventados, sólo para ver la gráfica.
// Usa también la hoja estilos/graficas-comparacion.css.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {puntosIntervalo} from "../formas/puntos-intervalo.js";
import {globo} from "../globo.js";
import {P} from "../paleta.js";
import {pocoPrecisa} from "../formato.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: porcentaje (pct) y su error
  // estándar en puntos (ee), una fila por entidad.
  const filas = [
    {entidad: "Ciudad de México", pct: 48.5, ee: 1.6, casos: 1400},
    {entidad: "Nuevo León", pct: 41.0, ee: 2.0, casos: 1100},
    {entidad: "Jalisco", pct: 36.1, ee: 2.2, casos: 900},
    {entidad: "Oaxaca", pct: 27.4, ee: 4.9, casos: 310},
    {entidad: "Chiapas", pct: 22.8, ee: 7.5, casos: 120},
  ];

  const g = globo({
    grupo: (d) => d.entidad,
    color: () => P.tonoTexto,
    valor: (d) => d.pct,
    formato: "pct",
    precision: (d) => ({valor: d.pct, ee: d.ee, casos: d.casos}),
  });

  display(puntosIntervalo(filas, {
    ancho: Math.min(width, 980),
    etiqueta: (d) => d.entidad,
    valor: (d) => d.pct,
    ee: (d) => d.ee,
    incierta: (d) => pocoPrecisa({valor: d.pct, ee: d.ee, casos: d.casos}), // punto hueco
    dominioX: [0, 100], // FIJO
    referencia: {valor: 34.2, texto: "Todo el país: 34.2%"},
    rotuloX: "Porcentaje que asiste",
    globo: g,
  }));

  return nodos;
}
