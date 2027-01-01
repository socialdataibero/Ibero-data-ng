// Ejemplo de «Diferencia con su margen de error» con datos inventados, sólo para ver la gráfica.
// Usa también la hoja estilos/graficas-comparacion.css.
// Devuelve la lista de nodos que dibuja; `width` es el ancho disponible en píxeles.
import {diferenciaMargen, ladoDe} from "../formas/diferencia-margen.js";
import {globo} from "../globo.js";
import {significado} from "../paleta.js";

export default async function ejemplo(width) {
  const nodos = [];
  const display = (nodo) => (nodos.push(nodo), nodo);

  // Datos inventados, solo para el ejemplo: porcentaje (pct) y su error
  // estándar en puntos (ee), por entidad y para todo el país.
  const pais = {pct: 34.2, ee: 0.4};
  const filas = [
    {entidad: "Ciudad de México", pct: 48.5, ee: 1.6},
    {entidad: "Jalisco", pct: 36.1, ee: 2.2},
    {entidad: "Puebla", pct: 32.9, ee: 3.0},
    {entidad: "Oaxaca", pct: 27.4, ee: 4.9},
    {entidad: "Chiapas", pct: 22.8, ee: 3.5},
  ].map((d) => {
    // Diferencia frente al país y error de la diferencia.
    const dif = d.pct - pais.pct, eeDif = Math.hypot(d.ee, pais.ee);
    return {...d, dif, eeDif, lado: ladoDe(dif, eeDif)};
  });

  const SIG = significado({baja: "por debajo del país", sube: "por encima del país", gris: "no se distingue del margen de error"});
  const g = globo({
    marca: (d) => d.entidad,
    grupo: (d) => SIG.etiqueta(d.lado),
    color: (d) => SIG.color(d.lado),
    valor: (d) => d.dif,
    formato: "puntos",
    ee: (d) => d.eeDif,
  });

  display(diferenciaMargen(filas, {
    ancho: Math.min(width, 980),
    etiqueta: (d) => d.entidad,
    dif: (d) => d.dif,
    ee: (d) => d.eeDif,
    sig: SIG,
    limite: 30, // dominio FIJO, de -30 a 30 puntos
    rotuloX: "Diferencia, en puntos",
    globo: g,
  }));

  return nodos;
}
