// Ejemplo de «Mancuernas (dumbbell)» con datos inventados, sólo para ver la gráfica.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {dumbbell} from "../formas/index.js";
import {globo} from "../globo.js";
import {sexos} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: porcentaje de mujeres y de hombres.
  const filas = [
    {entidad: "Oaxaca", mujeres: 42.1, hombres: 37.0},
    {entidad: "Jalisco", mujeres: 30.4, hombres: 28.9},
    {entidad: "Sonora", mujeres: 25.2, hombres: 27.8},
    {entidad: "Yucatán", mujeres: 35.6, hombres: 31.1},
  ];

  const color = sexos(); // mujeres y hombres llevan su par propio (P.sexo)
  const g = globo({
    marca: (d) => d.entidad,
    grupo: (d) => (d.lado === "a" ? "Mujeres" : "Hombres"),
    color: (d) => color(d.lado === "a" ? "Mujeres" : "Hombres"),
    valor: (d) => d.v,
    formato: "pct",
  });

  display(dumbbell(filas, {
    ancho: width,
    etiqueta: (d) => d.entidad,
    a: (d) => d.mujeres,
    b: (d) => d.hombres,
    nombreA: "Mujeres",
    nombreB: "Hombres",
    colorA: color("Mujeres"),
    colorB: color("Hombres"),
    rotuloX: "Porcentaje",
    globo: g,
  }));

  return nodos;
}
