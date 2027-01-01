// Ejemplo de «Pirámide de población» con datos inventados, sólo para ver la gráfica.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {piramide} from "../formas/index.js";
import {globo} from "../globo.js";
import {sexos} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: parte de quienes cumplen la
  // condición que tiene cada edad y sexo. Las diez partes suman 100.
  const EDADES = ["0 a 14", "15 a 29", "30 a 44", "45 a 59", "60 y más"]; // de abajo a arriba
  const filas = [
    {edad: "0 a 14", sexo: "Hombres", parte: 12.1}, {edad: "0 a 14", sexo: "Mujeres", parte: 11.6},
    {edad: "15 a 29", sexo: "Hombres", parte: 10.8}, {edad: "15 a 29", sexo: "Mujeres", parte: 11.9},
    {edad: "30 a 44", sexo: "Hombres", parte: 9.2}, {edad: "30 a 44", sexo: "Mujeres", parte: 10.7},
    {edad: "45 a 59", sexo: "Hombres", parte: 7.4}, {edad: "45 a 59", sexo: "Mujeres", parte: 9.3},
    {edad: "60 y más", sexo: "Hombres", parte: 6.9}, {edad: "60 y más", sexo: "Mujeres", parte: 10.1},
  ];

  const color = sexos(); // un tono por sexo (P.sexo)
  const g = globo({
    marca: (d) => d.edad + " años",
    grupo: (d) => d.sexo,
    color: (d) => color(d.sexo),
    valor: (d) => d.parte,
    formato: "pct",
  });

  display(piramide(filas, {
    ancho: width,
    edad: (d) => d.edad,
    lado: (d) => d.sexo,
    valor: (d) => d.parte,
    izquierda: "Hombres",
    derecha: "Mujeres",
    edades: EDADES,
    tope: 14, // FIJO: no cambia con el año elegido
    rotuloX: "Porcentaje de quienes cumplen",
    color,
    globo: g,
  }));

  return nodos;
}
