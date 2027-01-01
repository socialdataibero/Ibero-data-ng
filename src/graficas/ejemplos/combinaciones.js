// Ejemplo de «Combinaciones de condiciones (UpSet)» con datos inventados, sólo para ver la gráfica.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {combinaciones} from "../formas/combinaciones.js";
import {globo} from "../globo.js";
import {P} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: las ocho combinaciones exactas de
  // tres carencias (excluyentes: suman 100).
  const CARENCIAS = ["Sin internet", "Hacinamiento", "Rezago educativo"];
  const filas = [
    {tiene: [], pct: 41.2},
    {tiene: ["Sin internet"], pct: 18.5},
    {tiene: ["Rezago educativo"], pct: 12.9},
    {tiene: ["Sin internet", "Rezago educativo"], pct: 11.4},
    {tiene: ["Hacinamiento"], pct: 5.6},
    {tiene: ["Sin internet", "Hacinamiento"], pct: 4.1},
    {tiene: ["Hacinamiento", "Rezago educativo"], pct: 2.3},
    {tiene: ["Sin internet", "Hacinamiento", "Rezago educativo"], pct: 4.0},
  ];
  const tiene = (d, c) => d.tiene.includes(c);
  const nombre = (d) => (d.tiene.length ? d.tiene.join(" + ") : "Ninguna de las tres");

  const g = globo({
    grupo: nombre,
    color: () => P.tonoTexto,
    valor: (d) => d.pct,
    formato: "pct",
  });

  display(combinaciones(filas, {
    ancho: width,
    condiciones: CARENCIAS, // orden fijo de las columnas de puntos
    tiene,
    valor: (d) => d.pct,
    nombre,
    tope: 50, // FIJO: largo máximo de las barras
    globo: g,
  }));

  return nodos;
}
