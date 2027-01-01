// formas/barras-diferencia.js
// ¿Cuánto más o cuánto menos tiene cada unidad frente a la referencia, cuando
// la cifra no tiene error de muestreo? Barras horizontales que salen del cero:
// hacia la izquierda lo que queda por debajo (P.baja) y hacia la derecha lo
// que queda por encima (P.sube), con la diferencia escrita al final de cada
// barra. Es la versión de la brecha para fuentes censales; con fuentes de
// muestra va diferencia-margen.js, que dibuja el margen de error.
// No: cifras con error de muestreo (diferencia-margen.js), ni más de unas 35
// filas.
import * as Plot from "@observablehq/plot";
import {html} from "htl";
import {P} from "../paleta.js";
import {puntos} from "../formato.js";
import {conGlobo} from "../globo.js";
import {base, vacio, rotulosFila, leyendaItems, TIPO} from "./comun.js";

// datos: una fila por unidad. etiqueta(d), dif(d) en puntos (A − B o
// unidad − referencia). `sig`: significado() de la página, que dice qué
// quiere decir que baje y que suba. `limite`: dominio FIJO simétrico.
// `formato(v)`: cifra escrita al final de la barra. `corto(etiqueta)`:
// rótulo en pantallas angostas.
export function barrasDiferencia(datos, {ancho, etiqueta, dif, sig, limite = 30, formato = (v) => puntos(v).replace(/ puntos?$/, ""), rotuloX = null, corto = null, globo: g}) {
  const filas = datos.filter((d) => dif(d) != null).map((d) => {
    const v = dif(d);
    return {d, v, lado: Math.abs(v) < 0.05 ? "igual" : v < 0 ? "baja" : "sube"};
  }).sort((a, b) => b.v - a.v);
  if (!filas.length) return vacio();
  const angosto = ancho < 560;
  const nombre = (f) => (angosto && corto ? corto(etiqueta(f.d)) : etiqueta(f.d));
  const signoEje = (x) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x);
  const rf = rotulosFila(filas.map(nombre), ancho, {tope: 180});
  const plot = Plot.plot(base({
    ancho, alto: filas.length * (26 + rf.extra) + 46, marginLeft: rf.margen, marginRight: angosto ? 52 : 66, marginTop: rotuloX ? 50 : 30, marginBottom: 6,
    x: {axis: "top", label: rotuloX, labelArrow: "none", domain: [-limite, limite], grid: true, tickFormat: signoEje, ticks: angosto ? 5 : 7},
    y: {label: null, domain: filas.map(nombre), tickSize: 0, padding: 0.28},
    marks: [
      rf.eje,
      Plot.barX(filas, {y: nombre, x1: 0, x2: (f) => Math.max(-limite, Math.min(limite, f.v)), fill: (f) => sig.color(f.lado), rx: 2}),
      Plot.ruleX([0], {stroke: P.tinta, strokeWidth: 1.2}),
      // La cifra al final de cada barra: a la izquierda las negativas y a la derecha las demás.
      ...[[(f) => f.v < 0, -8, "end"], [(f) => f.v >= 0, 8, "start"]].map(([cual, dx, textAnchor]) =>
        Plot.text(filas.filter(cual), {stroke: P.fondo, strokeWidth: 3, paintOrder: "stroke", y: nombre, x: (f) => Math.max(-limite, Math.min(limite, f.v)), text: (f) => formato(f.v), dx, textAnchor, fill: P.tinta, fontSize: TIPO.valor, fontWeight: 600})),
      Plot.barX(filas, Plot.pointerY({y: nombre, x1: 0, x2: "v", fill: "none", stroke: P.tinta, strokeWidth: 1.6, maxRadius: Infinity})),
    ],
  }));
  const presentes = new Set(filas.map((f) => f.lado));
  const leyenda = leyendaItems(sig.leyenda("cuadro").filter((i) => presentes.has(i.texto === sig.baja ? "baja" : i.texto === sig.sube ? "sube" : "igual")));
  return html`<div class="forma gB-forma">${leyenda}${g ? conGlobo(plot, {html: (f) => g.html(f.d ?? f), renglones: (f) => g.renglones(f.d ?? f)}) : plot}</div>`;
}
