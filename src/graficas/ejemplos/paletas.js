// Ejemplo de «Paletas (lollipop)» con datos inventados, sólo para ver la gráfica.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {lollipop} from "../formas/index.js";
import {globo} from "../globo.js";
import {significado, sentido} from "../paleta.js";
import {puntos} from "../formato.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: porcentaje en dos años.
  const filas = [
    {entidad: "Oaxaca", antes: 30.0, despues: 25.0},
    {entidad: "Jalisco", antes: 22.4, despues: 27.9},
    {entidad: "Sonora", antes: 18.1, despues: 18.0},
    {entidad: "Yucatán", antes: 26.5, despues: 31.2},
    {entidad: "Puebla", antes: 28.3, despues: 24.6},
    {entidad: "Chiapas", antes: 33.0, despues: 34.9},
  ].map((d) => ({...d, cambio: d.despues - d.antes, s: sentido(d.antes, d.despues)}));

  // Qué quiere decir lo que baja (P.baja), lo que sube (P.sube) y el gris en esta página.
  const SIG = significado({baja: "baja el porcentaje", sube: "sube el porcentaje", gris: "sin cambio claro"});
  const g = globo({
    marca: (d) => d.entidad,
    grupo: (d) => SIG.etiqueta(d.s),
    color: (d) => SIG.color(d.s),
    valor: (d) => d.cambio,
    formato: "puntos",
  });

  display(lollipop(filas, {
    ancho: width,
    etiqueta: (d) => d.entidad,
    valor: (d) => d.cambio,
    color: (d) => SIG.color(d.s),
    formato: puntos,
    formatoEje: (x) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x),
    dominioX: [-10, 10],
    rotuloX: "Cambio, en puntos",
    globo: g,
  }));

  return nodos;
}
